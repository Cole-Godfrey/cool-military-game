// the fallen. each body is fourteen points held together by rods, let go at the moment of death.
// once it comes to rest its bones are written down for good and it costs nothing more.
import * as THREE from 'three';
import { MAXB } from './crowd.ts';
import { mul3 } from './pose.ts';
import type { Bars } from './climb.ts';
import type { Walls } from './walls.ts';

const PER_ROW = 14, W = PER_ROW * MAXB * 3;
const enum P { hipL, hipR, shL, shR, head, elL, elR, wrL, wrR, knL, knR, anL, anR, neck, wpn, tip, off, nrm, N }
const JOINT = [13, 16, 6, 10, 4, 7, 11, 8, 12, 14, 17, 15, 18, 3]; // bone whose joint sits at each point
const RAD = [0.11, 0.11, 0.09, 0.09, 0.1, 0.045, 0.045, 0.035, 0.035, 0.06, 0.06, 0.05, 0.05, 0.08, 0.02, 0.02, 0.03, 0.0];
const RODS: [P, P][] = [[P.hipL, P.hipR], [P.shL, P.shR], [P.hipL, P.shL], [P.hipR, P.shR], [P.hipL, P.shR], [P.hipR, P.shL], [P.neck, P.shL], [P.neck, P.shR], [P.neck, P.hipL], [P.neck, P.hipR], [P.head, P.neck], [P.shL, P.elL], [P.elL, P.wrL], [P.shR, P.elR], [P.elR, P.wrR], [P.hipL, P.knL], [P.knL, P.anL], [P.hipR, P.knR], [P.knR, P.anR], [P.wpn, P.tip], [P.off, P.nrm]];
const TONE: [P, P][] = [[P.hipL, P.anL], [P.hipR, P.anR], [P.shL, P.wrL], [P.shR, P.wrR], [P.head, P.shL], [P.head, P.shR], [P.anL, P.anR], [P.shL, P.knL], [P.shR, P.knR]]; // muscles give out over the first half second
const APART: [P, P, number][] = [[P.knL, P.knR, 0.17], [P.anL, P.anR, 0.14], [P.hipL, P.anL, 0.42], [P.hipR, P.anR, 0.42], [P.shL, P.wrL, 0.24], [P.shR, P.wrR, 0.24], [P.head, P.shL, 0.21], [P.head, P.shR, 0.21], [P.elL, P.hipR, 0.34], [P.elR, P.hipL, 0.34], [P.wrL, P.hipR, 0.26], [P.wrR, P.hipL, 0.26], [P.elL, P.shR, 0.4], [P.elR, P.shL, 0.4], [P.knL, P.shL, 0.36], [P.knR, P.shR, 0.36], [P.knL, P.neck, 0.4], [P.knR, P.neck, 0.4]];

interface Rag { i: number; t: number; still: number; p: Float32Array; o: Float32Array; len: Float32Array; tone: Float32Array; M0: Float32Array; J0: Float32Array; ax: number; ay: number; az: number; pB: number[]; cB: number[]; rest: Float32Array; hasW: boolean; hasO: boolean; wall: boolean; bar: boolean }
const V = (a: Float32Array, i: number): [number, number, number] => [a[i * 3], a[i * 3 + 1], a[i * 3 + 2]];
const sub = (a: number[], b: number[]) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], norm = (a: number[]) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const frame = (up: number[], right: number[]) => { const y = norm(up), z = norm(cross(right, y)), x = cross(y, z); return [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]]; };
const tr = (m: number[]) => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
const app = (m: number[], v: number[]) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
const arc = (a: number[], b: number[]) => { const c = dot(a, b), v = cross(a, b); if (c < -0.999) return [1, 0, 0, 0, -1, 0, 0, 0, -1]; const k = 1 / (1 + c); return [v[0] * v[0] * k + c, v[1] * v[0] * k - v[2], v[2] * v[0] * k + v[1], v[0] * v[1] * k + v[2], v[1] * v[1] * k + c, v[2] * v[1] * k - v[0], v[0] * v[2] * k - v[1], v[1] * v[2] * k + v[0], v[2] * v[2] * k + c]; };
const half = (a: number[], b: number[]) => { const m = a.map((v, i) => v + b[i]), y = norm([m[1], m[4], m[7]]), z = norm(cross([m[0], m[3], m[6]], y)), x = cross(y, z); return [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]]; };

export class Fallen {
  private whole = true; walls: Walls | null = null; bars: Bars | null = null;
  data: Float32Array; tex: THREE.DataTexture; live: Rag[] = []; private mark = new Set<number>(); down: { i: number; x: number; y: number; z: number; r: number }[] = [];
  constructor(max: number, private joints: Float32Array, private height: (x: number, z: number) => number) { const h = Math.ceil(max / PER_ROW); this.data = new Float32Array(W * h * 4); this.tex = new THREE.DataTexture(this.data, W, h, THREE.RGBAFormat, THREE.FloatType); this.tex.needsUpdate = true; this.tex.onUpdate = () => { this.whole = false; }; }
  // M = bones at the moment of death, about a point at x y z on the ground. v = how the body was moving, k = the blow
  drop(i: number, M: Float32Array, x: number, y: number, z: number, v: [number, number], k: { dx: number; dz: number; force: number; cause: number }, rnd: () => number, hasW: boolean, hasO: boolean) {
    const J = this.joints, J0 = new Float32Array(22 * 3), M0 = M.slice(); for (let b = 0; b < 22; b++) for (let r = 0; r < 3; r++) J0[b * 3 + r] = M[b * 12 + r * 4] * J[b * 3] + M[b * 12 + r * 4 + 1] * J[b * 3 + 1] + M[b * 12 + r * 4 + 2] * J[b * 3 + 2] + M[b * 12 + r * 4 + 3];
    const p = new Float32Array(P.N * 3); JOINT.forEach((b, q) => { for (let r = 0; r < 3; r++) p[q * 3 + r] = J0[b * 3 + r]; }); for (let r = 0; r < 3; r++) { p[P.head * 3 + r] += M[4 * 12 + r * 4 + 1] * 0.13; p[P.wpn * 3 + r] = J0[19 * 3 + r]; p[P.tip * 3 + r] = J0[19 * 3 + r] + M[19 * 12 + r * 4 + 1] * 0.9; p[P.off * 3 + r] = J0[20 * 3 + r]; p[P.nrm * 3 + r] = J0[20 * 3 + r] + M[20 * 12 + r * 4 + 2] * 0.3; }
    const o = p.slice(), dt = 1 / 60, c = k.cause, blast = c === 6, ram = c === 1 || c === 5, f = k.force, side = (rnd() - 0.5) * 1.4; for (let q = 0; q < P.N; q++) { const h = Math.min(1.25, p[q * 3 + 1] / 1.4), top = q === P.head || q === P.neck || q === P.shL || q === P.shR, loose = q >= P.wpn; let vx = v[0], vz = v[1], vy = 0; const push = blast ? 1.4 + f * 0.6 : ram ? 1.6 + f * 0.9 : 0.5 + f * 0.8; vx += k.dx * push * (blast || ram ? 0.6 + 0.4 * h : h) + -k.dz * side * h * 0.5; vz += k.dz * push * (blast || ram ? 0.6 + 0.4 * h : h) + k.dx * side * h * 0.5; vy += blast ? 1.8 + f * 0.48 + rnd() * 1.2 : ram ? 1.1 + f * 0.25 + rnd() * 0.8 : top ? 0.25 : -0.2; if (blast) { vx += (rnd() - 0.5) * 2.4; vz += (rnd() - 0.5) * 2.4; vy += (rnd() - 0.5) * 1.8; } if (loose) { vx += (rnd() - 0.5) * 2; vz += (rnd() - 0.5) * 2; vy += rnd() * 1.6; } o[q * 3] -= vx * dt; o[q * 3 + 1] -= vy * dt; o[q * 3 + 2] -= vz * dt; }
    const L = (a: number, b: number) => Math.hypot(p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2]); const B = this.basis(p);
    this.live.push({ i, t: 0, still: 0, p, o, len: Float32Array.from(RODS, r => L(r[0], r[1])), tone: Float32Array.from(TONE, r => L(r[0], r[1])), M0, J0, ax: x, ay: y, az: z, pB: B.p, cB: B.c, rest: p.slice(), hasW, hasO, wall: !!this.walls?.near(x, z), bar: !!this.bars?.at(x, z) }); this.write(this.live[this.live.length - 1]);
  }
  private basis(p: Float32Array) { const hl = V(p, P.hipL), hr = V(p, P.hipR), sl = V(p, P.shL), sr = V(p, P.shR), up = [sl[0] + sr[0] - hl[0] - hr[0], sl[1] + sr[1] - hl[1] - hr[1], sl[2] + sr[2] - hl[2] - hr[2]]; return { p: frame(up, sub(hl, hr)), c: frame(up, sub(sl, sr)) }; }
  private step(r: Rag, dt: number) {
    const { p, o } = r, g = 9.81 * dt * dt, soft = Math.max(0, 1 - r.t / 0.42) * 0.5; let move = 0; r.t += dt; for (let q = 0; q < P.N; q++) { const a = q * 3, vx = (p[a] - o[a]) * 0.994, vy = (p[a + 1] - o[a + 1]) * 0.994, vz = (p[a + 2] - o[a + 2]) * 0.994; o[a] = p[a]; o[a + 1] = p[a + 1]; o[a + 2] = p[a + 2]; p[a] += vx; p[a + 1] += vy - g; p[a + 2] += vz; if (q < P.wpn) move += Math.abs(vx) + Math.abs(vy - g) + Math.abs(vz); }
    const rod = (a: number, b: number, l: number, k: number, only = 0) => { const i = a * 3, j = b * 3, dx = p[j] - p[i], dy = p[j + 1] - p[i + 1], dz = p[j + 2] - p[i + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-4; if (only && d >= l) return; const f = ((d - l) / d) * 0.5 * k; p[i] += dx * f; p[i + 1] += dy * f; p[i + 2] += dz * f; p[j] -= dx * f; p[j + 1] -= dy * f; p[j + 2] -= dz * f; };
    for (let n = 0; n < 7; n++) {
      RODS.forEach((c, k) => rod(c[0], c[1], r.len[k], 1)); if (soft > 0) TONE.forEach((c, k) => rod(c[0], c[1], r.tone[k], soft)); for (const c of APART) rod(c[0], c[1], c[2], 0.8, 1);
      const B = this.basis(p).p, fw = [B[2], B[5], B[8]]; for (const [h, k, a] of [[P.hipL, P.knL, P.anL], [P.hipR, P.knR, P.anR]]) { const m = [0, 1, 2].map(i => p[k * 3 + i] - (p[h * 3 + i] + p[a * 3 + i]) / 2), d = dot(m, fw); if (d < 0.015) for (let i = 0; i < 3; i++) { p[k * 3 + i] += fw[i] * (0.015 - d) * 0.6; p[a * 3 + i] -= fw[i] * (0.015 - d) * 0.3; } }
      if (r.wall) for (let q = 0; q < P.N; q++) { const a = q * 3; if (q !== P.nrm && this.walls!.hit(p[a] + r.ax, p[a + 2] + r.az, 0, RAD[q], RAD[q])) { p[a] += this.walls!.dx; p[a + 2] += this.walls!.dz; } } // slumps against the house
      if (r.bar) for (let q = 0; q < P.nrm; q++) { const a = q * 3, b = this.bars!; if (b.hit(p[a] + r.ax, p[a + 1] + r.ay, p[a + 2] + r.az, RAD[q], this.height)) { p[a] += b.dx; p[a + 1] += b.dy; p[a + 2] += b.dz; if (b.dy) { o[a] += (p[a] - o[a]) * 0.1; o[a + 1] = p[a + 1]; o[a + 2] += (p[a + 2] - o[a + 2]) * 0.1; } } } // hangs over the fence
      for (let q = 0; q < P.N; q++) { if (q === P.nrm) continue; const a = q * 3, y = this.height(p[a] + r.ax, p[a + 2] + r.az) - r.ay + RAD[q]; if (p[a + 1] < y) { p[a + 1] = y; const fr = n === 6 ? 0.55 : 0; o[a] += (p[a] - o[a]) * fr; o[a + 2] += (p[a + 2] - o[a + 2]) * fr; if (o[a + 1] < p[a + 1]) o[a + 1] = p[a + 1] - Math.max(0, p[a + 1] - o[a + 1]) * 0.15; } }
    }
    { const a = P.off * 3, b = P.nrm * 3, low = p[a + 1] - (this.height(p[a] + r.ax, p[a + 2] + r.az) - r.ay) < 0.25; if (low) { const s = p[b + 1] >= p[a + 1] ? 1 : -1; p[b + 1] += s * 0.05; p[b] += (p[a] - p[b]) * 0.2; p[b + 2] += (p[a + 2] - p[b + 2]) * 0.2; } } // a shield ends up flat
    const flat = !r.hasO || Math.abs(p[P.nrm * 3 + 1] - p[P.off * 3 + 1]) > 0.27; r.still = move < 0.02 && flat ? r.still + dt : 0;
  }
  // points back to bones
  private write(r: Rag) {
    const { p, M0, J0, rest } = r, D = this.data, base = ((r.i / PER_ROW) | 0) * W * 4 + (r.i % PER_ROW) * MAXB * 12, J = this.joints, B = this.basis(p), Rp = mul3(B.p, tr(r.pB)), Rc = mul3(B.c, tr(r.cB)); const mid = (a: Float32Array, i: number, j: number) => [0, 1, 2].map(k => (a[i * 3 + k] + a[j * 3 + k]) / 2), hm = mid(p, P.hipL, P.hipR), hm0 = mid(rest, P.hipL, P.hipR), sm = mid(p, P.shL, P.shR), sm0 = mid(rest, P.shL, P.shR);
    const put = (b: number, R: number[], at: number[]) => { const m = M0, q = b * 12; const A = mul3(R, [m[q], m[q + 1], m[q + 2], m[q + 4], m[q + 5], m[q + 6], m[q + 8], m[q + 9], m[q + 10]]); for (let k = 0; k < 3; k++) { const o = base + (b * 3 + k) * 4; D[o] = A[k * 3]; D[o + 1] = A[k * 3 + 1]; D[o + 2] = A[k * 3 + 2]; D[o + 3] = at[k] - (A[k * 3] * J[b * 3] + A[k * 3 + 1] * J[b * 3 + 1] + A[k * 3 + 2] * J[b * 3 + 2]); } };
    const j0 = (b: number) => [J0[b * 3], J0[b * 3 + 1], J0[b * 3 + 2]], hang = (b: number, R: number[], m: number[], m0: number[]) => { const d = app(R, sub(j0(b), m0)); return [m[0] + d[0], m[1] + d[1], m[2] + d[2]]; };
    const Rs = half(Rp, Rc); put(0, Rp, hang(0, Rp, hm, hm0)); { const a = hang(1, Rp, hm, hm0), b = hang(1, Rc, sm, sm0); put(1, Rs, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]); } put(2, Rc, hang(2, Rc, sm, sm0)); put(5, Rc, hang(5, Rc, sm, sm0)); put(9, Rc, hang(9, Rc, sm, sm0)); put(21, Rc, hang(21, Rc, sm, sm0));
    const limb = (R: number[], a: number, b: number) => mul3(arc(norm(app(R, sub(V(rest, b), V(rest, a)))), norm(sub(V(p, b), V(p, a)))), R); const Rh = limb(Rc, P.neck, P.head); put(3, half(Rc, Rh), V(p, P.neck)); { const d = app(Rh, sub(j0(4), V(rest, P.head))), h = V(p, P.head); put(4, Rh, [h[0] + d[0], h[1] + d[1], h[2] + d[2]]); }
    for (const [sh, el, wr, u, f, h] of [[P.shL, P.elL, P.wrL, 6, 7, 8], [P.shR, P.elR, P.wrR, 10, 11, 12]]) { const a = limb(Rc, sh, el), b = limb(a, el, wr); put(u, a, V(p, sh)); put(f, b, V(p, el)); put(h, b, V(p, wr)); }
    for (const [hp, kn, an, t, s, f] of [[P.hipL, P.knL, P.anL, 13, 14, 15], [P.hipR, P.knR, P.anR, 16, 17, 18]]) { const a = limb(Rp, hp, kn), b = limb(a, kn, an); put(t, a, V(p, hp)); put(s, b, V(p, kn)); put(f, b, V(p, an)); }
    const I = [1, 0, 0, 0, 1, 0, 0, 0, 1]; put(19, limb(I, P.wpn, P.tip), V(p, P.wpn)); put(20, limb(I, P.off, P.nrm), V(p, P.off)); this.mark.add(r.i);
  }
  update(dt: number) {
    const n = Math.max(1, Math.min(4, Math.round(dt * 60))); for (let k = this.live.length - 1; k >= 0; k--) { const r = this.live[k]; for (let s = 0; s < n; s++) this.step(r, 1 / 60); this.write(r); if ((r.t > 0.9 && r.still > 0.25) || r.t > 4) { const c = V(r.p, P.neck), h = V(r.p, P.hipL); this.down.push({ i: r.i, x: r.ax + (c[0] + h[0]) / 2, y: r.ay, z: r.az + (c[2] + h[2]) / 2, r: 0 }); this.live[k] = this.live[this.live.length - 1]; this.live.pop(); } }
    if (this.mark.size) { if (this.mark.size + this.tex.updateRanges.length > 200) { this.whole = true; this.tex.clearUpdateRanges(); } if (!this.whole) for (const i of this.mark) this.tex.addUpdateRange(((i / PER_ROW) | 0) * W * 4 + (i % PER_ROW) * MAXB * 12, MAXB * 12); this.tex.needsUpdate = true; this.mark.clear(); }
  }
}
