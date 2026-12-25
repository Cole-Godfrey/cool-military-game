// signed distance helpers used to model clothes, armour and props. units are metres.
import { Vector3 } from 'three';

export type Sdf = (x: number, y: number, z: number) => number;
export type V3 = [number, number, number];

export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const smin = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export const smax = (a: number, b: number, k: number) => -smin(-a, -b, k);
export const v3 = (v: Vector3): V3 => [v.x, v.y, v.z];
export const lerp3 = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

// ---------- noise
const P = new Uint8Array(512);
{ let s = 1234567; const p = Array.from({ length: 256 }, (_, i) => i); for (let i = 255; i > 0; i--) { s = (Math.imul(s, 1103515245) + 12345) >>> 0; const j = s % (i + 1); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) P[i] = p[i & 255]; }
const G = [[1, 1, 0], [-1, 1, 0], [1, -1, 0], [-1, -1, 0], [1, 0, 1], [-1, 0, 1], [1, 0, -1], [-1, 0, -1], [0, 1, 1], [0, -1, 1], [0, 1, -1], [0, -1, -1], [1, 1, 0], [-1, 1, 0], [0, -1, 1], [0, -1, -1]];
const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
export function noise(x: number, y: number, z: number): number {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); x -= X; y -= Y; z -= Z;
  const u = fade(x), v = fade(y), w = fade(z), a = X & 255, b = Y & 255, c = Z & 255;
  const g = (i: number, j: number, k: number) => { const q = G[P[P[P[(a + i) & 255] + ((b + j) & 255)] + ((c + k) & 255)] & 15]; return q[0] * (x - i) + q[1] * (y - j) + q[2] * (z - k); };
  return mix(mix(mix(g(0, 0, 0), g(1, 0, 0), u), mix(g(0, 1, 0), g(1, 1, 0), u), v), mix(mix(g(0, 0, 1), g(1, 0, 1), u), mix(g(0, 1, 1), g(1, 1, 1), u), v), w);
}
export function fbm(x: number, y: number, z: number, oct = 4): number { let a = 0.5, s = 0; for (let i = 0; i < oct; i++) { s += a * noise(x, y, z); x = x * 2.03 + 17.1; y = y * 2.03 + 3.7; z = z * 2.03 + 9.2; a *= 0.5; } return s; }
export const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// ---------- primitives
export const sphere = (c: V3, r: number): Sdf => (x, y, z) => Math.hypot(x - c[0], y - c[1], z - c[2]) - r;
export const ellipsoid = (c: V3, r: V3): Sdf => (x, y, z) => {
  x -= c[0]; y -= c[1]; z -= c[2];
  const k0 = Math.hypot(x / r[0], y / r[1], z / r[2]), k1 = Math.hypot(x / (r[0] * r[0]), y / (r[1] * r[1]), z / (r[2] * r[2]));
  return k1 === 0 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1;
};
export const box = (c: V3, h: V3, r = 0): Sdf => (x, y, z) => {
  const a = Math.abs(x - c[0]) - h[0] + r, b = Math.abs(y - c[1]) - h[1] + r, d = Math.abs(z - c[2]) - h[2] + r;
  return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(d, 0)) + Math.min(Math.max(a, b, d), 0) - r;
};
// cone with round ends between two points
export const limb = (a: V3, b: V3, ra: number, rb: number): Sdf => {
  const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2];
  return (x, y, z) => { x -= a[0]; y -= a[1]; z -= a[2]; const t = clamp((x * d[0] + y * d[1] + z * d[2]) / l2); return Math.hypot(x - d[0] * t, y - d[1] * t, z - d[2] * t) - mix(ra, rb, t); };
};
// flat-ended cylinder along an axis
export const tube = (a: V3, b: V3, r: number, round = 0): Sdf => {
  const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d); d[0] /= l; d[1] /= l; d[2] /= l;
  return (x, y, z) => { x -= a[0]; y -= a[1]; z -= a[2]; const t = x * d[0] + y * d[1] + z * d[2]; const q = Math.hypot(x - d[0] * t, y - d[1] * t, z - d[2] * t) - r + round; const e = Math.abs(t - l / 2) - l / 2 + round; return Math.hypot(Math.max(q, 0), Math.max(e, 0)) + Math.min(Math.max(q, e), 0) - round; };
};
export const torus = (c: V3, axis: 'x' | 'y' | 'z', R: number, r: number): Sdf => (x, y, z) => {
  x -= c[0]; y -= c[1]; z -= c[2]; const [h, u, v] = axis === 'y' ? [y, x, z] : axis === 'x' ? [x, y, z] : [z, x, y]; return Math.hypot(Math.hypot(u, v) - R, h) - r;
};
export const union = (...f: Sdf[]): Sdf => (x, y, z) => { let d = 1e9; for (const g of f) { const e = g(x, y, z); if (e < d) d = e; } return d; };
export const inter = (...f: Sdf[]): Sdf => (x, y, z) => { let d = -1e9; for (const g of f) { const e = g(x, y, z); if (e > d) d = e; } return d; };
export const sunion = (k: number, ...f: Sdf[]): Sdf => (x, y, z) => { let d = f[0](x, y, z); for (let i = 1; i < f.length; i++) d = smin(d, f[i](x, y, z), k); return d; };
export const cut = (a: Sdf, b: Sdf, k = 0): Sdf => (x, y, z) => (k ? smax(a(x, y, z), -b(x, y, z), k) : Math.max(a(x, y, z), -b(x, y, z)));
export const grow = (f: Sdf, r: number): Sdf => (x, y, z) => f(x, y, z) - r;
export const shell = (f: Sdf, t: number): Sdf => (x, y, z) => Math.abs(f(x, y, z)) - t;
export const mirrorX = (f: Sdf): Sdf => (x, y, z) => f(Math.abs(x), y, z);
export const above = (h: number): Sdf => (_x, y) => h - y;
export const below = (h: number): Sdf => (_x, y) => y - h;
export const plane = (p: V3, n: V3): Sdf => { const l = Math.hypot(...n); return (x, y, z) => ((x - p[0]) * n[0] + (y - p[1]) * n[1] + (z - p[2]) * n[2]) / l; };
// rotate about an origin (degrees, xyz order), then evaluate
export const rot = (f: Sdf, o: V3, deg: V3): Sdf => {
  const [a, b, c] = deg.map(d => (-d * Math.PI) / 180), ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c);
  return (x, y, z) => { x -= o[0]; y -= o[1]; z -= o[2]; let t = x * cc - y * sc; y = x * sc + y * cc; x = t; t = x * cb + z * sb; z = -x * sb + z * cb; x = t; t = y * ca - z * sa; z = y * sa + z * ca; return f(x + o[0], t + o[1], z + o[2]); };
};

export function gradient(f: Sdf, x: number, y: number, z: number, e = 0.0015): V3 {
  const a = f(x + e, y - e, z - e), b = f(x - e, y - e, z + e), c = f(x - e, y + e, z - e), d = f(x + e, y + e, z + e);
  const gx = a - b - c + d, gy = -a - b + c + d, gz = -a + b - c + d, l = Math.hypot(gx, gy, gz) || 1;
  return [gx / l, gy / l, gz / l];
}
