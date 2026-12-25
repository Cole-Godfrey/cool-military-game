// builds a battlefield from its description: heights, footing, ground cover and where trees and props stand.
// the battle and the picture both come from here, so it only uses the repeatable maths.
import { clamp, cos, exp, len, mix, PI, Rng, sin } from '../sim/math.ts';
import { G } from '../sim/types.ts';

export type P2 = [number, number];
export type Edit =
  | { t: 'hill'; at: P2; r: number; h: number; rz?: number; rot?: number; flat?: number }  // smooth mound, flat = share of the top that is level
  | { t: 'ridge'; pts: P2[]; w: number; h: number; back?: number }                        // back = width of the far slope if different
  | { t: 'cut'; pts: P2[]; w: number; d: number; soft?: number }                          // ditch, sunken lane, trench
  | { t: 'level'; at: P2; r: number; y?: number; k?: number }
  | { t: 'tilt'; dir: number; from: number; to: number; h: number }                       // ground climbs by h between two lines across a heading
  | { t: 'cliff'; pts: P2[]; h: number; w: number };                                      // ground left of the line is higher by h
export type Crop = 'wheat' | 'plough' | 'stubble' | 'reeds' | 'scrub' | 'heather' | 'flowers' | 'bare' | 'snow';
export type Paint =
  | { t: 'road'; pts: P2[]; w?: number; paved?: boolean }
  | { t: 'river'; pts: P2[]; w: number; d?: number; fords?: [number, number, number][]; frozen?: boolean; shallow?: boolean }
  | { t: 'sea'; edge: 'n' | 's' | 'e' | 'w'; at: number; wob?: number; wide?: number }     // wide: a great river, with land again on the far side
  | { t: 'mud' | 'marsh' | 'rough'; poly: P2[] }
  | { t: 'crop'; poly: P2[]; crop: Crop }
  | { t: 'wood'; poly: P2[]; n: number; kind?: string }                                   // n = trees per 100 m square
  | { t: 'trees'; at: P2[]; kind?: string }
  | { t: 'trench'; pts: P2[]; w?: number }
  | { t: 'craters'; at: [number, number, number][] }                                     // shell holes: x, z, radius
  | { t: 'stakes' | 'wall' | 'hedge' | 'fence' | 'wire' | 'wagons' | 'breastwork'; pts: P2[]; gaps?: [number, number, number][]; style?: string; side?: number }
  | { t: 'house'; at: P2; w: number; l: number; h?: number; rot?: number; style?: string }
  | { t: 'prop'; at: P2; kind: string; rot?: number; r?: number; s?: number }
  | { t: 'bridge'; from: P2; to: P2; w: number; style?: string; rise?: number };
export interface FieldSpec {
  size: number; geo: [number, number, number, number]; // lat, lon, compass bearing the player faces, how many real metres one game metre stands for
  relief?: number;      // how much of the real relief to keep on the field itself
  lift?: number;        // vertical exaggeration of the far landscape
  edits?: Edit[]; paint?: Paint[]; bumps?: number;
  biome: string; sky: string; sun?: number; haze?: number; weather?: 'rain' | 'snow' | 'dust' | 'ash'; wind?: number;
  forest?: number; forestKind?: string[]; bushes?: number; rocks?: number; clear?: number; // trees outside the field, and loose cover on it
}
export interface Land { near: Int16Array; far: Int16Array; nn: number; fn: number; ns: number; fs: number; unit: number }
export interface Tree { x: number; z: number; kind: string; s: number; rot: number; solid: boolean }
export interface Wall { kind: string; style: string; side?: number; pts: P2[] }
export interface Bridge { from: P2; to: P2; w: number; style?: string; rise: number; ya: number; yb: number }
export interface Field {
  size: number; span: number; n: number; h: Float32Array; kn: number; kind: Uint8Array;
  far: Float32Array; farN: number; farSpan: number;
  splat: Uint8Array; sn: number;           // rgba: worn earth, crop or second cover, mud, wet or water edge
  grass: Uint8Array;                       // height of cover, type, which way the rows run, and wild growth: above 128 scrub, below it lush
  trees: Tree[]; walls: Wall[]; water: { y: number; kind: 'river' | 'sea' | 'ice'; pts?: P2[]; w?: number }[]; roads: { pts: P2[]; w: number }[]; houses: Extract<Paint, { t: 'house' }>[]; props: { x: number; z: number; y: number; kind: string; rot: number; s: number }[]; bridges: Bridge[];
}
// height of a bridge's deck, t from 0 to 1 along it
export const deckOf = (b: Bridge) => (t: number) => mix(b.ya, b.yb, t) + sin(t * PI) * b.rise;
export const onDeck = (list: Bridge[], x: number, z: number): number => { for (const b of list) { const [d, t] = segD(x, z, b.from, b.to); if (d < b.w / 2 + 0.2 && t > 0 && t < 1) return deckOf(b)(t); } return -1e9; };
// room taken up by things soldiers have to walk around
const SOLID: Record<string, number> = { heap: 1.7, fountain: 3.2, tram: 1.3, wreck: 1.7, boxcar: 1.5, boxcarb: 1.5, tent: 1.5, tentb: 1.9, greytent: 1.4, bell: 1.9, pavilion: 2.2, pavilionb: 2, otag: 3.2, tentround: 2, yurt: 2.5, wagon: 1.5, wagonopen: 1.5, cart: 1.1, haycart: 1.3, sackcart: 1.1, barrelcart: 1.1, barrels: 1, crates: 0.8, ammo: 0.9, sacks: 1.1, haystack: 1.7, stook: 0.4, cheval: 1.1, hedgehog: 0.8, mantlet: 0.7, well: 1, stone: 0.7, siege: 1.8, shrine: 0, trireme: 2.3, galley: 2.2, longship: 2.1, boat: 1.2 };
const LONG: Record<string, number> = { trireme: 15, galley: 11, longship: 10, boat: 5, boxcar: 2.4, boxcarb: 2.4, tram: 3.2, wreck: 1.6 };

// ---------- shapes
export const segD = (x: number, z: number, a: P2, b: P2): [number, number, number] => { const dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz || 1e-6, t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / l, 0, 1), px = x - a[0] - dx * t, pz = z - a[1] - dz * t; return [Math.sqrt(px * px + pz * pz), t, dx * (z - a[1]) - dz * (x - a[0])]; };
export const lineD = (x: number, z: number, p: P2[]): [number, number, number] => { let d = 1e9, at = 0, side = 0, run = 0; for (let i = 0; i + 1 < p.length; i++) { const q = segD(x, z, p[i], p[i + 1]), l = len(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]); if (q[0] < d) { d = q[0]; at = run + q[1] * l; side = q[2]; } run += l; } return [d, at, side]; };
export const inside = (x: number, z: number, p: P2[]): boolean => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
export const polyD = (x: number, z: number, p: P2[]): number => { const d = lineD(x, z, [...p, p[0]])[0]; return inside(x, z, p) ? -d : d; };
const sm = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hash = (i: number, j: number, s: number) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 2147483647 - 5); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const noise = (x: number, z: number, s = 1): number => { const i = Math.floor(x), j = Math.floor(z), a = x - i, b = z - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return mix(mix(hash(i, j, s), hash(i + 1, j, s), u), mix(hash(i, j + 1, s), hash(i + 1, j + 1, s), u), v) * 2 - 1; };
export const fbm = (x: number, z: number, o = 4, s = 1): number => { let a = 0, k = 0.5; for (let i = 0; i < o; i++) { a += k * noise(x, z, s + i * 17); x = x * 2.03 + 11.3; z = z * 2.03 + 7.7; k *= 0.5; } return a; };
// round off a drawn line so rivers and roads bend naturally
export const curve = (p: P2[], step = 6): P2[] => { if (p.length < 3) return p; const o: P2[] = []; for (let i = 0; i + 1 < p.length; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)], n = Math.max(1, Math.ceil(len(c[0] - b[0], c[1] - b[1]) / step)); for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; o.push([0, 1].map(q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3)) as P2); } } o.push(p[p.length - 1]); return o; };

const grid = (a: Int16Array, n: number, span: number, unit: number) => (x: number, z: number) => { const fx = clamp((x / span + 0.5) * (n - 1), 0, n - 1.001), fz = clamp((z / span + 0.5) * (n - 1), 0, n - 1.001), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, p = i + j * n; return mix(mix(a[p], a[p + 1], u), mix(a[p + n], a[p + n + 1], u), v) * unit; };

export function buildField(spec: FieldSpec, land: Land | null, seed = 1): Field {
  const BANK: Record<string, number> = { '': 1, logs: 1, earth: 1.25, cotton: 0.45, gabion: 0.4 }, banks = (spec.paint ?? []).filter(p => p.t === 'breastwork' && BANK[p.style ?? '']) as { pts: P2[]; style?: string; gaps?: [number, number, number][] }[], fine = banks.length || (spec.paint ?? []).some(p => p.t === 'trench'); // narrow earthworks need a closer grid
  const size = spec.size, span = size * 1.5, n = Math.round(span / (fine ? 0.85 : 1.5)) + 1, h = new Float32Array(n * n), step = span / (n - 1), relief = spec.relief ?? 1, bumps = spec.bumps ?? 1, half = size / 2; const R = new Rng(seed * 7919 + 13);
  const near = land ? grid(land.near, land.nn, land.ns, land.unit) : () => 0, wide = land ? grid(land.far, land.fn, land.fs, land.unit) : () => 0; const base = land ? near(0, 0) : 0;
  const edits = (spec.edits ?? []).map(e => ('pts' in e ? { ...e, pts: curve(e.pts) } : e)) as Edit[], paint = (spec.paint ?? []).map(p => ('pts' in p && (p.t === 'river' || p.t === 'road' || p.t === 'trench') ? { ...p, pts: curve(p.pts) } : p)) as Paint[]; const rivers = paint.filter(p => p.t === 'river') as Extract<Paint, { t: 'river' }>[], seas = paint.filter(p => p.t === 'sea') as Extract<Paint, { t: 'sea' }>[], trenches = paint.filter(p => p.t === 'trench') as Extract<Paint, { t: 'trench' }>[];
  const seaD = (s: Extract<Paint, { t: 'sea' }>, x: number, z: number) => { const e = s.edge, u = e === 'n' || e === 's' ? x : z, v = e === 'n' ? z : e === 's' ? -z : e === 'e' ? -x : x; return v - s.at - fbm(u / 60, 3.3, 3, 5) * (s.wob ?? 10); }; // positive = out at sea
  const raw = (x: number, z: number) => { // real relief, thinned out on the field itself
    const e = Math.max(Math.abs(x), Math.abs(z)), k = mix(relief, 1, sm(half * 0.95, span / 2, e)); return (near(x, z) - base) * k; };
  const shape = (x: number, z: number): number => {
    let y = raw(x, z); for (const e of edits) {
      if (e.t === 'hill') { let dx = x - e.at[0], dz = z - e.at[1]; if (e.rot) { const a = (e.rot * PI) / 180, c = cos(a), s = sin(a); [dx, dz] = [dx * c - dz * s, dx * s + dz * c]; } const d = len(dx / e.r, dz / (e.rz ?? e.r)); y += e.h * (1 - sm(e.flat ?? 0, 1, d)); }
      else if (e.t === 'ridge') { const [d, , s] = lineD(x, z, e.pts), w = s < 0 && e.back ? e.back : e.w; y += e.h * exp(-(d * d) / (w * w * 0.36)); }
      else if (e.t === 'cut') { const [d] = lineD(x, z, e.pts); y -= e.d * (1 - sm(e.w / 2, e.w / 2 + (e.soft ?? 1.5), d)); }
      else if (e.t === 'level') { const d = len(x - e.at[0], z - e.at[1]); y = mix(y, e.y ?? 0, (e.k ?? 1) * (1 - sm(e.r * 0.6, e.r, d))); }
      else if (e.t === 'tilt') { const a = (e.dir * PI) / 180, v = x * sin(a) + z * cos(a); y += e.h * sm(e.from, e.to, v); }
      else { const [d, , s] = lineD(x, z, e.pts); y += e.h * sm(-e.w, e.w, s > 0 ? d : -d); if (d < e.w * 1.3) { const r = 1 - Math.abs(noise(x / 13, z / 13, seed + 21)), q = 1 - Math.abs(noise(x / 5.5, z / 5.5, seed + 22)); y += (r * r * 0.7 + q * q * 0.22 - 0.42) * e.h * 0.2 * (1 - sm(e.w * 0.7, e.w * 1.3, d)); } } } // crags
    return y + (fbm(x / 118, z / 118, 2, seed + 6) * 1.5 + fbm(x / 42, z / 42, 4, seed) * 0.7 + noise(x / 7, z / 7, seed + 3) * 0.05) * bumps; }; // gentle waves that no plain is without
  // water sits at the lowest point of its bed, so carve afterwards
  const water: Field['water'] = []; const pre = new Float32Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) pre[i + j * n] = shape(i * step - span / 2, j * step - span / 2);
  const P = (x: number, z: number) => { const i = clamp(Math.round((x + span / 2) / step), 0, n - 1), j = clamp(Math.round((z + span / 2) / step), 0, n - 1); return pre[i + j * n]; };
  const lvl = rivers.map(r => { const v = r.pts.filter(p => Math.abs(p[0]) < span / 2 && Math.abs(p[1]) < span / 2).map(p => P(p[0], p[1])).sort((a, b) => a - b); return (v[Math.floor(v.length * 0.3)] ?? 0) - 0.55; }), slvl = seas.map(s => { const v: number[] = []; for (let t = -half * 0.95; t < half * 0.95; t += 8) { const q = s.at - 26; v.push(s.edge === 'n' ? P(t, q) : s.edge === 's' ? P(t, -q) : s.edge === 'e' ? P(-q, t) : P(q, t)); } v.sort((a, b) => a - b); return v[Math.floor(v.length * 0.3)] - 1.7; });
  rivers.forEach((r, i) => water.push({ y: lvl[i], kind: r.frozen ? 'ice' : 'river', pts: r.pts, w: r.w })); seas.forEach((_, i) => water.push({ y: slvl[i], kind: 'sea' }));
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = i * step - span / 2, z = j * step - span / 2; let y = pre[i + j * n];
    rivers.forEach((r, k) => { const d = lineD(x, z, r.pts)[0] + fbm(x / 9, z / 9, 2, 9) * 1.6, w = r.w / 2; if (d > w + 34) return; const L = lvl[k]; y = mix(y, Math.max(y, L + 0.5), 1 - sm(w + 3, w + 26, d)); y = mix(Math.min(y, L + 0.5 + Math.max(0, d - w) * 0.16), y, sm(w + 12, w + 34, d)); const deep = r.frozen ? 0.05 : r.shallow ? 0.42 : r.d ?? 1.7; let k2 = 1 - sm(w - 2.4, w + 1.6, d), dd = deep; for (const f of r.fords ?? []) dd = mix(0.38, dd, sm(f[2] * 0.7, f[2] * 1.25, len(x - f[0], z - f[1]))); y = mix(y, L - dd, k2); });
    seas.forEach((s, k) => { const d = seaD(s, x, z); y = mix(y, slvl[k] + 1.1 - d * 0.07, sm(-60, -8, d)); if (d > 0) y = Math.min(y, slvl[k] + 1.1 - d * 0.085); });
    for (const t of trenches) { const d = lineD(x, z, t.pts)[0], w = (t.w ?? 2) / 2; if (d < w + 5) { y += 0.42 * exp(-((d - w - 1.3) * (d - w - 1.3)) / 0.8); y -= 1.3 * (1 - sm(w - 0.2, w + 0.7, d)); } }
    for (const b of banks) { const [d, , s] = lineD(x, z, b.pts), e = s > 0 ? d : -d; if (d < 8 && !(b.gaps ?? []).some(q => len(x - q[0], z - q[1]) < q[2])) { y += BANK[b.style ?? ''] * exp(-((e - 1.5) * (e - 1.5)) / 1.5) * (e < 0.3 ? 0.4 : 1); y -= BANK[b.style ?? ''] * 0.7 * exp(-((e - 4.9) * (e - 4.9)) / 1.8); } }
    h[i + j * n] = y; }
  const holes = paint.flatMap(p => (p.t === 'craters' ? p.at : [])), around = (c: [number, number, number], m: number, grid: number, sp: number, f: (o: number, d: number) => void) => { const g = sp / m, q = c[2] * grid, i0 = Math.max(0, Math.floor((c[0] - q + sp / 2) / g)), i1 = Math.min(m - 1, Math.ceil((c[0] + q + sp / 2) / g)), j0 = Math.max(0, Math.floor((c[1] - q + sp / 2) / g)), j1 = Math.min(m - 1, Math.ceil((c[1] + q + sp / 2) / g)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = (i + 0.5) * g - sp / 2 - c[0], z = (j + 0.5) * g - sp / 2 - c[1]; f(i + j * m, (len(x, z) / c[2]) * (1 + noise(x / 2.1 + c[0], z / 2.1 + c[1], 13) * 0.16)); } };
  for (const c of holes) around(c, n, 2, span + step, (o, d) => { h[o] += c[2] * (0.14 * exp(-((d - 1.12) * (d - 1.12)) / 0.05) - 0.34 * (1 - sm(0.05, 1.05, d))); });
  const Y = (x: number, z: number) => { const fx = clamp((x + span / 2) / step, 0, n - 1.001), fz = clamp((z + span / 2) / step, 0, n - 1.001), i = fx | 0, j = fz | 0, a = fx - i, b = fz - j, p = i + j * n; return mix(mix(h[p], h[p + 1], a), mix(h[p + n], h[p + n + 1], a), b); };
  // far landscape, matched to the field at the seam
  const farSpan = land ? land.fs * 0.98 : 6000, farN = 257, far = new Float32Array(farN * farN), lift = spec.lift ?? 1; for (let j = 0; j < farN; j++) for (let i = 0; i < farN; i++) { const x = (i / (farN - 1) - 0.5) * farSpan, z = (j / (farN - 1) - 0.5) * farSpan, e = Math.max(Math.abs(x), Math.abs(z)); let y = (wide(x, z) - base) * mix(1, lift, sm(span * 0.5, span * 1.6, e)); y += fbm(x / 240, z / 240, 4, seed + 9) * 6 * sm(span * 0.5, span * 1.5, e); if (e < span / 2) y = Y(x, z); seas.forEach((s, k) => { const d = seaD(s, x, z); const low = s.wide ? mix(1.1 - d * 0.085, 2.5 + fbm(x / 160, z / 160, 3, 19) * 5, sm(s.wide - 70, s.wide + 50, d + fbm(x / 140, z / 140, 3, 29) * 120)) : 1.1 - d * 0.085; if (d > -span * 0.4) y = mix(y, d > 0 && s.wide ? slvl[k] + low : Math.min(y, slvl[k] + low), sm(-span * 0.4, 0, d)); }); far[i + j * farN] = y; }
  // feather the outer edge of the detailed part into the far part
  const F = (x: number, z: number) => { const fx = clamp((x / farSpan + 0.5) * (farN - 1), 0, farN - 1.001), fz = clamp((z / farSpan + 0.5) * (farN - 1), 0, farN - 1.001), i = fx | 0, j = fz | 0, a = fx - i, b = fz - j, p = i + j * farN; return mix(mix(far[p], far[p + 1], a), mix(far[p + farN], far[p + farN + 1], a), b); };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = i * step - span / 2, z = j * step - span / 2, e = Math.max(Math.abs(x), Math.abs(z)); const k = sm(span * 0.4, span * 0.495, e); if (k > 0) h[i + j * n] = mix(h[i + j * n], F(x, z), k); }

  // ---------- footing and cover
  const kn = Math.round(size / 1.25), kind = new Uint8Array(kn * kn), sn = 512, splat = new Uint8Array(sn * sn * 4), grass = new Uint8Array(sn * sn * 4), trees: Tree[] = [], walls: Wall[] = []; const crops = ['', 'wheat', 'plough', 'stubble', 'reeds', 'scrub', 'heather', 'flowers', 'bare', 'snow'];
  const cell = (x: number, z: number, k: number) => { const i = Math.floor((x / size + 0.5) * kn), j = Math.floor((z / size + 0.5) * kn); if (i >= 0 && j >= 0 && i < kn && j < kn) kind[i + j * kn] = k; };
  const gapAt = (g: [number, number, number][] | undefined, x: number, z: number) => (g ?? []).some(q => len(x - q[0], z - q[1]) < q[2]);
  const rules = [...paint.filter(p => p.t !== 'bridge'), ...paint.filter(p => p.t === 'bridge')].filter(p => p.t !== 'house' && p.t !== 'prop' && p.t !== 'trees'); for (let j = 0; j < kn; j++) for (let i = 0; i < kn; i++) {
    const x = ((i + 0.5) / kn - 0.5) * size, z = ((j + 0.5) / kn - 0.5) * size; let k: number = G.open;
    for (const p of rules) {
      if (p.t === 'road') { if (lineD(x, z, p.pts)[0] < (p.w ?? 4) / 2 && k !== G.deep) k = G.road; }
      else if (p.t === 'river') { const d = lineD(x, z, p.pts)[0] + fbm(x / 9, z / 9, 2, 9) * 1.6, w = p.w / 2; if (d < w) k = p.frozen ? G.ice : p.shallow || (p.fords ?? []).some(f => len(x - f[0], z - f[1]) < f[2]) || d > w - 1.6 ? G.shallow : G.deep; }
      else if (p.t === 'sea') { const d = seaD(p, x, z); if (d > 26) k = G.deep; else if (d > 12) k = G.shallow; }
      else if (p.t === 'mud' || p.t === 'marsh') { if (polyD(x, z, p.poly) + fbm(x / 12, z / 12, 2, 4) * 5 < 0 && k !== G.deep) k = p.t === 'marsh' && noise(x / 9, z / 9, 21) > 0.25 ? G.shallow : G.mud; }
      else if (p.t === 'rough') { if (polyD(x, z, p.poly) < 0) k = G.rough; }
      else if (p.t === 'crop') { if (p.crop === 'plough' && polyD(x, z, p.poly) < 0) k = G.rough; }
      else if (p.t === 'wood') { if (polyD(x, z, p.poly) + fbm(x / 14, z / 14, 2, 6) * 6 < 0 && k !== G.road) k = G.wood; }
      else if (p.t === 'trench') { if (lineD(x, z, p.pts)[0] < (p.w ?? 2) / 2 + 0.3) k = G.trench; }
      else if (p.t === 'bridge') { if (segD(x, z, p.from, p.to)[0] < p.w / 2) k = G.road; }
      else if ((p.t === 'wall' || p.t === 'hedge' || p.t === 'fence' || p.t === 'stakes' || p.t === 'wire' || p.t === 'wagons' || p.t === 'breastwork') && !gapAt(p.gaps, x, z)) { const d = lineD(x, z, p.pts)[0]; if (d < (p.t === 'wagons' ? 1.5 : p.t === 'stakes' ? 1.3 : 0.75)) k = p.t === 'stakes' || p.t === 'wire' ? G.stakes : p.t === 'wagons' ? G.block : G.ditch; else if ((p.t === 'wall' || p.t === 'breastwork') && d < 2.2 && k === G.open) k = G.trench; } }
    for (const e of edits) if (e.t === 'cut' && lineD(x, z, e.pts)[0] < e.w / 2 && e.d > 1.1) k = G.ditch; if (k === G.open || k === G.rough || k === G.wood) { const sx = Y(x + 4, z) - Y(x - 4, z), sz = Y(x, z + 4) - Y(x, z - 4); if (sx * sx + sz * sz > 42) k = G.block; } kind[i + j * kn] = k; } // too steep to climb
  for (const c of holes) around(c, kn, 1, size, (o, d) => { if (d < 0.85 && (kind[o] === G.open || kind[o] === G.road)) kind[o] = G.rough; });
  const put = (x: number, z: number, r: number) => { for (let a = -r; a <= r; a += 0.8) for (let b = -r; b <= r; b += 0.8) if (a * a + b * b <= r * r) cell(x + a, z + b, G.block); };
  const houses = paint.filter(p => p.t === 'house') as Extract<Paint, { t: 'house' }>[]; for (const b of houses) { const a = ((b.rot ?? 0) * PI) / 180, c = cos(a), s = sin(a); for (let u = -b.w / 2; u <= b.w / 2; u += 0.6) for (let v = -b.l / 2; v <= b.l / 2; v += 0.6) cell(b.at[0] + u * c + v * s, b.at[1] - u * s + v * c, G.block); }
  const props: Field['props'] = []; for (const p of paint) if (p.t === 'prop') { props.push({ x: p.at[0], z: p.at[1], y: Y(p.at[0], p.at[1]), kind: p.kind, rot: ((p.rot ?? R.range(0, 360)) * PI) / 180, s: p.s ?? 1 }); const w = p.kind.startsWith('wreck'), kd = w ? 'wreck' : p.kind, r = p.r ?? (SOLID[kd] ?? 0) * (p.s ?? 1), l = LONG[kd], a = props[props.length - 1].rot + (w ? PI / 2 : 0); if (l) for (let q = -l; q <= l; q += 1.5) put(p.at[0] + cos(a) * q, p.at[1] - sin(a) * q, r); else if (r) put(p.at[0], p.at[1], r); }
  for (const p of paint) if (p.t === 'stakes' || p.t === 'wall' || p.t === 'hedge' || p.t === 'fence' || p.t === 'wire' || p.t === 'wagons' || p.t === 'breastwork') { // split at the gaps
    let run: P2[] = []; const fl = () => { if (run.length > 1) walls.push({ kind: p.t, style: p.style ?? '', side: p.side, pts: run }); run = []; }; for (let i = 0; i + 1 < p.pts.length; i++) { const [a, b] = [p.pts[i], p.pts[i + 1]], l = len(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.ceil(l / 2)); for (let q = 0; q <= m; q++) { const x = mix(a[0], b[0], q / m), z = mix(a[1], b[1], q / m); if (gapAt(p.gaps, x, z)) fl(); else if (!run.length || len(x - run[run.length - 1][0], z - run[run.length - 1][1]) > 0.5) run.push([x, z]); } } fl(); }
  // trees: placed copses on the field, loose forest beyond it
  const kinds = spec.forestKind ?? ['oak'], add = (x: number, z: number, k: string | undefined, solid: boolean) => trees.push({ x, z, kind: k ?? kinds[Math.floor(R.next() * kinds.length)], s: R.range(0.75, 1.2), rot: R.range(0, 6.283), solid }); const K = (x: number, z: number) => { const i = Math.floor((x / size + 0.5) * kn), j = Math.floor((z / size + 0.5) * kn); return i >= 0 && j >= 0 && i < kn && j < kn ? kind[i + j * kn] : 0; };
  for (const p of paint) if (p.t === 'wood') { const xs = p.poly.map(q => q[0]), zs = p.poly.map(q => q[1]), x0 = Math.min(...xs) - 4, x1 = Math.max(...xs) + 4, z0 = Math.min(...zs) - 4, z1 = Math.max(...zs) + 4, gap = 100 / Math.sqrt(p.n); for (let z = z0; z < z1; z += gap) for (let x = x0; x < x1; x += gap) { const a = x + R.range(0, gap), b = z + R.range(0, gap); if (polyD(a, b, p.poly) + fbm(a / 14, b / 14, 2, 6) * 6 < 0 && K(a, b) !== G.road && K(a, b) !== G.deep && K(a, b) !== G.shallow) add(a, b, p.kind, true); } } else if (p.t === 'trees') for (const a of p.at) add(a[0], a[1], p.kind, true);
  for (const t of trees) if (Math.abs(t.x) < half && Math.abs(t.z) < half) cell(t.x, t.z, G.block); const wet = (x: number, z: number, y: number) => rivers.some(r => lineD(x, z, r.pts)[0] < r.w / 2 + 4) || seas.some((s, i) => seaD(s, x, z) > -14 || y < slvl[i] + 0.6);
  for (const w of walls) if (w.kind === 'hedge') for (let i = 0; i + 1 < w.pts.length; i++) { const [a, b] = [w.pts[i], w.pts[i + 1]], l = len(b[0] - a[0], b[1] - a[1]); for (let d = 0; d < l; d += 0.85) trees.push({ x: a[0] + ((b[0] - a[0]) * d) / l + R.range(-0.2, 0.2), z: a[1] + ((b[1] - a[1]) * d) / l + R.range(-0.2, 0.2), kind: 'hedge', s: R.range(0.85, 1.1), rot: R.range(0, 6.283), solid: false }); }
  if (spec.forest) { const reach = 1500, gap = 13; for (let z = -reach; z < reach; z += gap) for (let x = -reach; x < reach; x += gap) { const a = x + R.range(0, gap), b = z + R.range(0, gap), e = Math.max(Math.abs(a), Math.abs(b)); const q = R.next(), dens = fbm(a / 170, b / 170, 3, seed + 31) + spec.forest * 1.15 - 0.62; if (e < half + (spec.clear ?? 14) || dens < 0 || q > 0.25 + dens * 3) continue; const y = e < span / 2 ? Y(a, b) : F(a, b); if (!wet(a, b, y)) add(a, b, undefined, false); } }
  for (let k = 0; k < (spec.bushes ?? 0) * 3 * (size / 100) * (size / 100); k++) { const a = R.range(-half * 1.25, half * 1.25), b = R.range(-half * 1.25, half * 1.25); if ((K(a, b) === G.open || K(a, b) === G.wood) && fbm(a / 34, b / 34, 2, 77) > 0.02 && !wet(a, b, 1e9)) trees.push({ x: a, z: b, kind: 'bush', s: R.range(0.35, 1.15), rot: R.range(0, 6.283), solid: false }); }
  for (let k = 0; k < (spec.rocks ?? 0) * (size / 100) * (size / 100); k++) { const a = R.range(-half * 1.3, half * 1.3), b = R.range(-half * 1.3, half * 1.3); if (K(a, b) === G.open || K(a, b) === G.rough) props.push({ x: a, z: b, y: Y(a, b), kind: 'rock', rot: R.range(0, 6.283), s: R.range(0.25, 1) * R.range(0.5, 1.3) }); }

  // field edges grow bushes and the odd tree
  if (!/snow|sand|desert|mire|city/.test(spec.biome)) for (const p of paint) if (p.t === 'crop' && p.crop !== 'snow' && p.crop !== 'heather' && p.crop !== 'scrub') for (let i = 0; i < p.poly.length; i++) { const a = p.poly[i], b = p.poly[(i + 1) % p.poly.length], l = len(b[0] - a[0], b[1] - a[1]); for (let d = R.range(2, 14); d < l; d += R.range(4, 26)) { const x = mix(a[0], b[0], d / l) + R.range(-1.6, 1.6), z = mix(a[1], b[1], d / l) + R.range(-1.6, 1.6); if (K(x, z) === G.open && !wet(x, z, 1e9)) trees.push({ x, z, kind: 'bush', s: R.range(0.45, 1.0), rot: R.range(0, 6.283), solid: false }); } if (Math.abs(a[0]) > 105 && K(a[0], a[1]) === G.open && !wet(a[0], a[1], 1e9) && R.chance(0.6)) { trees.push({ x: a[0], z: a[1], kind: kinds[Math.floor(R.next() * kinds.length)], s: R.range(0.8, 1.15), rot: R.range(0, 6.283), solid: true }); cell(a[0], a[1], G.block); } }
  const city = spec.biome === 'city', wild = !/snow|sand|mire|forest|desert|city/.test(spec.biome), rowsOf = paint.map(p => { if (p.t !== 'crop') return 0; let best = 0, an = 0; for (let i = 0; i < p.poly.length; i++) { const a = p.poly[i], b = p.poly[(i + 1) % p.poly.length], l = len(b[0] - a[0], b[1] - a[1]); if (l > best) { best = l; an = Math.atan2(b[1] - a[1], b[0] - a[0]); } } return Math.round(((((an % PI) + PI) % PI) / PI) * 254); }); // which way each field was worked

  // ---------- what the ground looks like, over the detailed part
  for (let j = 0; j < sn; j++) for (let i = 0; i < sn; i++) {
    const x = ((i + 0.5) / sn - 0.5) * span, z = ((j + 0.5) / sn - 0.5) * span, o = (i + j * sn) * 4, w1 = fbm(x / 5, z / 5, 3, 41); let worn = 0, alt = 0, mud = 0, wetK = 0, gh = 1, gt = 0, row = 0, mix2 = 0; if (wild) { const q = fbm(x / 26, z / 26, 3, 61); mix2 = sm(0.04, 0.34, q) - sm(0.1, 0.4, -q); }
    if (city) { worn = sm(-0.12, 0.3, fbm(x / 17, z / 17, 3, 61) + w1 * 0.25) * 0.75; mud = sm(0.16, 0.5, fbm(x / 23, z / 23, 3, 67) + w1 * 0.2) * 0.6; }
    for (let pi = 0; pi < paint.length; pi++) { const p = paint[pi];
      if (p.t === 'road' && p.paved) { const [d] = lineD(x, z, p.pts), w = (p.w ?? 4) / 2; if (d < w + 0.4) { alt = Math.max(alt, 1 - sm(w - 0.5, w + 0.4, d + w1 * 0.3)); gt = 10; gh = 0; worn = Math.max(worn * 0.5, sm(0.12, 0.6, w1 + sm(w * 0.5, w, d) * 0.3)); } }
      else if (p.t === 'road') { const [d] = lineD(x, z, p.pts), w = (p.w ?? 4) / 2, e = 1 - sm(w * 0.72, w * 1.25, d + w1 * 0.9); worn = Math.max(worn, e); gh = Math.min(gh, 1 - e); }
      else if (p.t === 'river') { const d = lineD(x, z, p.pts)[0] + fbm(x / 9, z / 9, 2, 9) * 1.6, w = p.w / 2; wetK = Math.max(wetK, 1 - sm(w + 1, w + 6, d)); mud = Math.max(mud, (1 - sm(w, w + 4.5, d + w1 * 2)) * 0.9); gh = Math.min(gh, sm(w + 0.5, w + 3, d)); if (d < w + 7 && d > w + 0.5 && noise(x / 11, z / 11, 88) > 0.05) { gt = 4; gh = Math.max(gh, 0.9); } }
      else if (p.t === 'sea') { const d = seaD(p, x, z); worn = Math.max(worn, sm(-34, -16, d + w1 * 8)); wetK = Math.max(wetK, sm(-3, 6, d)); gh = Math.min(gh, 1 - sm(-32, -20, d + w1 * 8)); }
      else if (p.t === 'mud' || p.t === 'marsh') { const d = polyD(x, z, p.poly) + fbm(x / 12, z / 12, 2, 4) * 5, e = 1 - sm(-3, 3, d); mud = Math.max(mud, e * (0.72 + w1 * 0.8)); wetK = Math.max(wetK, e * (p.t === 'marsh' ? 0.75 : 0.4)); if (p.t === 'marsh' && d < 0) { gt = 4; gh = noise(x / 9, z / 9, 21) > 0.25 ? 0.2 : 0.9; } else gh = Math.min(gh, 1 - e * 0.85); }
      else if (p.t === 'crop' && p.crop === 'scrub') mix2 += (1 - sm(-9, 7, polyD(x, z, p.poly) + fbm(x / 17, z / 17, 3, 23) * 22)) * 1.5;
      else if (p.t === 'crop') { const d = polyD(x, z, p.poly) + (p.crop === 'heather' ? fbm(x / 17, z / 17, 3, 23) * 16 : 0) + w1 * 0.8 + noise(x / 21, z / 21, 51) * 1.5; if (d < 0.6) { alt = 1 - sm(-0.6, 0.6, d); gt = crops.indexOf(p.crop); row = rowsOf[pi]; gh = p.crop === 'plough' || p.crop === 'bare' ? 0 : p.crop === 'snow' ? 0.05 : 1; } else if (d < 4 && wild) mix2 += (1 - sm(1.6, 4, d)) * (w1 > -0.1 ? 1 : -1); }
      else if (p.t === 'wood') { const d = polyD(x, z, p.poly) + fbm(x / 14, z / 14, 2, 6) * 6, e = 1 - sm(-5, 3, d); worn = Math.max(worn, e * 0.35); gh = Math.min(gh, 1 - e * 0.6); }
      else if (p.t === 'trench') { const d = lineD(x, z, p.pts)[0]; const e = 1 - sm(2.5, 6, d + w1 * 1.5); mud = Math.max(mud, e); gh = Math.min(gh, 1 - e); }
      else if (p.t === 'breastwork' && BANK[p.style ?? '']) { const d = lineD(x, z, p.pts)[0]; if (d < 9) { const e = 1 - sm(3.5, 7.5, d + w1 * 1.5); worn = Math.max(worn, e * 0.9); gh = Math.min(gh, 1 - e * 0.9); } }
      else if (p.t === 'house') { const d = len(x - p.at[0], z - p.at[1]) - Math.max(p.w, p.l) * 0.6; const e = 1 - sm(0, city ? 11 : 6, d + w1 * (city ? 6 : 3)); worn = Math.max(worn, e * (city ? 1 : 0.8)); gh = Math.min(gh, 1 - e); }
      else if (p.t === 'rough') { const e = 1 - sm(-8, 5, polyD(x, z, p.poly) + fbm(x / 15, z / 15, 3, 27) * 16); if (e > 0) worn = Math.max(worn, e * (0.35 + w1 * 0.6)); } }
    for (const e of edits) if (e.t === 'cut') { const q = 1 - sm(e.w / 2, e.w / 2 + 2, lineD(x, z, e.pts)[0]); worn = Math.max(worn, q * 0.8); gh = Math.min(gh, 1 - q * 0.8); }
    splat[o] = clamp(worn, 0, 1) * 255; splat[o + 1] = clamp(alt, 0, 1) * 255; splat[o + 2] = clamp(mud, 0, 1) * 255; splat[o + 3] = clamp(wetK, 0, 1) * 255; const go = (i + j * sn) * 4; grass[go] = clamp(gh, 0, 1) * 255; grass[go + 1] = gt; grass[go + 2] = row; grass[go + 3] = 128 + clamp(mix2, -1, 1) * 127; }
  for (const c of holes) around(c, sn, 2.4, span, (o, d) => { o *= 4; splat[o] = Math.max(splat[o], (1 - sm(1.2, 2.3, d)) * 230); splat[o + 1] *= sm(1, 1.4, d); splat[o + 2] = Math.max(splat[o + 2], (1 - sm(0.8, 1.45, d)) * 245); grass[o] *= sm(1.1, 2.1, d); });
  return { size, span, n, h, kn, kind, far, farN, farSpan, splat, sn, grass, trees, walls, water, roads: paint.filter(p => p.t === 'road').map(p => ({ pts: (p as any).pts, w: (p as any).w ?? 4 })), houses, props, bridges: (paint.filter(p => p.t === 'bridge') as Extract<Paint, { t: 'bridge' }>[]).map(b => ({ from: b.from, to: b.to, w: b.w, style: b.style, rise: b.rise ?? (b.style === 'stone' ? 0.9 : 0.15), ya: Y(...b.from) + 0.06, yb: Y(...b.to) + 0.06 })) };
}
