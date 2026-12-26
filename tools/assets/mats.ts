// surface materials. each one fills in colour (srgb 0..1), roughness, metalness and tint for a point.
import { clamp, fbm, hash, mix, noise, smooth, type V3 } from './sdf.ts';

export interface Surf {
  x: number; y: number; z: number; nx: number; ny: number; nz: number;
  r: number; g: number; b: number;
  rough: number; metal: number; tint: number;
  skin: (out: number[]) => void;   // colour of the nearest skin, for body parts
  lx: number; ly: number; lz: number; // local position for props
}
export type Mat = (s: Surf) => void;
export type Bump = (x: number, y: number, z: number) => number;

export const hex = (h: string): V3 => { const n = parseInt(h.replace('#', ''), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
// takes the edge off bright dyes and paint
export const muted = (c: V3, a = 0.2, k = 0.94): V3 => { const l = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11; return [mix(c[0], l, a) * k, mix(c[1], l, a) * k, mix(c[2], l, a) * k]; };
const put = (s: Surf, c: V3, k = 1) => { s.r = clamp(c[0] * k); s.g = clamp(c[1] * k); s.b = clamp(c[2] * k); };
export const paint = (s: Surf, c: V3, a: number) => { s.r = mix(s.r, c[0], a); s.g = mix(s.g, c[1], a); s.b = mix(s.b, c[2], a); };

export function cloth(color: string, o: { tint?: number; rough?: number; worn?: number; weave?: number } = {}): Mat {
  const c = muted(hex(color)), { tint = 0, rough = 0.92, worn = 0.16, weave = 0.05 } = o;
  return s => {
    const big = fbm(s.x * 5 + 3, s.y * 5, s.z * 5, 3), fine = noise(s.x * 160, s.y * 420, s.z * 160) * 0.5 + noise(s.x * 420, s.y * 160, s.z * 420) * 0.5;
    put(s, c, 1 + big * worn * 1.6 + fine * weave * 2); s.rough = rough; s.metal = 0; s.tint = tint;
  };
}
export function leather(color: string, o: { rough?: number } = {}): Mat {
  const c = muted(hex(color), 0.22, 0.95), soft = (o.rough ?? 0.62) > 0.75 ? 0.45 : 1; // buckskin is more even than polished hide
  return s => { const n = fbm(s.x * 22, s.y * 22, s.z * 22, 4), f = noise(s.x * 240, s.y * 240, s.z * 240); put(s, c, 1 + n * 0.5 * soft + f * 0.14); s.rough = (o.rough ?? 0.62) + n * 0.25 * soft; s.metal = 0; s.tint = 0; };
}
// curly wool of a sheepskin
export const wool = (color: string): Mat => { const c = hex(color); return s => { const a = curl(s.x, s.y, s.z), b = fbm(s.x * 9, s.y * 9, s.z * 9, 3); put(s, c, 0.8 + a * 0.26 + b * 0.22); s.rough = 0.92; s.metal = 0; s.tint = 0; }; };
export const curl = (x: number, y: number, z: number) => { const u = x * 34 + noise(x * 50, y * 50, z * 50) * 1.3, v = y * 34 + noise(x * 50 + 9, y * 50, z * 50) * 1.3, w = z * 34 + noise(x * 50, y * 50 + 9, z * 50) * 1.3; return smooth(-0.35, 0.5, noise(u, v, w)); };
// painted steel: matt, a little gritty, chipped here and there
export const enamel = (color: string, o: { rough?: number; wear?: number } = {}): Mat => {
  const c = hex(color), { rough = 0.68, wear = 0.15 } = o;
  return s => { const n = fbm(s.x * 14 + 7, s.y * 14, s.z * 14, 4), g = noise(s.x * 520, s.y * 520, s.z * 520), q = smooth(0.46, 0.54, fbm(s.x * 52, s.y * 52, s.z * 52, 3) + wear * 0.3); put(s, c, 1 + n * wear * 1.4 + g * 0.16); s.rough = clamp(rough + n * 0.12 + g * 0.08, 0.3, 0.95); s.metal = 0; s.tint = 0; paint(s, [0.2, 0.17, 0.14], q * 0.6); };
};
export function metal(color: string, o: { rough?: number; wear?: number; rust?: number } = {}): Mat {
  const c = hex(color), { rough = 0.36, wear = 0.18, rust = 0 } = o;
  return s => {
    const n = fbm(s.x * 14 + 7, s.y * 14, s.z * 14, 4), sc = noise(s.x * 90, s.y * 700, s.z * 90) * 0.5 + noise(s.x * 700, s.y * 60, s.z * 300) * 0.5;
    put(s, c, 1 + n * wear + sc * 0.07); s.rough = clamp(rough + n * wear * 0.7 + sc * 0.08, 0.14, 0.95); s.metal = 1; s.tint = 0;
    if (rust) { const q = smooth(0.12, 0.35, fbm(s.x * 26, s.y * 26, s.z * 26, 4) + rust * 0.3); paint(s, [0.31, 0.17, 0.09], q * 0.75); s.metal = 1 - q * 0.8; s.rough = mix(s.rough, 0.9, q); }
  };
}
export const IRON = '#8d9196', STEEL = '#b4b9bf', BRONZE = '#a88049', BRASS = '#c39a52', GOLD = '#e0b154', DARKIRON = '#4a4d52';
export const iron = (o = {}) => metal(IRON, { rough: 0.42, ...o });
export const steel = (o = {}) => metal(STEEL, { rough: 0.3, ...o });
export const bronze = (o = {}) => metal(BRONZE, { rough: 0.34, ...o });
export const brass = (o = {}) => metal(BRASS, { rough: 0.3, wear: 0.18, ...o });

export function wood(color: string, axis: 'x' | 'y' | 'z' = 'y'): Mat {
  const c = hex(color);
  return s => { const a = axis === 'y' ? s.ly : axis === 'x' ? s.lx : s.lz, u = axis === 'x' ? s.ly : s.lx, v = axis === 'z' ? s.ly : s.lz; const g = noise(u * 130, a * 5, v * 130) * 0.6 + noise(u * 320, a * 9, v * 320) * 0.4, k = fbm(a * 2, u * 9, v * 9, 3); put(s, c, 1 + g * 0.34 + k * 0.3); s.rough = 0.72 + g * 0.1; s.metal = 0; s.tint = 0; };
}
export function skin(): Mat { const o = [0, 0, 0]; return s => { s.skin(o); const n = fbm(s.x * 9, s.y * 9, s.z * 9, 3); s.r = clamp(o[0] * (1 + n * 0.1)); s.g = clamp(o[1] * (1 + n * 0.12)); s.b = clamp(o[2] * (1 + n * 0.12)); s.rough = 0.56; s.metal = 0; s.tint = 0; }; }
export function hair(color: string): Mat {
  const c = hex(color);
  return s => { const n = noise(s.x * 260, s.y * 34, s.z * 260), b = fbm(s.x * 30, s.y * 12, s.z * 30, 3); put(s, c, 0.92 + n * 0.55 + b * 0.5); s.rough = 0.68; s.metal = 0; s.tint = 0; };
}
export const flat = (color: string, rough = 0.6, met = 0): Mat => { const c = hex(color); return s => { put(s, c); s.rough = rough; s.metal = met; s.tint = 0; }; };

// layer one material over another where the mask is 1
export const over = (base: Mat, top: Mat, mask: (s: Surf) => number): Mat => s => {
  const m = mask(s); if (m <= 0.002) return base(s); if (m >= 0.998) return top(s);
  base(s); const r = s.r, g = s.g, b = s.b, q = s.rough, e = s.metal, t = s.tint; top(s);
  s.r = mix(r, s.r, m); s.g = mix(g, s.g, m); s.b = mix(b, s.b, m); s.rough = mix(q, s.rough, m); s.metal = mix(e, s.metal, m); s.tint = mix(t, s.tint, m);
};
export const layers = (base: Mat, ...l: [Mat, (s: Surf) => number][]): Mat => l.reduce((a, [m, k]) => over(a, m, k), base);
export const step = (e: number, v: number, soft = 0.0015) => smooth(e - soft, e + soft, v);
export const band = (v: number, a: number, b: number, soft = 0.0015) => step(a, v, soft) * (1 - step(b, v, soft));

// ---------- relief patterns, heights in metres
const wrap = (x: number, z: number, cz = 0.035) => Math.atan2(x, z - cz);
// fine patterns fade to their average once a texel is too coarse to hold them
export const detail = { ppm: 2000 };
const keep = (size: number) => smooth(1.8, 4.2, size * detail.ppm);
// interlocked rings in rows around the body
export const mailBump = (scale = 1): Bump => (x, y, z) => {
  const p = 0.0088 * scale, row = Math.floor(y / p), r = Math.hypot(x, z) + 1e-6, u = (wrap(x, z) * Math.max(r, 0.06)) / p + (row & 1 ? 0.5 : 0), a = u - Math.floor(u) - 0.5, b = y / p - row - 0.5;
  const d = Math.hypot(a, b * 0.9); return 0.0009 * (1 - smooth(0.05, 0.2, Math.abs(d - 0.33))) * keep(p);
};
export const mailMat = (color = '#80858b'): Mat => {
  const c = hex(color), b = mailBump();
  return s => { const q = keep(0.0088), h = b(s.x, s.y, s.z) / 0.0009 + 0.4 * (1 - q), n = fbm(s.x * 10, s.y * 10, s.z * 10, 3), f = (1 - q) * noise(s.x * 130, s.y * 130, s.z * 130); put(s, c, 0.3 + h * 0.55 + n * 0.2 + (1 - q) * 0.2 + f * 0.45); s.rough = 0.62 - h * 0.08 + (1 - q) * 0.08; s.metal = 0.8 - 0.3 * (1 - q); s.tint = 0; };
};
// overlapping scales or lamellae
export const scaleCell = (x: number, y: number, z: number, w: number, h: number) => {
  const r = Math.max(Math.hypot(x, z - 0.035), 0.07), row = Math.floor(y / h), n = Math.max(6, Math.round((Math.PI * 2 * 0.17) / w)), u = (wrap(x, z) / (Math.PI * 2)) * n * (r > 0 ? 1 : 1) + (row & 1 ? 0.5 : 0);
  return { a: u - Math.floor(u) - 0.5, b: y / h - row, id: hash(Math.floor(u) * 13.7 + row * 7.31) };
};
export const scaleBump = (w = 0.022, h = 0.024): Bump => (x, y, z) => { const { a, b } = scaleCell(x, y, z, w, h); const e = 1 - smooth(0.36, 0.5, Math.abs(a)); return 0.0032 * keep(w) * (1 - b * 0.75) * e * smooth(0, 0.14, b + 0.28 - Math.abs(a) * Math.abs(a) * 1.4); };
export const scaleMat = (color: string, w = 0.022, h = 0.024, o: { metal?: number; rough?: number; lace?: string } = {}): Mat => {
  const c = hex(color), l = o.lace ? hex(o.lace) : null;
  return s => { const { a, b, id } = scaleCell(s.x, s.y, s.z, w, h); const e = smooth(0.34, 0.5, Math.abs(a)), n = fbm(s.x * 20, s.y * 20, s.z * 20, 3); put(s, c, (0.86 + id * 0.3 + n * 0.25) * (1 - e * 0.55 * keep(w) - 0.1 * (1 - keep(w))) * (1 - smooth(0.8, 1, b) * 0.5 * keep(w))); s.rough = (o.rough ?? 0.42) + n * 0.15; s.metal = o.metal ?? 1; s.tint = 0; if (l) { const k = band(b, 0.52, 0.86, 0.05) * band(Math.abs(a), 0.1, 0.3, 0.05); paint(s, l, k); s.metal *= 1 - k; s.rough = mix(s.rough, 0.9, k); } };
};
export const foldBump = (amp = 0.004, fx = 13, fy = 5): Bump => (x, y, z) => { const w = noise(x * 6, y * 6, z * 6) * 0.9; const n = noise(x * fx + w, y * fy + w, z * fx + 5.2); return amp * (1 - Math.abs(n) * 2.4) + amp * 0.5 * noise(x * 30, y * 11, z * 30); };
export const creases = (amp = 0.003): Bump => (x, y, z) => { const n = noise(x * 9 + y * 7, y * 21, z * 9 + 3); return amp * (0.5 - Math.abs(n) * 2.2); };
