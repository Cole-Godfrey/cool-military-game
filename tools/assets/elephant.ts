// the war elephant, sculpted from soft shapes, 2.75 m at the shoulder.
import { Vector3 } from 'three';
import { EBONES } from '../../src/shared/rig.ts';
import type { Lod, Model, Part, Weights } from './build.ts';
import * as M from './mats.ts';
import type { Mat } from './mats.ts';
import { clamp, ellipsoid, fbm, grow, limb, mix, noise, smax, smin, smooth, sunion, type Sdf, type V3 } from './sdf.ts';

export const EB = Object.fromEntries(EBONES.map((n, i) => [n, i])) as Record<(typeof EBONES)[number], number>;
const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
export const TIP = v(0, 0.3, 2.3); // end of the trunk
export const EJ: Vector3[] = [
  v(0, 1.85, -0.75), v(0, 1.95, 0.35), v(0, 2.12, 0.98), v(0, 2.36, 1.42),
  v(0, 2.02, 2.0), v(0, 1.58, 2.2), v(0, 1.12, 2.26), v(0, 0.68, 2.22), v(0.4, 2.34, 1.42), v(-0.4, 2.34, 1.42), v(0, 2.12, -1.52), v(0, 1.4, -1.7),
  ...[1, -1].flatMap(s => [v(s * 0.42, 1.72, 0.66), v(s * 0.43, 0.8, 0.72), v(s * 0.43, 0.2, 0.68)]),
  ...[1, -1].flatMap(s => [v(s * 0.38, 1.72, -1.0), v(s * 0.41, 0.95, -0.88), v(s * 0.41, 0.22, -1.08)]),
];
export const SEATS: V3[] = [[0, 2.72, 1.02], [0, 2.74, 0.28], [0, 2.7, -0.52]]; // driver, then two behind

const sym = (f: Sdf): Sdf => (x, y, z) => f(Math.abs(x), y, z);
const body = sunion(0.3, ellipsoid([0, 1.8, -0.22], [0.74, 0.8, 1.25]), ellipsoid([0, 1.88, 0.6], [0.62, 0.7, 0.55]), ellipsoid([0, 1.84, -1.02], [0.6, 0.7, 0.52]), limb([0, 2.44, 0.45], [0, 2.4, -0.95], 0.2, 0.16));
const legs = sym(sunion(0.1, limb([0.36, 1.75, 0.66], [0.425, 0.86, 0.72], 0.32, 0.19), limb([0.425, 0.86, 0.72], [0.43, 0.26, 0.69], 0.185, 0.165), limb([0.43, 0.2, 0.69], [0.435, 0.06, 0.73], 0.2, 0.235)));
const hind = sym(sunion(0.12, limb([0.3, 1.7, -0.98], [0.405, 1.0, -0.88], 0.42, 0.24), limb([0.405, 1.0, -0.88], [0.415, 0.3, -1.08], 0.225, 0.165), limb([0.415, 0.22, -1.08], [0.42, 0.06, -1.03], 0.18, 0.215)));
const head = sunion(0.16, ellipsoid([0, 2.38, 1.54], [0.4, 0.42, 0.42]), sym(ellipsoid([0.17, 2.66, 1.46], [0.24, 0.2, 0.28])), sym(ellipsoid([0.23, 2.12, 1.6], [0.2, 0.3, 0.26])), limb([0, 2.36, 1.78], [0, 2.02, 2.0], 0.3, 0.235), limb([0, 1.93, 1.5], [0, 1.72, 1.86], 0.19, 0.09), sym(limb([0.18, 2.06, 1.86], [0.225, 1.86, 2.04], 0.13, 0.095)));
const trunk = sunion(0.12, limb([0, 2.08, 1.96], [0, 1.6, 2.19], 0.25, 0.19), limb([0, 1.6, 2.19], [0, 1.12, 2.26], 0.19, 0.15), limb([0, 1.12, 2.26], [0, 0.68, 2.22], 0.15, 0.115), limb([0, 0.68, 2.22], [0, 0.34, 2.24], 0.115, 0.085), limb([0, 0.34, 2.24], [0, 0.29, 2.32], 0.085, 0.07));
const neck = limb([0, 1.98, 0.8], [0, 2.2, 1.38], 0.56, 0.43);
const BI: Sdf = (x, y, z) => { let d = smin(body(x, y, z), neck(x, y, z), 0.24); if (y < 2.3) { d = smin(d, legs(x, y, z), 0.2); d = smin(d, hind(x, y, z), 0.22); } return z > 0.9 ? smin(smin(d, head(x, y, z), 0.16), trunk(x, y, z), 0.12) : d; };
// temples and eye sockets sink in, the soles are flat
export const hide: Sdf = (x, y, z) => { const a = Math.abs(x); let d = BI(x, y, z); if (z > 1.2) { const t = Math.hypot(a - 0.42, y - 2.42, z - 1.72); d += 0.05 * smooth(0.24, 0, t); const e = Math.hypot(a - 0.355, y - 2.2, z - 1.8); d += 0.03 * smooth(0.1, 0.02, e) - 0.018 * smooth(0.05, 0, Math.abs(e - 0.085)) * (y > 2.2 ? 1 : 0.5); } return smax(d, 0.015 - y, 0.03); };
// thin hanging ears that lean back over the neck
const EU = v(0.8, 0, -0.6), EW = v(0.6, 0, 0.8), ear2 = (u: number, w: number) => smin(smin(Math.hypot(u - 0.24, w - 0.1) - 0.36, Math.hypot(u - 0.3, w + 0.26) - 0.27, 0.12), Math.hypot(u - 0.16, w + 0.56) - 0.13, 0.22);
const earF: Sdf = (x, y, z) => { const a = Math.abs(x) - 0.38, b = y - 2.36, c = z - 1.46, u = a * EU.x + c * EU.z, w = a * EW.x + c * EW.z; const bend = -0.34 * Math.max(0, u - 0.12) * Math.max(0, u) + 0.02 * smooth(0, 0.12, u) + 0.018 * Math.sin(b * 11 + u * 6) * smooth(0.15, 0.6, u); const d2 = Math.max(ear2(u, b) + 0.012 * noise(u * 9, b * 9, 3), -0.06 - u); return smax(d2, Math.abs(w - bend) - mix(0.032, 0.024, smooth(0, 0.4, u)), 0.02) * 0.8; };
const tusk = sym(sunion(0.03, limb([0.22, 1.98, 1.9], [0.26, 1.66, 2.3], 0.07, 0.06), limb([0.26, 1.66, 2.3], [0.245, 1.56, 2.68], 0.06, 0.046), limb([0.245, 1.56, 2.68], [0.2, 1.64, 3.04], 0.046, 0.02)));
const tail = sunion(0.06, limb([0, 2.16, -1.42], [0, 1.9, -1.62], 0.09, 0.055), limb([0, 1.9, -1.62], [0, 1.05, -1.72], 0.052, 0.028));
const tuft = limb([0, 1.1, -1.72], [0, 0.78, -1.72], 0.03, 0.05);

// ---------- skin
const cracks = (x: number, y: number, z: number, s: number) => { const w = noise(x * s * 0.5, y * s * 0.5, z * s * 0.5) * 0.8; return Math.abs(noise(x * s + w, y * s, z * s + w)); };
const hideBump: M.Bump = (x, y, z) => { const tr = z > 1.95 && y < 2.1 ? 1 : 0, low = smooth(1.3, 0.7, y); let b = -0.007 * (1 - smooth(0, 0.14, cracks(x, y * 1.4, z * 1.2, 4.5))) - 0.003 * (1 - smooth(0, 0.18, cracks(x, y, z, 14))) - 0.0014 * (1 - smooth(0, 0.25, cracks(x, y, z, 40))); if (tr) b = b * 0.4 + 0.004 * Math.sin((y + 0.05 * noise(x * 6, y * 8, z * 6)) * 125) * smooth(2.1, 1.7, y); if (low && z < 1.5) b += 0.0025 * low * Math.sin((y + 0.09 * noise(x * 5, y * 4, z * 5)) * 70) * smooth(0.12, 0.3, y); return b; };
const SKIN: V3 = [0.36, 0.335, 0.31];
const hideMat = (o: { paint?: [string, string] }): Mat => s => { const { x, y, z } = s, big = fbm(x * 1.7, y * 1.7, z * 1.7, 4), c7 = cracks(x, y * 1.4, z * 1.2, 4.5), c21 = cracks(x, y, z, 14), cr = (1 - smooth(0, 0.12, c7)) * 0.2 + (1 - smooth(0, 0.15, c21)) * 0.1, k = (1 + big * 0.5) * (1 - cr); let c: V3 = [SKIN[0] * k, SKIN[1] * k, SKIN[2] * k]; const earthy = smooth(-0.1, 0.35, noise(x * 2.3, y * 2.3 + 4, z * 2.3)) * 0.35 * smooth(2.0, 0.6, y); c = [mix(c[0], 0.42, earthy), mix(c[1], 0.35, earthy), mix(c[2], 0.27, earthy)];
  const pink = smooth(0.12, 0.42, noise(x * 26, y * 26, z * 26) + 0.25) * clamp(smooth(1.9, 2.05, z) * smooth(1.2, 1.9, y) * 0.8 + (Math.abs(x) > 0.42 && z < 1.4 && z > 0.8 && y > 1.6 ? 0.5 : 0)); c = [mix(c[0], 0.55, pink * 0.34), mix(c[1], 0.42, pink * 0.34), mix(c[2], 0.37, pink * 0.34)]; s.r = c[0]; s.g = c[1]; s.b = c[2]; s.rough = 0.82; s.metal = 0; s.tint = 0;
  if (y < 0.13) { const leg = [[0.43, 0.73, 0.235], [0.42, -1.03, 0.215]] as const; for (const [lx, lz, r] of leg) { const dx = Math.abs(x) - lx, dz = z - lz; if (Math.hypot(dx, dz) < r + 0.06 && dz > 0.02) { const a = Math.atan2(dx, dz), n = Math.abs(a * 2.2 - Math.round(a * 2.2)); if (n < 0.34 && y > 0.02 && y < 0.105) M.paint(s, [0.62, 0.55, 0.44], 0.85); } } }
  if (Math.hypot(Math.abs(x) - 0.36, y - 2.2, z - 1.8) < 0.06) M.paint(s, [0.12, 0.1, 0.09], 0.5); if (o.paint && z > 1.55 && y > 1.7) { const p = M.hex(o.paint[0]), q = M.hex(o.paint[1]), e = Math.abs(x) * 1.15 - (y - 1.86) * 0.3, on = y < 2.62 && y > 1.86; if (on && e < 0) M.paint(s, q, 0.55 + noise(x * 20, y * 20, z * 20) * 0.4); if (y < 2.65 && y > 1.8 && Math.abs(e) < 0.014) M.paint(s, p, 0.7); if (on && e < -0.03 && Math.abs(((y * 9) % 1) - 0.5) < 0.07) M.paint(s, p, 0.6); } };
const ivory: Mat = s => { const n = noise(s.x * 20, s.y * 20, s.z * 6), t = smooth(2.1, 2.4, s.z); s.r = mix(0.55, 0.84, t) + n * 0.05; s.g = mix(0.45, 0.78, t) + n * 0.05; s.b = mix(0.33, 0.64, t) + n * 0.05; s.rough = 0.35; s.metal = 0; s.tint = 0; };

// ---------- weights
type Seg = [number, V3, V3, number]; const p3 = (q: Vector3): V3 => [q.x, q.y, q.z];
const SEG: Seg[] = [[EB.body, [0, 1.85, -1.1], [0, 1.9, -0.25], 0.74], [EB.chest, [0, 1.9, 0.05], [0, 1.9, 0.75], 0.7], [EB.neck, [0, 2.1, 1.0], [0, 2.2, 1.25], 0.5], [EB.head, [0, 2.45, 1.5], [0, 2.1, 1.85], 0.42], [EB.trunk1, [0, 1.95, 2.05], p3(EJ[5]), 0.22], [EB.trunk2, p3(EJ[5]), p3(EJ[6]), 0.17], [EB.trunk3, p3(EJ[6]), p3(EJ[7]), 0.13], [EB.trunk4, p3(EJ[7]), [0, 0.3, 2.25], 0.12]];
for (const s of [1, -1]) { const S = s > 0 ? 'L' : 'R', f = (b: string) => EB[(b + S) as keyof typeof EB]; SEG.push([f('fU'), [s * 0.42, 1.5, 0.67], [s * 0.43, 0.88, 0.72], 0.3], [f('fL'), [s * 0.43, 0.76, 0.72], [s * 0.43, 0.27, 0.69], 0.2], [f('fF'), [s * 0.43, 0.17, 0.69], [s * 0.43, 0, 0.75], 0.2], [f('hU'), [s * 0.39, 1.5, -0.98], [s * 0.41, 1.04, -0.88], 0.36], [f('hL'), [s * 0.41, 0.9, -0.89], [s * 0.41, 0.3, -1.08], 0.21], [f('hF'), [s * 0.41, 0.18, -1.08], [s * 0.41, 0, -1.02], 0.2]); }
const weigh: Weights = (x, y, z) => { const o: [number, number][] = []; let sum = 0; for (const [b, A, B, r] of SEG) { const leg = b >= EB.fUL; if (leg && ((b - EB.fUL) % 6 < 3 ? x < -0.05 : x > 0.05)) continue; const dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], t = clamp(((x - A[0]) * dx + (y - A[1]) * dy + (z - A[2]) * dz) / (dx * dx + dy * dy + dz * dz)), e = Math.hypot(x - A[0] - dx * t, y - A[1] - dy * t, z - A[2] - dz * t) / r; let w = Math.exp(-3.4 * e * e); if (leg) w *= smooth(-0.05, 0.12, Math.abs(x)); if (w > 1e-12) { o.push([b, w]); sum += w; } } return sum ? o.map(([b, w]) => [b, w / sum]) : [[EB.body, 1]]; };
const only = (b: keyof typeof EB): Weights => () => [[EB[b], 1]];
const earW: Weights = (x, y, z) => { const a = Math.abs(x) - 0.38, u = a * EU.x + (z - 1.46) * EU.z, k = smooth(-0.02, 0.2, u); void y; return [[x > 0 ? EB.earL : EB.earR, k], [EB.head, 1 - k]]; };

export interface Rig2 { cloth?: { mat: Mat; trim?: Mat; low?: number; z0?: number; z1?: number }; paint?: [string, string]; rope?: string; front?: { mat: Mat; bump?: M.Bump }; armour?: { mat: Mat; bump: M.Bump }; caps?: string; bell?: string }
const part = (name: string, f: Sdf, mat: Mat, w: Weights = weigh, o: Partial<Part> = {}): Part => ({ name, f, mat, w, ...o });
export function elephant(o: Rig2): Model {
  const hang: Sdf = (x, y, z) => hide(x, Math.max(y, 1.72), z), P: Part[] = [part('hide', hide, hideMat(o), weigh, { bump: hideBump }), part('ears', earF, hideMat({}), earW, { bump: (x, y, z) => hideBump(x, y, z) * 0.7 }), part('tusks', o.caps ? tusk : tusk, o.caps ? M.over(ivory, M.brass(), s => M.band(s.z, 2.6, 2.66) + M.step(2.94, s.z)) : ivory, only('head')), part('tail', tail, hideMat({}), (_x, y) => { const k = smooth(1.75, 1.3, y); return [[EB.tail1, 1 - k], [EB.tail2, k]]; }), part('tuft', (x, y, z) => tuft(x, y, z) - noise(x * 60, y * 12, z * 60) * 0.02, M.hair('#1d1a18'), only('tail2')), part('eyes', sym((x, y, z) => Math.hypot(x - 0.352, y - 2.2, z - 1.795) - 0.03), M.flat('#1a0f08', 0.15), only('head'), { far: false })];
  if (o.cloth) { const { z0 = -1.2, z1 = 0.72, low = 1.45 } = o.cloth, edge = (y: number, z: number) => { const u = Math.abs(z - (z0 + z1) / 2) - (z1 - z0) / 2 + 0.14, q = low - y + 0.14; return Math.hypot(Math.max(u, 0), Math.max(q, 0)) + Math.min(Math.max(u, q), 0) - 0.14; }; const m = o.cloth.trim ? M.over(o.cloth.mat, o.cloth.trim, s => { const e = -edge(s.y, s.z); return M.band(e, 0.02, 0.09) + M.band(e, 0.11, 0.125) + M.band(e, 0.005, 0.012); }) : o.cloth.mat; P.push(part('cloth', (x, y, z) => smax(Math.min(hide(x, y, z), hang(x, y, z)) - 0.035 - noise(x * 5, y * 4, z * 5) * 0.012, edge(y, z), 0.01), m, weigh, { bump: M.foldBump(0.006, 9, 6) })); }
  const rope = M.cloth(o.rope ?? '#8f7a52', { weave: 0.2, worn: 0.3 }), ring = (z0: number, slope: number, lo: number, hi: number): Sdf => (x, y, z) => Math.max(hide(x, y, z) - (o.cloth ? 0.062 : 0.03), Math.abs(z - z0 - (y - 2) * slope) - 0.028, lo - y, y - hi); P.push(part('ropes', (x, y, z) => Math.min(ring(0.36, 0.02, 0.97, 3)(x, y, z), ring(-0.52, 0.04, 0.97, 3)(x, y, z), Math.max(ring(1.12, 0.35, 1.2, 3)(x, y, z), 0.0), Math.max(hide(x, y, z) - 0.04, Math.abs(y - 2.1 + Math.max(0, z + 1.0) * 0.0) - 0.026, z + 0.95, -1.75 - z)), rope, weigh, { far: false, bump: (x, y, z) => 0.004 * Math.sin((x + y * 1.3 + z) * 150) }));
  if (o.front) P.push(part('front', (x, y, z) => Math.max(hide(x, y, z) - 0.03, 1.5 - z, Math.hypot(x * 1.25, (y - 2.4) * 0.72) - 0.34, -Math.max(0.12 - Math.hypot(Math.abs(x) - 0.36, y - 2.2, z - 1.8), -1)), o.front.mat, only('head'), { bump: o.front.bump }));
  if (o.armour) P.push(part('armour', (x, y, z) => smax(Math.min(hide(x, y, z), hang(x, y, z)) - 0.055, Math.max(1.15 + noise(z * 5, 1, x * 2) * 0.02 - y, z - 0.98, -1.35 - z), 0.01), o.armour.mat, weigh, { bump: o.armour.bump }));
  if (o.bell) P.push(part('bell', limb([0, 1.38, 1.06], [0, 1.25, 1.08], 0.05, 0.085), M.brass(), only('chest'), { far: false }));
  return { parts: P, props: () => [], propAt: () => [0, 0, 0], boneIndex: b => EB[b as keyof typeof EB] ?? 0, skin: () => null, warp: (x, y, z) => { const h = 1 + 0.45 * smooth(1.2, 1.6, z); return [x * h, 1.9 + (y - 1.9) * h, 1.4 + (z - 1.4) * h]; }, box: [[-1.12, -0.02, -1.95], [1.12, 3.0, 3.16]] };
}
export const ELODS: Lod[] = [{ tris: 8200, tex: 1024, cell: 0.026 }, { tris: 2600, tex: 512, cell: 0.026 }, { tris: 800, tex: 256, cell: 0.045 }, { tris: 240, tex: 128, cell: 0.06 }];
// rows of iron plates laced onto cloth, running along the flank
const cell = (x: number, y: number, z: number) => { const v = (Math.atan2(y - 1.75, Math.abs(x) + 1e-4) * 0.75) / 0.15 + 20, r = Math.floor(v), u = z / 0.1 + (r & 1) * 0.5 + 40; return { a: u - Math.floor(u) - 0.5, b: v - r, id: noise(Math.floor(u) * 3.7, r * 5.3, 1) }; };
const plateBump: M.Bump = (x, y, z) => { const { a, b } = cell(x, y, z); return 0.012 * (1 - b * 0.6) * (1 - smooth(0.36, 0.48, Math.abs(a))) * smooth(0, 0.08, b); };
const plates: Mat = s => { const { a, b, id } = cell(s.x, s.y, s.z), e = Math.max(smooth(0.38, 0.47, Math.abs(a)), smooth(0.9, 1, b)), k = 0.42 + id * 0.16 + noise(s.x * 14, s.y * 14, s.z * 14) * 0.08; s.r = mix(k, 0.3, e); s.g = mix(k * 0.98, 0.09, e); s.b = mix(k * 0.94, 0.07, e); s.rough = 0.5; s.metal = 0; s.tint = 0; if (s.y < 1.24) M.paint(s, M.hex('#7a2b1e'), 1); };
export const BEASTS: Record<string, Rig2> = {
  e_porus: { cloth: { mat: M.cloth('#8a2f22'), trim: M.cloth('#c99a3c') }, paint: ['#d8d0bd', '#b5402c'], rope: '#a08a5c', caps: 'y', bell: 'y' },
  e_punic: { cloth: { mat: M.cloth('#5a2342'), trim: M.cloth('#c9b27a'), low: 1.6, z0: -1.05 }, rope: '#6d5638' },
  e_lodi: { armour: { mat: plates, bump: plateBump }, front: { mat: M.metal('#8d8a80', { rough: 0.45 }) }, rope: '#7a2b1e', caps: 'y', bell: 'y' },
};
void grow;
