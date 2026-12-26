// draws the solid scenery: rocks, houses, walls, obstacles, ships and bridges.
import * as THREE from 'three';
import { deckOf, type Field, type P2 } from '../world/field.ts';
import type { Biome } from './biomes.ts';
import { once, type Shared } from './crowd.ts';
import type { Frame } from './frame.ts';
import { HEAD, LIGHT, LIGHT_UNIFORMS, NOISE } from './glsl.ts';
import { bridge, edge, house, MODELS } from './models.ts';
import { LAYERS, Rand, Shape } from './shape.ts';
import { TANK_KEYS, tankShape } from './tanks.ts';
import { asset } from '../shared/asset.ts';

const VS = (inst: boolean, depth: boolean, run = false) => `${HEAD}
in vec3 position, aN, aC; in vec2 uv; in vec4 aM; ${inst ? 'in vec4 iA, iB, iC; in vec4 iD;' : ''} ${run ? 'in vec3 aP;' : ''} uniform mat4 uVP; ${depth ? '' : 'out vec3 vW, vN, vC; out vec2 vUv; flat out float vL; out vec4 vM;'}
void main(){ vec3 p = ${run ? 'mix(position, aP, iD.w)' : 'position'}, n = aN; ${inst ? 'p = vec3(dot(iA, vec4(p, 1.)), dot(iB, vec4(p, 1.)), dot(iC, vec4(p, 1.))); n = vec3(dot(iA.xyz, n), dot(iB.xyz, n), dot(iC.xyz, n));' : ''} ${depth ? '' : `vW = p; vN = n; vC = aC${inst ? ' * iD.rgb' : ''}; vUv = vec2(uv.x, -uv.y)${inst && !run ? ' + vec2(0., iD.w)' : ''}; vL = aM.x; vM = vec4(aM.y / 255., aM.z / 127., aM.w / 255., 0.);`} gl_Position = uVP * vec4(p, 1.); }`;
const FS = `${HEAD} in vec3 vW, vN, vC; in vec2 vUv; flat in float vL; in vec4 vM; layout(location = 0) out vec4 o; ${LIGHT_UNIFORMS} ${LIGHT} ${NOISE} uniform sampler2DArray uMa, uMb; uniform vec4 uDirt, uWet; // wet: rain, snow, blast marks
void main(){ vec3 t = vec3(vUv, vL); vec4 a = texture(uMa, t), b = texture(uMb, t); vec3 v = normalize(uCam - vW), g = dot(vN, vN) > 1e-8 ? normalize(vN) : v; if (!gl_FrontFacing) g = -g;
  vec3 p1 = dFdx(vW), p2 = dFdy(vW); vec2 u1 = dFdx(vUv), u2 = dFdy(vUv); vec3 q2 = cross(p2, g), q1 = cross(g, p1), T = q2 * u1.x + q1 * u2.x, B = q2 * u1.y + q1 * u2.y; float k = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-12)); vec2 m = b.xy * 2. - 1.; vec3 n = normalize(g + (T * m.x - B * m.y) * k * .9);
  float low = 1. - smoothstep(0., .75, vM.z), big = vnoise(vW.xz * .9 + vW.y * .7); vec3 alb = a.rgb * vC * (.86 + .28 * big); alb = mix(alb, uDirt.rgb, low * .42 * (.5 + .5 * big) * (1. - vM.x)); float rough = clamp(b.z * vM.y, .12, 1.), ao = b.w * mix(1., .55, low);
  float wet = uWet.x * smoothstep(-.2, .6, g.y); alb *= mix(1., .62, uWet.x * .8); rough = mix(rough, .3, wet * .7); alb = mix(alb, vec3(.78, .83, .9), uWet.y * smoothstep(.45, .72, n.y + (big - .5) * .25)); float met = vM.x * (1. - uWet.y * smoothstep(.45, .72, n.y));
  gBias = 2.6; float sh = sunShadow(vW, g, gl_FragCoord.xy); o = vec4(min(fogged(shade(alb, n, v, rough, met, ao, sh), vW), vec3(30.)), 1.); }`;
const raw = (o: THREE.ShaderMaterialParameters) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, ...o });

// the scanned materials in one stack of pictures
export class Mats {
  a!: THREE.DataArrayTexture; b!: THREE.DataArrayTexture; index = new Map<number, number>(); solid!: THREE.RawShaderMaterial; shadow!: THREE.RawShaderMaterial; isolid!: THREE.RawShaderMaterial; ishadow!: THREE.RawShaderMaterial; tsolid!: THREE.RawShaderMaterial; tshadow!: THREE.RawShaderMaterial; wet = new THREE.Vector4();
  constructor(private shared: Shared) {}
  async load(used: number[]) {
    const S = 512, n = Math.max(1, used.length), A = new Uint8Array(S * S * 4 * n), B = new Uint8Array(S * S * 4 * n); used.forEach((l, i) => this.index.set(l, i));
    await Promise.all(used.map(async (l, k) => { const bmp = await createImageBitmap(await (await fetch(asset(`mat/${LAYERS[l]}.avif`))).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), cv = new OffscreenCanvas(S, S * 3), cx = cv.getContext('2d', { willReadFrequently: true })!; cx.drawImage(bmp, 0, 0); bmp.close(); const d = cx.getImageData(0, 0, S, S * 3).data, o = S * S * 4 * k, N = S * S * 4; for (let i = 0; i < N; i += 4) { A[o + i] = d[i]; A[o + i + 1] = d[i + 1]; A[o + i + 2] = d[i + 2]; A[o + i + 3] = d[N + i + 2]; B[o + i] = d[N + i]; B[o + i + 1] = d[N + i + 1]; B[o + i + 2] = d[N * 2 + i + 1]; B[o + i + 3] = d[N * 2 + i]; } }));
    const mk = (d: Uint8Array, srgb: boolean) => { const t = new THREE.DataArrayTexture(d, S, S, n); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return once(t); }; this.a = mk(A, true); this.b = mk(B, false);
    const u = { ...this.shared, uMa: { value: this.a }, uMb: { value: this.b }, uWet: { value: this.wet } }, mat = (inst: boolean, run = false) => raw({ vertexShader: VS(inst, false, run), fragmentShader: FS, uniforms: u, side: THREE.DoubleSide }), dep = (inst: boolean, run = false) => raw({ vertexShader: VS(inst, true, run), fragmentShader: `${HEAD} out vec4 o; void main(){ o = vec4(1.); }`, uniforms: this.shared, side: THREE.DoubleSide, colorWrite: false }); this.solid = mat(false); this.shadow = dep(false); this.isolid = mat(true); this.ishadow = dep(true); this.tsolid = mat(true, true); this.tshadow = dep(true, true);
  }
  layers(s: Shape, set: Set<number>) { for (let i = 0; i < s.M.length; i += 4) set.add(s.M[i]); }
  geometry(s: Shape) { for (let i = 0; i < s.M.length; i += 4) s.M[i] = this.index.get(s.M[i])!; return s.geometry(); }
}

// a burnt-out tank, e.g. wreck_t34
const wreck = (kind: string) => { const k = TANK_KEYS.find(k => k.endsWith(kind.slice(6))); return k && ((s: Shape) => { const t = tankShape(k); for (let i = 0; i < t.n; i++) { const e = 0.5 + 0.5 * Math.sin(t.P[i * 3] * 2.3 + t.P[i * 3 + 2] * 1.7) * Math.sin(t.P[i * 3 + 1] * 3.1 + 1); t.C[i * 3] *= 0.34 + e * 0.22; t.C[i * 3 + 1] *= 0.25 + e * 0.1; t.C[i * 3 + 2] *= 0.24 + e * 0.05; t.M[i * 4 + 2] = Math.min(2, t.M[i * 4 + 2] * 1.35); } s.at([0, -0.18, 0], [0.03, 0, 0.05], () => s.add(t)); }); };

const CELL = 46;
export class Props {
  private bits: { mesh: THREE.Mesh; shade: THREE.Mesh; s: THREE.Sphere; was?: Float32Array; soft: boolean }[] = []; private cells = new Map<string, Shape>(); private fr = new THREE.Frustum(); tris = 0; used = new Set<number>();
  constructor(private frame: Frame, field: Field, private height: (x: number, z: number) => number, biome: Biome, colors: string[]) {
    const R = new Rand(77), cell = (x: number, z: number, soft = '') => { const c = Math.max(Math.abs(x), Math.abs(z)) > 230 ? CELL * 4 : CELL, k = `${soft}${c}:${Math.floor(x / c)},${Math.floor(z / c)}`; let s = this.cells.get(k); if (!s) this.cells.set(k, (s = new Shape(this.cells.size + 5))); return s; }, c = { army: colors[0] ?? '#8a3a30', snow: !!biome.snow };
    const put = (x: number, z: number, rot: number, f: (s: Shape) => void, sink = 0, k = 1) => { const s = cell(x, z), y = height(x, z) - sink; s.base = y; s.at([x, y, z], rot, () => f(s), k); };
    let id = 3; for (const p of field.props) { const seed = id++; if (p.kind === 'rock') { put(p.x, p.z, p.rot, s => { s.use('rock', biome.tint, { vary: 0.3 }); s.rock(p.s, 1 + (seed % 23), 0.62 + (seed % 5) * 0.08); }, p.s * 0.22); continue; } if (p.kind === 'fire' || p.kind === 'blaze') continue; const m = p.kind.startsWith('wreck') ? wreck(p.kind) : MODELS[p.kind]; if (!m) { console.warn('no such prop', p.kind); continue; } const up = p.y - height(p.x, p.z); put(p.x, p.z, p.rot, s => m(s, R, c), up > 0.25 ? -up : 0, p.s); } // boats float above the sea bed
    for (const h of field.houses) { const e = [[-h.w / 2, -h.l / 2], [h.w / 2, -h.l / 2], [-h.w / 2, h.l / 2], [h.w / 2, h.l / 2]].map(([u, v]) => { const a = ((h.rot ?? 0) * Math.PI) / 180, q = Math.cos(a), w = Math.sin(a); return height(h.at[0] + u * q + v * w, h.at[1] - u * w + v * q); }), y = (Math.max(...e) + e.reduce((a, b) => a + b) / 4) / 2, s = cell(...h.at); s.base = y; s.at([h.at[0], y, h.at[1]], ((h.rot ?? 0) * Math.PI) / 180, () => house(s, { w: h.w, l: h.l, h: h.h ?? 3, style: h.style ?? 'stone' }, id++)); }
    for (const w of field.walls) { if (w.kind === 'hedge') continue; let run: P2[] = [], l = 0; const go = () => { if (run.length > 1) edge(cell(...run[run.length >> 1], w.kind === 'wire' || w.kind === 'stakes' ? 'soft' : ''), w.kind, w.style, run, height, id++, colors[w.side ?? 0] ?? c.army); }; for (let i = 0; i < w.pts.length; i++) { const p = w.pts[i]; if (run.length) l += Math.hypot(p[0] - run[run.length - 1][0], p[1] - run[run.length - 1][1]); run.push(p); if (l > 34) { go(); run = [p]; l = 0; } } go(); }
    for (const b of field.bridges) { const l = Math.hypot(b.to[0] - b.from[0], b.to[1] - b.from[1]), y = deckOf(b), a = Math.atan2(-(b.to[1] - b.from[1]), b.to[0] - b.from[0]), s = cell((b.from[0] + b.to[0]) / 2, (b.from[1] + b.to[1]) / 2), at = (t: number): P2 => [b.from[0] + (b.to[0] - b.from[0]) * t, b.from[1] + (b.to[1] - b.from[1]) * t]; s.at([b.from[0], 0, b.from[1]], a, () => bridge(s, l, b.w, y, t => height(...at(t)), b.style ?? 'wood')); }
    for (const s of this.cells.values()) for (let i = 0; i < s.M.length; i += 4) this.used.add(s.M[i]);
  }
  // a tank rolls over wire or stakes
  flatten(x: number, z: number, yaw: number, r = 2.4) { const s = Math.sin(yaw), c = Math.cos(yaw); for (const b of this.bits) { if (!b.soft || Math.hypot(b.s.center.x - x, b.s.center.z - z) > b.s.radius + r) continue; const p = b.mesh.geometry.attributes.position as THREE.BufferAttribute, a = p.array as Float32Array; b.was ??= a.slice(); let hit = false; for (let i = 0; i < a.length; i += 3) { const dx = a[i] - x, dz = a[i + 2] - z, u = dx * c - dz * s, v = dx * s + dz * c; if (u > r || u < -r || v > 3 || v < -2.5) continue; const y = this.height(a[i], a[i + 2]) + 0.03, h = a[i + 1] - y; if (h < 0.06) continue; a[i + 1] = y + h * 0.07; a[i] += s * h * 0.6; a[i + 2] += c * h * 0.6; hit = true; } if (hit) p.needsUpdate = true; } }
  mend() { for (const b of this.bits) if (b.was) { const p = b.mesh.geometry.attributes.position as THREE.BufferAttribute; (p.array as Float32Array).set(b.was); p.needsUpdate = true; b.was = undefined; } }
  build(mats: Mats) {
    for (const [key, s] of this.cells) { if (!s.n) continue; this.tris += s.I.length / 3; const g = mats.geometry(s), mesh = new THREE.Mesh(g, mats.solid), shade = new THREE.Mesh(g, mats.shadow); mesh.frustumCulled = shade.frustumCulled = false; mesh.renderOrder = 1; this.frame.scene.add(mesh); this.frame.caster.add(shade); this.bits.push({ mesh, shade, s: g.boundingSphere!.clone(), soft: key.startsWith('soft') }); } this.cells.clear();
    const old = this.frame.onCascade; this.frame.onCascade = (c, m) => { old?.(c, m); this.fr.setFromProjectionMatrix(m); for (const b of this.bits) { const v = this.fr.intersectsSphere(b.s); if (c < 0) b.mesh.visible = v; else b.shade.visible = v; } };
  }
}
