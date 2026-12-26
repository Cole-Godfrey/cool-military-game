// the horse: real mesh reshaped a little, skinned to 24 bones, dressed with tack through the same builder as the soldiers.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { Vector3 } from 'three';
import { HBONES } from '../../src/shared/rig.ts';
import { meshField, texel, type Near, type Skin, type Skinned } from './bodyfield.ts';
import type { Lod, Model, Part, Weights } from './build.ts';
import * as M from './mats.ts';
import type { Mat } from './mats.ts';
import { shape, type MeshPart } from './mesh3.ts';
import { clamp, ellipsoid, limb, mirrorX, mix, noise, plane, smax, smin, smooth, sunion, type Sdf, type V3 } from './sdf.ts';

const DIR = path.resolve(import.meta.dirname, '../../raw/horse_oga/out'), K = 0.19;
export const HB = Object.fromEntries(HBONES.map((n, i) => [n, i])) as Record<(typeof HBONES)[number], number>;
const at = (z: number, y: number, x = 0) => new Vector3(x, (y + 5) * K, z * K);
export const HX = 0.165, HHX = 0.15; // half width between the front and the hind legs
export const HJ: Vector3[] = [
  at(-0.6, 2.0), at(1.2, 2.2), at(3.1, 2.3), at(4.75, 3.19), at(6.3, 3.65),
  ...[1, -1].flatMap(s => [at(2.75, 2.09, s * 0.12), at(2.55, -0.61, s * HX), at(2.05, -2.51, s * HX), at(1.75, -3.91, s * HX)]),
  ...[1, -1].flatMap(s => [at(-3.25, 1.79, s * 0.12), at(-2.55, -0.11, s * HHX), at(-3.39, -2.21, s * HHX), at(-2.95, -3.91, s * HHX)]),
  at(-4.55, 2.19), at(-5.45, -0.21), new Vector3(0, 1.585, 0.0),
];

interface HorseField extends ReturnType<typeof meshField> { mesh: Skinned; tex: Skin; mean: number }
let cached: Promise<HorseField> | null = null;
export const horseField = () => (cached ??= load());
async function load(): Promise<HorseField> {
  const j = JSON.parse(fs.readFileSync(path.join(DIR, 'horse.json'), 'utf8')), src = j.Plane, n = src.pos.length / 3, pos = new Float32Array(n * 3), tris = new Uint32Array(src.tris), uv = new Float32Array(src.uv);
  const conv = (x: number, y: number, z: number): V3 => { // slimmer than the draught horse it came from
    let X = x * K * 0.86, Y = (z + 5) * K, Z = -y * K; const low = smooth(0.62, 0.42, Y); if (low > 0) { const s = Math.sign(X), cx = s * (Z > -0.1 ? HX : HHX), front = Z > -0.1; const cz = front ? mix(at(1.75, -3.91).z, at(2.05, -2.51).z, clamp((Y - 0.2) / 0.27)) : mix(at(-2.95, -3.91).z, at(-3.39, -2.21).z, clamp((Y - 0.2) / 0.33)); const k = 1 - 0.2 * low; X = cx + (X - cx) * k; Z = cz + (Z - cz) * (1 - 0.13 * low); }
    const belly = smooth(1.1, 0.85, Y) * (1 - smooth(0.35, 0.5, Math.abs(Z + 0.05))) * (Math.abs(X) < 0.22 ? 1 : 0); if (Y > 0.7) Y += belly * 0.05; return [X, Y, Z]; };
  for (let i = 0; i < n; i++) pos.set(conv(src.pos[i * 3], src.pos[i * 3 + 1], src.pos[i * 3 + 2]), i * 3);
  // weights from bone capsules, then smoothed over the surface
  const seg: [number, Vector3, Vector3, number][] = [[HB.body, at(-2.6, 1.8), at(0.7, 1.7), 0.3], [HB.chest, at(0.8, 1.7), at(2.7, 1.4), 0.29], [HB.neck1, at(3.0, 2.2), at(4.7, 3.1), 0.18], [HB.neck2, at(4.75, 3.19), at(6.1, 3.7), 0.135], [HB.head, at(6.45, 3.5), at(7.9, 1.5), 0.12], [HB.tail1, HJ[HB.tail1], at(-5.1, 1.0), 0.05]];
  ([['L', 1], ['R', -1]] as const).forEach(([s, sx]) => { const f = (b: string) => HB[(b + s) as keyof typeof HB]; seg.push([f('fU'), at(2.75, 1.3, sx * 0.13), HJ[f('fL')], 0.13], [f('fL'), HJ[f('fL')], HJ[f('fC')], 0.075], [f('fC'), HJ[f('fC')], HJ[f('fH')], 0.05], [f('fH'), HJ[f('fH')], at(1.9, -4.8, sx * HX), 0.055], [f('hU'), at(-3.1, 1.2, sx * 0.14), HJ[f('hL')], 0.18], [f('hL'), HJ[f('hL')], HJ[f('hC')], 0.1], [f('hC'), HJ[f('hC')], HJ[f('hH')], 0.055], [f('hH'), HJ[f('hH')], at(-2.25, -4.8, sx * HHX), 0.06]); });
  let W = Array.from({ length: n }, () => new Float32Array(24)); const p = new Vector3(), d = new Vector3();
  for (let i = 0; i < n; i++) { p.fromArray(pos, i * 3); let s = 0; for (const [b, A, Bv, r] of seg) { d.copy(Bv).sub(A); const t = clamp(p.clone().sub(A).dot(d) / d.lengthSq()); const e = p.distanceTo(A.clone().addScaledVector(d, t)) / r; let w = Math.exp(-3.2 * e * e); if (b >= HB.fUL && b <= HB.hHR) { const left = (b - HB.fUL) % 8 < 4 ? 1 : -1; w *= smooth(-0.02, 0.05, p.x * left); } W[i][b] += w; s += w; } if (s < 1e-9) W[i][0] = s = 1; for (let k = 0; k < 24; k++) W[i][k] /= s; }
  const nb = Array.from({ length: n }, () => new Set<number>()); for (let i = 0; i < tris.length; i += 3) for (let k = 0; k < 3; k++) { nb[tris[i + k]].add(tris[i + ((k + 1) % 3)]); nb[tris[i + k]].add(tris[i + ((k + 2) % 3)]); }
  for (let it = 0; it < 5; it++) W = W.map((w, i) => { const o = new Float32Array(24); const q = nb[i]; for (const e of q) for (let k = 0; k < 24; k++) o[k] += W[e][k]; for (let k = 0; k < 24; k++) o[k] = 0.5 * w[k] + (0.5 * o[k]) / Math.max(1, q.size); return o; });
  const bi = new Uint8Array(n * 4), bw = new Float32Array(n * 4); W.forEach((w, i) => { const l = [...w].map((v, k) => [v, k]).sort((a, b) => b[0] - a[0]).slice(0, 4), s = l.reduce((a, e) => a + e[0], 0); l.forEach(([v, k], q) => { bi[i * 4 + q] = k; bw[i * 4 + q] = v / s; }); });
  const px = await sharp(path.join(DIR, 'HorseMain4k00.png')).resize(2048, 2048).removeAlpha().raw().toBuffer(), tex: Skin = { w: 2048, h: 2048, px }, mesh: Skinned = { pos, tris, uv, bi, bw };
  const f = meshField('horse', mesh, { o: [-0.45, -0.05, -1.1], n: [82, 165, 250], h: 0.011, soft: 0.02 }), raw = f.skinD, bl = f.blurD; // the source mesh is coarse, so round off the flanks
  f.skinD = (x, y, z) => { const k = smooth(0.62, 0.85, y) * smooth(1.16, 1.0, z); return k <= 0 ? raw(x, y, z) : mix(raw(x, y, z), bl(x, y, z), k); }; const soft = f.clothD, round = f.skinD, skull = ellipsoid([0, 1.58, 1.17], [0.108, 0.2, 0.2]);
  // the ears of the source are torn sheets, so they come off and new ones are put on. its eyes are shut, so they are opened
  const crop = (x: number, y: number, z: number, d: number) => { const g = smooth(1.61, 1.66, y) * smooth(1.17, 1.21, z); return g <= 0 ? d : mix(d, Math.max(d, skull(x, y, z)), g); };
  const bare: Sdf = (x, y, z) => crop(x, y, z, round(x, y, z)); f.skinD = (x, y, z) => { const d = bare(x, y, z); if (z < 1.3 || d > 0.05) return d; const e = eyeAt(x, y, z); return e.r > 0.05 ? d : Math.min(smin(d, Math.max(e.r - EYE - 0.0034, -e.lid), 0.005), e.r - EYE); }; f.clothD = (x, y, z) => Math.min(crop(x, y, z, soft(x, y, z)), bare(x, y, z));
  return { ...f, mesh, tex, mean: 0.42 };
}

const HEAD_A: V3 = [0, 1.66, 1.2], HEAD_B: V3 = [0, 1.2, 1.51]; // poll to nose
// the eye: r = how far from the middle of the ball, lid = below zero between the lids
const EYE = 0.024, unit = (a: V3): V3 => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; }, crossed = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], EN = unit([0.9, 0.12, 0.38]), EV = unit(crossed(EN, [0, -0.829, 0.559])), EU = crossed(EV, EN), EC: V3 = [0.111 - EN[0] * EYE, 1.538 - EN[1] * EYE, 1.367 - EN[2] * EYE];
const dot3 = (a: V3, x: number, y: number, z: number) => a[0] * x + a[1] * y + a[2] * z, eyeAt = (x: number, y: number, z: number) => { const a = Math.abs(x) - EC[0], b = y - EC[1], c = z - EC[2], u = dot3(EU, a, b, c), v = dot3(EV, a, b, c); return { r: Math.hypot(a, b, c), lid: Math.abs(v) - 0.0135 * (1 - (u / 0.0205) ** 2) }; };
// an ear is a leaf rolled into a cup that opens to the front. in = below zero inside the cup
const AU = unit([0.24, 1, 0.1]), AF = unit(crossed(crossed(AU, unit([0.5, 0, 1])), AU)), AS = crossed(AF, AU), AL = 0.168, AB: V3 = [0.056, 1.722, 1.207];
const earAt = (x: number, y: number, z: number) => { const a = Math.abs(x) - AB[0], b = y - AB[1], c = z - AB[2], h = dot3(AU, a, b, c) / AL, k = clamp(h), f = dot3(AF, a, b, c) - 0.016 * k * k, s = dot3(AS, a, b, c) + 0.012 * k * k, r = 0.034 * Math.pow(1 - Math.pow(Math.max(0, (k - 0.3) / 0.7), 1.9), 0.62) * mix(0.76, 1, smooth(0, 0.3, k)); const out = Math.max((Math.hypot(f / 0.8, s) - r) * 0.8, (h - 1) * AL, (-0.25 - h) * AL), cup = Math.hypot((f - 0.62 * r) / 0.9, s) - 0.7 * r + smooth(0.24, 0.06, k) * 0.03; return { d: smax(out, -cup, 0.004), cup }; };
export class HKit {
  near: Near = { u: 0, v: 0, bi: [], bw: [], dist: 0 }; back: number;
  constructor(public f: HorseField) { let y = 1.9; while (f.skinD(0, y, 0) > 0) y -= 0.002; this.back = y; }
  body: Weights = (x, y, z) => { this.f.nearest(x, y, z, this.near); return this.near.bi.map((b, i) => [b, this.near.bw[i]]); };
  rigid = (b: keyof typeof HB): Weights => () => [[HB[b], 1]];
  // cloth that hangs past the belly swings a little with the legs
  hang: Weights = (x, y, z) => { const k = 0.45 * smooth(1.05, 0.6, y), s = x > 0 ? 'L' : 'R', fr = smooth(-0.1, 0.15, z), b = z > 0.05 ? HB.chest : HB.body, a = smooth(0.12, 0.45, Math.abs(z - 0.05)) * k; if (y > 1.05) return this.body(x, y, z); return [[b, 1 - a], [HB[('fL' + s) as 'fLL'], a * fr], [HB[('hL' + s) as 'hLL'], a * (1 - fr)]]; };
  part = (name: string, f: Sdf, mat: Mat, w: Weights = this.body, o: Partial<Part> = {}): Part => ({ name, f, mat, w, ...o });
  head(x: number, y: number, z: number) { const d = [0, HEAD_B[1] - HEAD_A[1], HEAD_B[2] - HEAD_A[2]], l = Math.hypot(d[1], d[2]), u = (y - HEAD_A[1]) * d[1] / l + (z - HEAD_A[2]) * d[2] / l, s = (y - HEAD_A[1]) * d[2] / l - (z - HEAD_A[2]) * d[1] / l; void x; return [u / l, s]; } // along, and towards the forehead

  coat(o: { marks?: boolean; paint?: string; mane?: boolean } = {}): Part[] {
    const f = this.f, hide: Mat = s => { const c = [0, 0, 0]; s.skin(c); const lum = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11, mx = Math.max(...c), sat = mx > 0 ? (mx - Math.min(...c)) / mx : 0; const face = s.z > 1.1 ? 1 : 0; const w = o.marks && face ? smooth(0.36, 0.2, sat) * smooth(0.35, 0.55, lum) : 0; const hoof = smooth(0.105, 0.09, s.y), leg = smooth(0.72, 0.4, s.y); const nz = noise(s.x * 9, s.y * 7, s.z * 7) * 0.12 + noise(s.x * 60, s.y * 22, s.z * 60) * 0.05;
      const muz = smooth(1.42, 1.52, s.z) * (s.z > 1.3 ? 1 : 0); const g = clamp(0.62 * Math.pow(lum / f.mean, 0.42) * (1 + nz) * (1 - 0.5 * leg) * (1 - 0.4 * muz), 0.05, 0.98); s.r = s.g = s.b = g; s.tint = 1; s.metal = 0; s.rough = 0.56 + nz;
      if (o.paint && noise(s.x * 3 + 9, s.y * 3.2, s.z * 3.2) + noise(s.x * 7, s.y * 7, s.z * 7) * 0.4 > 0.1 && leg < 0.6) { M.paint(s, M.hex(o.paint), 1); s.tint = 0; } if (w > 0) { M.paint(s, [0.8, 0.77, 0.72], w); s.tint *= 1 - w; } if (s.z > 1.3) { const e = eyeAt(s.x, s.y, s.z), q = smooth(0.036, 0.024, e.r) * 0.6; if (e.r < EYE + 0.0012 && e.lid < 0.001) { M.paint(s, [0.045, 0.03, 0.022], 1); s.tint = 0; s.rough = 0.06; } else if (q > 0) { s.r *= 1 - q; s.g *= 1 - q; s.b *= 1 - q; M.paint(s, [0.16, 0.13, 0.115], q * (1 - s.tint)); } } if (hoof > 0) { M.paint(s, [0.23, 0.19, 0.16], hoof); s.tint *= 1 - hoof; s.rough = mix(s.rough, 0.45, hoof); } };
    const hairM: Mat = s => { const k = s.z < -0.7 ? 90 : 6 /* the tail is round, the mane lies on the neck */, n = noise(s.x * k, s.y * 6, s.z * 90 + s.y * 9), g = clamp(0.24 + n * 0.14 + noise(s.x * 6, s.y * 3, s.z * 26) * 0.07); s.r = s.g = s.b = g; s.tint = 1; s.metal = 0; s.rough = 0.7; }, earM: Mat = s => { hide(s); s.tint = Math.max(s.tint, 0.999); const { cup } = earAt(s.x, s.y, s.z), k = 1 - 0.62 * smooth(0.004, -0.004, cup - 0.003), g = 0.5 * k * (1 - 0.3 * smooth(0.14, 0.165, s.y - AB[1])) * (1 + noise(s.x * 60, s.y * 14, s.z * 60) * 0.12); s.r = s.g = s.b = g; s.rough = 0.62; };
    // mane falls to the right, with a forelock between the ears
    const crest: V3[] = [[0, 1.5, 0.48], [0, 1.66, 0.72], [0, 1.755, 0.95], [0, 1.795, 1.12], [0, 1.77, 1.19]]; const mane: Sdf = (x, y, z) => { const n = noise(z * 34, y * 7, 2) * 0.05, cy = z < 0.72 ? mix(1.49, 1.66, clamp((z - 0.48) / 0.24)) : z < 0.95 ? mix(1.66, 1.755, (z - 0.72) / 0.23) : mix(1.755, 1.8, clamp((z - 0.95) / 0.17)); const c = f.clothD(x, y, z), q = smooth(1.07, 1.2, z), end = 0.018 * q; const side = Math.max(c - 0.019 + 0.011 * q - noise(x * 4, y * 3.5, z * 40 + y * 5) * 0.012, x - 0.022, cy - 0.17 + n - y); return Math.max(Math.min(side, smax(c - 0.034 + end, Math.abs(x) - 0.022, 0.01)), 0.47 - z + n * 0.4, z - 1.2, cy - 0.2 - y); }; void crest;
    const FL: [V3, number][] = [[[0.003, 1.755, 1.16], 0.018], [[0.005, 1.758, 1.24], 0.026], [[0.007, 1.738, 1.31], 0.027], [[0.005, 1.692, 1.35], 0.024], [[-0.003, 1.63, 1.398], 0.017], [[-0.011, 1.566, 1.432], 0.005]], fore = sunion(0.012, ...FL.slice(1).map(([b, r], i) => limb(FL[i][0], b, FL[i][1], r))), T1 = HJ[HB.tail1], tail = sunion(0.05, limb([0, T1.y + 0.02, T1.z + 0.02], [0, 1.2, -0.955], 0.032, 0.05), limb([0, 1.2, -0.955], [0, 0.72, -1.0], 0.052, 0.066), limb([0, 0.72, -1.0], [0, 0.42, -0.985], 0.06, 0.014));
    return [this.part('skin', f.skinD, hide), this.part('ears', (x, y, z) => (y < 1.6 || z < 1.1 ? 0.1 : earAt(x, y, z).d), earM, this.rigid('head')),
      ...(o.mane === false ? [] : [this.part('mane', mane, hairM, this.body, { bump: (x, y, z) => 0.005 * noise(x * 5, y * 4, z * 85 + y * 9) + 0.0022 * noise(x * 8, y * 6, z * 170 + y * 14) }), this.part('forelock', (x, y, z) => fore(x, y, z) - noise(x * 60, y * 4, z * 4) * 0.007, s => { hairM(s); const g = clamp(0.25 + noise(s.x * 100, s.y * 5, s.z * 5) * 0.16 + noise(s.x * 260, s.y * 9, s.z * 9) * 0.2); s.r = s.g = s.b = g; }, this.rigid('head'), { bump: (x, y, z) => 0.004 * noise(x * 100, y * 5, z * 5) + 0.0022 * noise(x * 260, y * 9, z * 9) })]),
      this.part('tail', (x, y, z) => tail(x, y, z) - noise(x * 60, y * 9, z * 60) * 0.022, hairM, (_x, y) => { const k = smooth(1.22, 0.85, y); return [[HB.tail1, 1 - k], [HB.tail2, k]]; }, { bump: (x, y, z) => 0.004 * noise(x * 150, y * 12, z * 150) })];
  }
  // second dye channel: metal slot is reused for it on animals, so tack avoids true metal
  dye = (v = 0.6, rough = 0.9): Mat => s => { const n = noise(s.x * 30, s.y * 30, s.z * 30) * 0.05 + noise(s.x * 200, s.y * 200, s.z * 200) * 0.04; s.r = s.g = s.b = clamp(v + n); s.metal = 1; s.tint = 0; s.rough = rough; };
  bridle(color = '#2a1c12', studs?: string): Part { const c = this.f.clothD, st = studs ? M.flat(studs, 0.35) : null, lea = M.leather(color);
    const line = (y: number, z: number, a: number[], b: number[]) => { const p = b[0] - a[0], q = b[1] - a[1], l = Math.hypot(p, q), k = ((y - a[0]) * p + (z - a[1]) * q) / l; return [Math.abs((y - a[0]) * q - (z - a[1]) * p) / l, k, l]; }, top = [1.772, 1.135], knot = [1.605, 1.206], front = [1.7, 1.345], low = [1.23, 1.424];
    const straps = (x: number, y: number, z: number) => { const [t, s] = this.head(x, y, z), h = line(y, z, top, knot), k = line(y, z, knot, low), b = line(y, z, [1.628, 1.197], front); return [[h[0] - 0.0105 + Math.max(0, h[1] - h[2]), h[1]], [k[0] - 0.0095 + Math.max(0, -k[1], k[1] - k[2]), k[1]], [b[0] - 0.0095 + Math.max(0, -b[1]), Math.atan2(x, z - 1.17) * 0.12], [Math.abs(t - 0.62) * 0.555 - 0.0105, Math.atan2(x, s + 0.01) * 0.09]]; };
    return this.part('bridle', (x, y, z) => { if (z < 1.02 || y > 1.85) return 0.1; let d = 1; for (const q of straps(x, y, z)) d = Math.min(d, q[0]); return Math.max(c(x, y, z) - 0.0085, d); }, s => { lea(s); if (!st) return; if (Math.hypot(s.y - 1.628, s.z - 1.2) < 0.0145 && Math.abs(s.x) > 0.05) { st(s); return; } for (const [i, q] of straps(s.x, s.y, s.z).entries()) { const m = q[1] / 0.03; if (q[0] < -0.0035 && (Math.abs(m - Math.round(m)) * 0.03) ** 2 + (q[0] + (i === 0 || i === 3 ? 0.0105 : 0.0095)) ** 2 < 0.0055 ** 2) st(s); } }, this.rigid('head')); }
  girth(color = '#2f1f14', o: { breast?: boolean; crupper?: boolean; bosses?: string; w?: number } = {}): Part { const c = this.f.clothD, w = o.w ?? 0.018, lea = M.leather(color), bo = o.bosses ? M.flat(o.bosses, 0.35) : null; const bosses: V3[] = [[0, 1.13, 0.77], [0.17, 1.2, 0.6], [0.2, 1.28, -0.62]];
    return this.part('straps', (x, y, z) => { const g = Math.max(Math.abs(z - 0.27 + (1.2 - y) * 0.12) - 0.032, 0.78 - y, y - 1.6), b = o.breast ? Math.max(Math.abs(y - 1.14 - Math.max(0, 0.72 - z) * 0.42) - w, 0.12 - z, z - 0.95) : 1, k = o.crupper ? Math.min(Math.max(Math.abs(y - 1.26 + Math.max(0, -0.55 - z) * 0.5) - w, z + 0.2), Math.max(Math.abs(x) - w, z + 0.1, 1.3 - y)) : 1; return Math.max(c(x, y, z) - 0.0095, Math.min(g, b, k)); }, s => { lea(s); if (bo) for (const q of bosses) if (Math.hypot(Math.abs(s.x) - q[0], s.y - q[1], s.z - q[2]) < 0.032) bo(s); }, this.body); }
  // cloth over the back. trim draws a border
  cloth(o: { mat: Mat; trim?: Mat; z0?: number; z1?: number; low?: number; w?: number; round?: number; swag?: number }): Part { const { z0 = -0.36, z1 = 0.24, low = 1.08, w = 0.026, round = 0.1 } = o, c = this.f.clothD; const edge = (x: number, y: number, z: number) => { const cz = (z0 + z1) / 2, hz = (z1 - z0) / 2, u = Math.abs(z - cz) - hz + round, v = low - y + round; return Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(Math.max(u, v), 0) - round + 0 * x; }; const hang: Sdf = (x, y, z) => c(x, Math.max(y, 1.18), z);
    return this.part('cloth', (x, y, z) => smax(Math.min(c(x, y, z), hang(x, y, z)) - 0.015 - noise(x * 11, y * 9, z * 11) * 0.004, edge(x, y, z), 0.004), o.trim ? M.over(o.mat, o.trim, s => M.band(-edge(s.x, s.y, s.z), 0.008, 0.008 + w)) : o.mat, this.hang, { bump: M.foldBump(0.003, 20, 14) }); }
  saddle(kind: 'pad' | 'horned' | 'war' | 'hussar' | 'english', color = '#4a2e1c'): Part[] {
    const y0 = this.back, c = this.f.clothD, lea = M.leather(color, { rough: 0.5 }), seat = ellipsoid([0, y0 + 0.012, -0.005], [0.165, 0.04, 0.23]); if (kind === 'pad') return [];
    const flap: Sdf = (x, y, z) => smax(c(x, y, z) - 0.026, Math.max(Math.abs(z - 0.03) - 0.13 - (y0 - y) * 0.12, y0 - (kind === 'english' ? 0.5 : 0.36) - y), 0.01); let top: Sdf = seat;
    if (kind === 'horned') { const h = (x: number, z: number): Sdf => limb([x, y0 + 0.0, z], [x * 1.25, y0 + 0.1, z * 1.12], 0.034, 0.022); top = sunion(0.03, seat, h(0.13, 0.17), h(-0.13, 0.17), h(0.13, -0.17), h(-0.13, -0.17)); }
    if (kind === 'war') top = sunion(0.03, seat, (x, y, z) => Math.max(Math.abs(z - 0.215 + (y - y0) * 0.1) - 0.016, Math.hypot(x, (y - y0 + 0.05) * 0.9) - 0.19), (x, y, z) => Math.max(Math.abs(z + 0.22 + (y - y0) * 0.25 - x * x * 1.6) - 0.016, Math.hypot(x, (y - y0 + 0.06) * 0.85) - 0.225));
    if (kind === 'hussar') top = sunion(0.03, seat, limb([0, y0 + 0.0, 0.2], [0, y0 + 0.13, 0.24], 0.03, 0.022), limb([0, y0 + 0.02, -0.21], [0, y0 + 0.14, -0.265], 0.045, 0.028)); if (kind === 'english') top = sunion(0.04, seat, ellipsoid([0, y0 + 0.03, 0.19], [0.1, 0.045, 0.04]), ellipsoid([0, y0 + 0.035, -0.2], [0.15, 0.045, 0.05]));
    return [this.part('saddle', (x, y, z) => smin(top(x, y, z), flap(x, y, z), 0.02), lea, this.rigid('saddle'))];
  }
  fleece(color = '#d9d0bb', z0 = -0.3, z1 = 0.26, low = 1.22): Part { const c = this.f.clothD; return this.part('fleece', (x, y, z) => smax(c(x, y, z) - 0.052 - noise(x * 24, y * 24, z * 24) * 0.007, Math.max(Math.abs(z - (z0 + z1) / 2) - (z1 - z0) / 2 + noise(x * 14, y * 14, 3) * 0.02, low + noise(z * 16, 1, x * 5) * 0.03 - y), 0.02), M.wool(color), this.rigid('saddle'), { bump: (x, y, z) => 0.0035 * M.curl(x, y, z) }); }
  blanketRoll(color: string): Part { return this.part('roll', limb([-0.27, this.back + 0.02, -0.3], [0.27, this.back + 0.02, -0.3], 0.06, 0.06), M.cloth(color), this.rigid('saddle')); }
  // full cloth covering for tournament and war
  caparison(mat: Mat, hem = 0.52, o: { head?: boolean; gap?: boolean } = {}): Part[] {
    const c = this.f.clothD, drop: Sdf = (x, y, z) => { const q = Math.max(y, 1.14), w = Math.sin(z * 34 + x * 20) * 0.016 * smooth(1.15, 0.7, y) + noise(x * 9, y * 3, z * 11) * 0.02 * smooth(1.2, 0.8, y); return c(x * (1 - 0.06 * smooth(1.1, 0.5, y)), q, z) - 0.024 - w; };
    const out = [this.part('caparison', (x, y, z) => smax(smax(drop(x, y, z), hem + noise(z * 8, x * 8, 1) * 0.02 - y, 0.005), Math.max(z - 1.05 - Math.max(0, y - 1.3) * 0.45, (y < 1.1 ? Math.abs(z - 0.06) < 0.12 && o.gap ? 0.02 : -1 : -1), Math.max(-0.86 - z, 0) + (z < -0.8 && Math.abs(x) < 0.05 ? 0.02 : -1)), 0.01), mat, this.hang, { bump: M.foldBump(0.005, 18, 5) })];
    if (o.head) out.push(this.part('hood', (x, y, z) => { const [t] = this.head(x, y, z); return z < 0.9 ? 0.1 : Math.max(c(x, y, z) - 0.016, t - 0.58, 0.05 - eyeAt(x, y, z).r, y - 1.8 + Math.max(0, 0.05 - Math.abs(x)) * -1); }, mat, this.body, { bump: M.foldBump(0.003, 20, 20) })); return out;
  }
  barding(mat: Mat, o: { bump?: M.Bump; low?: number; neck?: boolean; rear?: boolean; off?: number } = {}): Part[] { const c = this.f.clothD, low = o.low ?? 0.86, hang: Sdf = (x, y, z) => c(x, Math.max(y, 1.05), z), off = o.off ?? 0.026; return [this.part('barding', (x, y, z) => smax(smax(Math.min(c(x, y, z), hang(x, y, z)) - off, low - y, 0.006), Math.max(o.neck === false ? z - 0.62 : z - 1.02 - (Math.max(y, 1.22) - 1.5) * 0.5, o.rear === false ? 0.12 - z : -0.84 - z), 0.008), mat, this.hang, { bump: o.bump })]; }
  chamfron(mat: Mat, spike = false): Part { const c = this.f.clothD, sp = limb([0, 1.62, 1.33], [0, 1.7, 1.46], 0.014, 0.002); return this.part('chamfron', (x, y, z) => { const [t, s] = this.head(x, y, z); if (z < 1.1) return 0.1; const d = Math.max(c(x, y, z) - 0.014, -0.02 - s, t - 0.74, 0.049 - eyeAt(x, y, z).r); return spike ? Math.min(d, sp(x, y, z)) : d; }, mat, this.rigid('head')); }
  chanfeather(color: string): Part { const f = sunion(0.02, limb([0, 1.745, 1.155], [0, 1.98, 1.19], 0.014, 0.035), limb([0, 1.98, 1.19], [0, 2.02, 1.12], 0.035, 0.012)); return this.part('plume', (x, y, z) => f(x, y, z) - noise(x * 60, y * 30, z * 60) * 0.01, M.hair(color), this.rigid('head')); }
}

// reins, stirrups and bits. off is how thick the covering on the horse's neck is, so the reins stay outside it
const rider: V3 = [0.03, 0.27, 0.27];
export const reins = (color = '#2a1c12', off = 0.012) => (l: number, f: HorseField): MeshPart[] => { if (l > 2) return []; const S = HJ[HB.saddle], h: V3 = [S.x + rider[0], S.y + rider[1], S.z + rider[2]], out: MeshPart[] = []; const w = l === 2 ? 0.009 : 0.0065; for (const s of [-1, 1]) { const bit: V3 = [s * 0.07, 1.252, 1.398], mid: V3 = [s * 0.29, 1.5, 0.8]; const n = [7, 4, 2][l], pts: V3[] = [], bones: string[] = []; for (let i = 0; i <= n; i++) { const t = i / n, a = [0, 1, 2].map(k => mix(mix(bit[k], mid[k], t), mix(mid[k], h[k], t), t)) as V3; if (i > 0) while (Math.abs(a[0]) < 0.45 && f.skinD(a[0], a[1], a[2]) < off + w) a[0] += s * 0.004; pts.push(a); } for (let i = 1; i < n; i++) pts[i][0] = s * Math.max(Math.abs(pts[i][0]), Math.abs(pts[i - 1][0] + pts[i + 1][0]) / 2); const m = shape(); const sec = pts.map(p => [[p[0], p[1] + w, p[2]], [p[0] + w * 0.6, p[1] - w, p[2]], [p[0] - w * 0.6, p[1] - w, p[2]]] as V3[]); m.loft(sec, true, false, false); const part = m.part(M.leather(color), 'root', 0, 0.2); sec.forEach((_, i) => { const t = i / n; for (let q = 0; q < 3; q++) bones.push(t < 0.22 ? 'head' : t < 0.45 ? 'neck2' : t < 0.7 ? 'neck1' : 'saddle'); }); out.push(part.pos.length / 9 === bones.length / 3 ? { ...part, bones } : part); if (l === 0) out.push({ ...shape().tube([...Array(11)].map((_, i): V3 => [s * 0.072, 1.243 + Math.sin(i * 0.6283) * 0.027, 1.412 + Math.cos(i * 0.6283) * 0.027]), 0.0042, 4).part(M.flat('#8b8c8a', 0.3), 'root', 0, 0.4), bone: 'head' }); } return out; };
export const stirrups = (metal = '#5a5d61', leather = '#2f1f14') => (l: number): MeshPart[] => { if (l > 1) return []; const S = HJ[HB.saddle], o: MeshPart[] = []; for (const s of [-1, 1]) { const f: V3 = [s * 0.325, S.y - 0.66, 0.09]; o.push(shape().tube([[s * 0.17, S.y - 0.08, 0.05], [s * 0.29, S.y - 0.3, 0.05], [f[0], f[1] + 0.13, f[2]]], 0.009, 4).part(M.leather(leather), 'root', 0, 0.3), shape().tube([[f[0] - 0.055, f[1], f[2]], [f[0] - 0.05, f[1] + 0.09, f[2]], [f[0], f[1] + 0.135, f[2]], [f[0] + 0.05, f[1] + 0.09, f[2]], [f[0] + 0.055, f[1], f[2]], [f[0] - 0.055, f[1], f[2]]], 0.007, 4).part(M.flat(metal, 0.35), 'root', 0, 0.6)); } return o.map(p => ({ ...p, bone: 'root' })); };

export interface Tack { parts: (k: HKit) => (Part | Part[])[]; props?: ((l: number, f: HorseField) => MeshPart[])[]; marks?: boolean; paint?: string; mane?: boolean }
export const HLODS: Lod[] = [{ tris: 4600, tex: 1024, cell: 0.012 }, { tris: 1300, tex: 512, cell: 0.012 }, { tris: 380, tex: 256, cell: 0.022 }, { tris: 120, tex: 128, cell: 0.03 }];
export async function horse(t: Tack): Promise<Model> {
  const f = await horseField(), k = new HKit(f), near: Near = { u: 0, v: 0, bi: [], bw: [], dist: 0 }; const S = HJ[HB.saddle];
  return { parts: [...k.coat({ marks: t.marks ?? true, paint: t.paint, mane: t.mane }), ...t.parts(k).flat()], props: l => (t.props ?? []).flatMap(p => p(l, f)), propAt: () => [0, 0, 0], boneIndex: b => (b === 'root' ? HB.saddle : HB[b as keyof typeof HB]) ?? 0,
    skin: (x, y, z, out) => { f.nearest(x, y, z, near); texel(f.tex, near.u, near.v, out); return null; }, warp: (x, y, z) => { const h = 1 + 0.5 * smooth(1.0, 1.2, z); return [x * h, 1.4 + (y - 1.4) * h, 1.2 + (z - 1.2) * h]; }, box: [[-0.5, -0.02, -1.14], [0.5, 2.1, 1.66]] };
  void S;
}

// lamellar rows that run along the horse instead of round a man, and level across the chest and the rump
const cellH = (x: number, y: number, z: number) => { const q = smooth(0.52, 0.78, Math.abs(z)) * smooth(1.46, 1.28, y), inw = 0.27 - Math.abs(x), v = (y + (1 - q) * inw) / 0.056, r = Math.floor(v), u = (z + Math.sign(z) * q * inw) / 0.038 + (r & 1) * 0.5; return { a: u - Math.floor(u) - 0.5, b: v - r, id: noise(Math.floor(u) * 3.7, r * 5.3, 1) }; };
const plateBump: M.Bump = (x, y, z) => { const { a, b } = cellH(x, y, z); return 0.0045 * (1 - b * 0.7) * (1 - smooth(0.36, 0.5, Math.abs(a))); };
const plates = (color: string, lace: string): Mat => { const c = M.hex(color), l = M.hex(lace); return s => { const { a, b, id } = cellH(s.x, s.y, s.z), e = smooth(0.36, 0.5, Math.abs(a)), k = (0.95 + id * 0.5) * (1 - e * 0.6) * (1 - smooth(0.82, 1, b) * 0.5); s.r = c[0] * k; s.g = c[1] * k; s.b = c[2] * k; s.rough = 0.48; s.metal = 0; s.tint = 0; M.paint(s, l, M.band(b, 0.5, 0.82, 0.05) * M.band(Math.abs(a), 0.08, 0.28, 0.05)); }; };
const red = '#8c2a22', gold = '#c9a04a';
export const TACK: Record<string, Tack> = {
  h_pad: { parts: k => [k.bridle('#4a2e1a'), k.cloth({ mat: k.dye(0.62), trim: M.cloth('#d9b86a'), low: 1.12 }), k.girth('#4a2e1a')], props: [reins('#4a2e1a')] },
  h_roman: { parts: k => [k.bridle('#4a2418', gold), k.cloth({ mat: k.dye(0.6), trim: M.cloth(gold), low: 1.0 }), ...k.saddle('horned', '#6b3a22'), k.girth('#4a2418', { breast: true, crupper: true, bosses: gold })], props: [reins('#4a2418')] },
  h_war: { parts: k => [k.bridle(), k.cloth({ mat: k.dye(0.6), low: 1.06, z0: -0.34, z1: 0.27 }), ...k.saddle('war'), k.girth('#2f1f14', { breast: true, crupper: true })], props: [reins(), stirrups()] },
  h_capar: { mane: false, parts: k => [...k.caparison(k.dye(0.62), 0.5, { head: true }), k.bridle(), ...k.saddle('war', '#5a2a1c')], props: [reins('#2a1c12', 0.06), stirrups()] },
  h_lamel: { mane: false, parts: k => [...k.barding(plates('#6d665c', '#7a2a1e'), { bump: plateBump, low: 0.8 }), k.chamfron(M.flat('#7d7f80', 0.45)), ...k.saddle('war', '#4a2418')], props: [reins('#2a1c12', 0.048), stirrups()] },
  h_east: { parts: k => [k.bridle('#5a2418', gold), k.cloth({ mat: k.dye(0.6), trim: M.cloth(gold), low: 0.92, z0: -0.5, z1: 0.26, w: 0.04 }), ...k.saddle('hussar', '#6b2f1c'), k.girth('#5a2418', { breast: true, crupper: true, bosses: gold }), k.chanfeather(red)], props: [reins('#5a2418'), stirrups(gold)] },
  h_steppe: { parts: k => [k.bridle('#4a2e1a'), k.cloth({ mat: k.dye(0.55), low: 1.1 }), ...k.saddle('hussar', '#5a3420'), k.girth('#3a2416', { breast: true })], props: [reins('#4a2e1a'), stirrups()] },
  h_shab: { parts: k => [k.bridle('#1a1514', gold), k.cloth({ mat: k.dye(0.62), trim: M.cloth('#e0d6bd'), low: 0.94, z0: -0.62, z1: 0.3, w: 0.035, round: 0.13 }), ...k.saddle('hussar', '#2a1d16'), k.fleece('#e0d8c4'), k.girth('#1a1514', { breast: true, crupper: true }), k.blanketRoll('#7a7d80')], props: [reins('#1a1514'), stirrups()] },
  h_officer: { parts: k => [k.bridle('#1a1514', gold), k.cloth({ mat: k.dye(0.6), trim: M.cloth(gold), low: 0.98, z0: -0.52, z1: 0.24, w: 0.04 }), ...k.saddle('english', '#4a2a1a'), k.girth('#1a1514', { breast: true })], props: [reins('#1a1514'), stirrups(gold)] },
  h_cav: { parts: k => [k.bridle('#1a1514'), k.cloth({ mat: k.dye(0.6), trim: M.cloth('#d6a62e'), low: 1.08, w: 0.018 }), ...k.saddle('english', '#3a2418'), k.girth('#1a1514'), k.blanketRoll('#7d7d78')], props: [reins('#1a1514'), stirrups()] },
  h_native: { marks: false, paint: '#d9d2c2', parts: k => [k.cloth({ mat: k.dye(0.62), trim: M.cloth('#e6dcc4'), low: 1.2, z0: -0.26, z1: 0.2, w: 0.02 }), k.girth('#4a3220')], props: [reins('#4a3220')] },
  h_samurai: { parts: k => [k.bridle('#7d1d1a', '#1d1a1a'), k.cloth({ mat: k.dye(0.58), trim: M.cloth('#1d1a1a'), low: 1.08, z0: -0.3, z1: 0.24 }), ...k.saddle('war', '#1d1614'), k.girth('#7d1d1a', { breast: true, crupper: true, w: 0.026 })], props: [reins('#7d1d1a'), stirrups('#1d1a1a')] },
  h_bare: { parts: k => [k.bridle('#4a2e1a')] },
};
void mirrorX; void plane;
