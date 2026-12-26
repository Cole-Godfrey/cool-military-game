// things drawn on the ground for the player: unit blocks, planned routes, zones and objectives.
import * as THREE from 'three';
import type { Frame } from './frame.ts';
import { HEAD } from './glsl.ts';

export type Pt = [number, number];
export interface BlockMark { x: number; z: number; yaw: number; hw: number; hd: number; color: string; strong?: boolean; bad?: boolean; ghost?: boolean; square?: boolean }
export interface RouteMark { pts: Pt[]; color: string; kind: string; strong?: boolean; w?: number }
export interface RingMark { x: number; z: number; r: number; color: string; dash?: boolean }
export interface MarkSet { blocks: BlockMark[]; routes: RouteMark[]; rings: RingMark[]; zones: { rects: [number, number, number, number][]; color: string }[]; dots: { x: number; z: number; r: number; color: string; pull?: Pt; turn?: Pt }[] } // pull, turn: a handle with arrows along or around that direction

const VS = `${HEAD} in vec3 position; in vec4 aCol; uniform mat4 uVP; uniform vec3 uCam; out vec4 vC; out vec3 vW; void main(){ vec3 p = position; vec3 d = uCam - p; float l = length(d); p += d / l * min(l * .5, .55 + l * .004); vC = aCol; vW = position; gl_Position = uVP * vec4(p, 1.); }`;
const FS = `${HEAD} in vec4 vC; in vec3 vW; uniform float uTime, uFade; layout(location = 0) out vec4 o; void main(){ float a = vC.a; if (a > 1.5) { a -= 2.; } o = vec4(vC.rgb, a * uFade); }`;
export class Marks {
  // top: the handles, which nothing may hide
  mesh: THREE.Mesh; private g = new THREE.BufferGeometry(); private g2 = new THREE.BufferGeometry(); private top: THREE.Mesh; private P: number[] = []; private C: number[] = []; private I: number[] = []; fade = { value: 1 };
  constructor(frame: Frame, private height: (x: number, z: number) => number) { const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: FS, uniforms: { ...frame.shared, uFade: this.fade }, transparent: true, depthWrite: false, side: THREE.DoubleSide }); this.mesh = new THREE.Mesh(this.g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; const m2 = m.clone(); m2.uniforms = m.uniforms; m2.depthTest = false; this.top = new THREE.Mesh(this.g2, m2); this.top.frustumCulled = false; this.top.renderOrder = 6.5; frame.clear.add(this.mesh, this.top); }
  private v(x: number, z: number, c: number[]) { this.P.push(x, this.height(x, z) + 0.1, z); this.C.push(c[0], c[1], c[2], c[3]); return this.P.length / 3 - 1; }
  private quad(a: Pt, b: Pt, c: Pt, d: Pt, col: number[], n = 0) { // a-b along the bottom, d-c along the top, split so it follows the ground
    const L = Math.max(Math.hypot(b[0] - a[0], b[1] - a[1]), Math.hypot(c[0] - d[0], c[1] - d[1])), H = Math.max(Math.hypot(d[0] - a[0], d[1] - a[1]), Math.hypot(c[0] - b[0], c[1] - b[1])), nx = n || Math.max(1, Math.min(48, Math.ceil(L / 2.4))), ny = Math.max(1, Math.min(24, Math.ceil(H / 2.4))), base = this.P.length / 3; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, v = j / ny, x0 = a[0] + (b[0] - a[0]) * u, z0 = a[1] + (b[1] - a[1]) * u, x1 = d[0] + (c[0] - d[0]) * u, z1 = d[1] + (c[1] - d[1]) * u; this.v(x0 + (x1 - x0) * v, z0 + (z1 - z0) * v, col); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const p = base + i + j * (nx + 1); this.I.push(p, p + 1, p + nx + 1, p + 1, p + nx + 2, p + nx + 1); } }
  private strip(a: Pt, b: Pt, w: number, col: number[]) { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, x = (-dz / l) * w * 0.5, z = (dx / l) * w * 0.5; this.quad([a[0] + x, a[1] + z], [b[0] + x, b[1] + z], [b[0] - x, b[1] - z], [a[0] - x, a[1] - z], col); }
  private dashed(a: Pt, b: Pt, w: number, on: number, off: number, col: number[]) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let t = 0; t < l; t += on + off) { const u = t / l, v = Math.min(l, t + on) / l; this.strip([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], [a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v], w, col); } }
  private col(h: string, a: number) { const c = new THREE.Color(h); const k = 1.15; return [c.r * k, c.g * k, c.b * k, a]; }
  set(m: MarkSet, k: number) { // k = line weight, grows with camera distance
    this.P = []; this.C = []; this.I = []; for (const z of m.zones) for (const [x0, z0, x1, z1] of z.rects) { const c = this.col(z.color, 0.75), pts: Pt[] = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; for (let i = 0; i < 4; i++) this.dashed(pts[i], pts[(i + 1) % 4], 0.35 * k, 3 * k, 2.2 * k, c); }
    for (const r of m.rings) { const n = 72, c = this.col(r.color, 0.9), f = this.col(r.color, 0.1), w = 0.4 * k; for (let i = 0; i < n; i++) { if (r.dash && i % 3 === 2) continue; const a = (i / n) * 6.28319, b = ((i + 1) / n) * 6.28319, q = (t: number, R: number): Pt => [r.x + Math.cos(t) * R, r.z + Math.sin(t) * R]; this.quad(q(a, r.r), q(b, r.r), q(b, r.r - w), q(a, r.r - w), c, 1); } void f; }
    for (const b of m.blocks) {
      const s = Math.sin(b.yaw), c = Math.cos(b.yaw), p = (u: number, v: number): Pt => [b.x + u * c + v * s, b.z - u * s + v * c], W = b.hw + 0.7, D = b.hd + 0.7, color = b.bad ? '#e0301e' : b.color, line = this.col(color, b.ghost ? 0.5 : 0.95), fill = this.col(color, b.strong ? 0.42 : b.ghost ? 0.12 : 0.22), t = (b.strong ? 0.42 : 0.26) * k;
      this.quad(p(-W, -D), p(W, -D), p(W, D), p(-W, D), fill); this.strip(p(-W - t / 2, D), p(W + t / 2, D), t * 1.7, line); this.strip(p(-W, -D), p(W, -D), t, line); this.strip(p(-W, -D), p(-W, D), t, line); this.strip(p(W, -D), p(W, D), t, line);
      if (!b.square) { const h = Math.min(2.6 * k, W * 0.6), y = D + t; this.tri(p(-h * 0.62, y), p(h * 0.62, y), p(0, y + h * 0.7), line); } }
    for (const r of m.routes) this.route(r, k); this.flush(this.g, this.mesh); for (const d of m.dots) { this.arrows(d, k); const c = this.col(d.color, 0.95), w = this.col('#ffffff', 0.95), n = 20, at = (R: number, col: number[]) => { const o = this.v(d.x, d.z, col); for (let i = 0; i <= n; i++) this.v(d.x + Math.cos((i / n) * 6.28319) * R, d.z + Math.sin((i / n) * 6.28319) * R, col); for (let i = 0; i < n; i++) this.I.push(o, o + 1 + i, o + 2 + i); }; at(d.r * k, w); at(d.r * k * 0.68, c); }
    this.flush(this.g2, this.top);
  }
  private flush(g: THREE.BufferGeometry, mesh: THREE.Mesh) { g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(this.C, 4)); g.setIndex(this.I); mesh.visible = this.I.length > 0; this.P = []; this.C = []; this.I = []; }
  // white first and a smaller one in the army's colour on top, so they show on grass and on snow
  private arrows(d: MarkSet['dots'][0], k: number) {
    const o = d.pull ?? d.turn; if (!o) return; const R = 3.6 * k, r0 = d.r * k, a0 = (r0 + 0.35 * k) / R, a1 = a0 + 0.26, P = (s: number, along: number, side: number): Pt => d.pull ? [d.x + o[0] * along * s - o[1] * side, d.z + o[1] * along * s + o[0] * side] : ((t, q) => [d.x - o[0] * R + (o[0] * Math.cos(t) - o[1] * Math.sin(t)) * q, d.z - o[1] * R + (o[1] * Math.cos(t) + o[0] * Math.sin(t)) * q] as Pt)(along * s, R + side);
    for (const [g, col] of [[0.24 * k, this.col('#ffffff', 0.95)], [0, this.col(d.color, 0.95)]] as [number, number[]][]) for (const s of [-1, 1]) {
      if (d.pull) { const b = r0 + 0.5 * k - g, t = b + 1.25 * k + g * 2.6, h = 0.8 * k + g * 1.7; this.tri(P(s, b, h), P(s, b, -h), P(s, t, 0), col); continue; }
      const h = 0.24 * k + g, e = a1 - g / R, n = 5; for (let i = 0; i < n; i++) { const p = a0 + ((a1 - a0) * i) / n, q = a0 + ((a1 - a0) * (i + 1)) / n; this.quad(P(s, p, -h), P(s, q, -h), P(s, q, h), P(s, p, h), col, 1); } this.tri(P(s, e, 0.85 * k + g * 1.7), P(s, e, -0.85 * k - g * 1.7), P(s, e + (1.35 * k + g * 2.6) / R, -0.12 * k), col);
    } }
  private tri(a: Pt, b: Pt, c: Pt, col: number[]) { const i = this.v(a[0], a[1], col); this.v(b[0], b[1], col); this.v(c[0], c[1], col); this.I.push(i, i + 1, i + 2); }
  // battle-map arrows: thin at the tail, broad at the head
  private route(r: RouteMark, k: number) {
    const p = smooth(r.pts); if (p.length < 2) return; let L = 0; const at = [0]; for (let i = 1; i < p.length; i++) at.push((L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]))); if (L < 1) return; const w = (r.w ?? (r.strong ? 1.5 : 1)) * k, head = Math.min(L * 0.5, w * 3.1), end = L - head, c = this.col(r.color, r.strong ? 0.92 : 0.6), wide = (t: number) => w * (0.45 + 0.75 * Math.min(1, t / Math.max(8, end)));
    const P = (t: number): [Pt, Pt] => { let i = 1; while (i < at.length - 1 && at[i] < t) i++; const u = (t - at[i - 1]) / Math.max(1e-6, at[i] - at[i - 1]), a = p[i - 1], b = p[i], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [[a[0] + dx * u, a[1] + dz * u], [-dz / l, dx / l]]; };
    if (r.kind === 'dash') { for (let t = 0; t < end; t += 4 * k) { const [a, n] = P(t), [b, q] = P(Math.min(end, t + 2.4 * k)), h = w * 0.35; this.quad([a[0] + n[0] * h, a[1] + n[1] * h], [b[0] + q[0] * h, b[1] + q[1] * h], [b[0] - q[0] * h, b[1] - q[1] * h], [a[0] - n[0] * h, a[1] - n[1] * h], c); } }
    else { const n = Math.max(2, Math.ceil(end / 1.6)); let pr: number[] | null = null; for (let i = 0; i <= n; i++) { const t = (i / n) * end, [q, m] = P(t), h = wide(t) / 2, a = this.v(q[0] + m[0] * h, q[1] + m[1] * h, c), b = this.v(q[0], q[1], c), d = this.v(q[0] - m[0] * h, q[1] - m[1] * h, c); if (pr) this.I.push(pr[0], pr[1], a, pr[1], b, a, pr[1], pr[2], b, pr[2], d, b); pr = [a, b, d]; } }
    const [q, m] = P(Math.max(0, end - 0.02)), tip = p[p.length - 1], h = w * 1.35; const steps = 4; let pr: [number, number] | null = null; for (let i = 0; i <= steps; i++) { const t = i / steps, x = q[0] + (tip[0] - q[0]) * t, z = q[1] + (tip[1] - q[1]) * t, e = h * (1 - t) + 0.001; const a = this.v(x + m[0] * e, z + m[1] * e, c), b = this.v(x - m[0] * e, z - m[1] * e, c); if (pr) this.I.push(pr[0], pr[1], a, pr[1], b, a); pr = [a, b]; }
  }
}
export function smooth(p: Pt[]): Pt[] { if (p.length < 3) return p; const o: Pt[] = []; for (let i = 0; i + 1 < p.length; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)], n = Math.max(1, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 4)); for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; o.push([0, 1].map(q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3)) as Pt); } } o.push(p[p.length - 1]); return o; }
