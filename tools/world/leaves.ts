// leafy sprigs put together from photographed leaves (ambientcg leaf sets, cc0)
import sharp from 'sharp';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { grab } from './fetch.ts';

export interface Leaf { w: number; h: number; px: Float32Array } // rgba 0 to 1, colour relative to the mean of its set, stem at the bottom
type Rand = { n(): number; r(a: number, b: number): number };
const TURN: Record<number, number> = { 6: 270, 7: 270, 8: 270, 23: 270, 28: 270, 12: 90, 19: 90, 30: 90 }; // sets photographed lying on their side
const cache = new Map<string, Promise<{ leaves: Leaf[]; mean: number[] }>>();

// every leaf of a set cut out, turned upright and scaled to a height in pixels
export function leaves(set: number, high: number): Promise<{ leaves: Leaf[]; mean: number[] }> {
  const key = set + ':' + high; if (!cache.has(key)) cache.set(key, cut(set, high)); return cache.get(key)!;
}
async function cut(set: number, high: number) {
  const id = 'LeafSet' + String(set).padStart(3, '0'), dir = `raw/leaf/${id}`; await grab(`https://ambientcg.com/get?file=${id}_1K-PNG.zip`, `${dir}/a.zip`); if (!fs.existsSync(`${dir}/x`)) { fs.mkdirSync(`${dir}/x`); execFileSync('unzip', ['-q', '-o', `${dir}/a.zip`, '-d', `${dir}/x`]); }
  const turn = TURN[set] ?? 0, S = 1024, rgb = await sharp(`${dir}/x/${id}_1K-PNG_Color.png`).resize(S, S, { fit: 'fill' }).rotate(turn).removeAlpha().raw().toBuffer(), al = await sharp(`${dir}/x/${id}_1K-PNG_Opacity.png`).resize(S, S, { fit: 'fill' }).rotate(turn).removeAlpha().extractChannel(0).raw().toBuffer();
  const mean = [0, 0, 0]; let c = 0; for (let i = 0; i < S * S; i++) if (al[i] > 200) { for (let q = 0; q < 3; q++) mean[q] += rgb[i * 3 + q]; c++; } for (let q = 0; q < 3; q++) mean[q] /= c;
  const seen = new Uint8Array(S * S), out: Leaf[] = []; for (let s = 0; s < S * S; s++) {
    if (seen[s] || al[s] < 128) continue; const st = [s]; seen[s] = 1; let x0 = S, x1 = 0, y0 = S, y1 = 0, n = 0; while (st.length) { const p = st.pop()!, x = p % S, y = (p / S) | 0; n++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); for (const q of [p - 1, p + 1, p - S, p + S]) if (q >= 0 && q < S * S && !seen[q] && al[q] >= 128) { seen[q] = 1; st.push(q); } } if (n < 1500) continue;
    const w = x1 - x0 + 1, h = y1 - y0 + 1, buf = Buffer.alloc(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y + y0) * S + x + x0; for (let q = 0; q < 3; q++) buf[(y * w + x) * 4 + q] = rgb[i * 3 + q]; buf[(y * w + x) * 4 + 3] = al[i]; }
    const W = Math.max(3, Math.round((w * high) / h)), r = await sharp(buf, { raw: { width: w, height: h, channels: 4 } }).resize(W, high, { fit: 'fill' }).raw().toBuffer(), px = new Float32Array(W * high * 4); for (let i = 0; i < W * high; i++) { for (let q = 0; q < 3; q++) px[i * 4 + q] = r[i * 4 + q] / mean[q]; px[i * 4 + 3] = r[i * 4 + 3] / 255; } out.push({ w: W, h: high, px });
  } return { leaves: out, mean };
}

export interface Sprig { sets: number[]; size: number; col: string[]; own?: number /* how much of the photo's own colour stays */; thin?: number /* narrower than photographed */; spread?: [number, number]; gap?: number; twigs?: number[]; wood?: string; shade?: number }
class Canvas {
  px: Float32Array; constructor(public s: number) { this.px = new Float32Array(s * s * 4); }
  // f gives colour and cover for a place in leaf space: u across (-1 to 1), v from the stem to the tip
  stamp(x: number, y: number, a: number, L: number, W: number, f: (u: number, v: number) => [number, number, number, number]) {
    const s = Math.sin(a), c = Math.cos(a), R = L + W; for (let Y = Math.max(0, Math.floor(y - R)); Y < Math.min(this.s, y + R); Y++) for (let X = Math.max(0, Math.floor(x - R)); X < Math.min(this.s, x + R); X++) { const dx = X + 0.5 - x, dy = Y + 0.5 - y, v = (dx * s - dy * c) / L, u = (dx * c + dy * s) / (W / 2); if (v < 0 || v > 1 || u < -1 || u > 1) continue; const q = f(u, v); if (q[3] <= 0.003) continue; const o = (Y * this.s + X) * 4, k = q[3]; for (let i = 0; i < 3; i++) this.px[o + i] = q[i] * k + this.px[o + i] * (1 - k); this.px[o + 3] = k + this.px[o + 3] * (1 - k); }
  }
  // a thin tapering stroke. fold makes one side of it lighter than the other
  line(x0: number, y0: number, x1: number, y1: number, w0: number, w1: number, c: number[], fold = 0) {
    const dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy || 1, m = Math.max(w0, w1) / 2 + 1; for (let Y = Math.max(0, Math.floor(Math.min(y0, y1) - m)); Y <= Math.min(this.s - 1, Math.max(y0, y1) + m); Y++) for (let X = Math.max(0, Math.floor(Math.min(x0, x1) - m)); X <= Math.min(this.s - 1, Math.max(x0, x1) + m); X++) { const px = X + 0.5 - x0, py = Y + 0.5 - y0, t = Math.max(0, Math.min(1, (px * dx + py * dy) / L2)), ex = px - dx * t, ey = py - dy * t, d = Math.hypot(ex, ey), k = Math.max(0, Math.min(1, (w0 + (w1 - w0) * t) / 2 + 0.5 - d)); if (k <= 0.003) continue; const o = (Y * this.s + X) * 4, f = 1 + (ex * dy - ey * dx > 0 ? fold : -fold); for (let i = 0; i < 3; i++) this.px[o + i] = c[i] * f * k + this.px[o + i] * (1 - k); this.px[o + 3] = k + this.px[o + 3] * (1 - k); }
  }
  // darkens what is already there, for the shadow a leaf throws on the ones behind it
  shade(x: number, y: number, a: number, L: number, W: number, k: number) { const s = Math.sin(a), c = Math.cos(a), R = L + W; for (let Y = Math.max(0, Math.floor(y - R)); Y < Math.min(this.s, y + R); Y++) for (let X = Math.max(0, Math.floor(x - R)); X < Math.min(this.s, x + R); X++) { const o = (Y * this.s + X) * 4; if (this.px[o + 3] < 0.02) continue; const dx = X + 0.5 - x, dy = Y + 0.5 - y, v = ((dx * s - dy * c) / L - 0.5) * 2.1, u = (dx * c + dy * s) / (W / 2), d = u * u + v * v; if (d > 1.3) continue; const f = 1 - k * Math.max(0, Math.min(1, (1.3 - d) / 0.7)); this.px[o] *= f; this.px[o + 1] *= f; this.px[o + 2] *= f; } }
}
const hex = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
// one sprig in a square of `side` pixels, stem at the bottom middle. metres: how big that square is in the world
export async function sprig(k: Sprig, metres: number, side: number, R: Rand): Promise<Buffer> {
  const S = side * 2, cv = new Canvas(S), sz = (k.size / metres) * S, sets = await Promise.all(k.sets.map(s => leaves(s, Math.max(8, Math.round(sz * 1.1))))), wood = hex(k.wood ?? '#5a4a38'), jobs: { z: number; f: () => void }[] = [];
  const leaf = (x: number, y: number, a: number, L: number) => { const set = sets[Math.floor(R.n() * sets.length)], l = set.leaves[Math.floor(R.n() * set.leaves.length)], flip = R.n() < 0.5 ? -1 : 1, W = (L * l.w / l.h) * (k.thin ?? 1) * R.r(0.62, 1), z = R.n(), lit = (0.46 + 0.62 * z) * R.r(0.86, 1.14) * (k.shade ?? 1), fold = R.r(-0.13, 0.13), t = hex(k.col[Math.floor(R.n() * k.col.length)]), own = k.own ?? 0, tint = [0, 1, 2].map(q => (t[q] * (1 - own) + set.mean[q] * own) * lit);
    jobs.push({ z, f: () => { cv.shade(x + L * 0.05, y + L * 0.12, a, L, W * 1.1, 0.3); cv.stamp(x, y, a, L, W, (u, v) => { const X = Math.max(0, Math.min(l.w - 1.001, (u * flip * 0.5 + 0.5) * (l.w - 1))), Y = (1 - v) * (l.h - 1), x0 = X | 0, y0 = Math.min(l.h - 2, Y | 0), fx = X - x0, fy = Y - y0, x1 = Math.min(l.w - 1, x0 + 1), g = (q: number) => (l.px[(y0 * l.w + x0) * 4 + q] * (1 - fx) + l.px[(y0 * l.w + x1) * 4 + q] * fx) * (1 - fy) + (l.px[((y0 + 1) * l.w + x0) * 4 + q] * (1 - fx) + l.px[((y0 + 1) * l.w + x1) * 4 + q] * fx) * fy, f = 1 + (u < 0 ? fold : -fold) + (v - 0.5) * 0.12; return [tint[0] * g(0) * f, tint[1] * g(1) * f, tint[2] * g(2) * f, g(3)]; }); } }); };
  const [lo, hi] = k.spread ?? [22, 82], gap = (k.gap ?? 0.24) * sz, D = Math.PI / 180, twigs = k.twigs ?? [8, 4, 2];
  const twig = (x: number, y: number, a: number, L: number, lv: number) => { // a stem with leaves on both sides and smaller stems branching off
    const s = Math.sin(a), c = Math.cos(a), X = x + s * L, Y = y - c * L, w = Math.max(1.6, (6.5 - lv * 1.7) * (side / 512)); jobs.push({ z: 0.36 + lv * 0.05, f: () => cv.stamp(x, y, a, L, w, (u, v) => { const f = (0.75 - u * 0.3) * (1 - v * 0.1); return [wood[0] * f, wood[1] * f, wood[2] * f, Math.abs(u) < 1 - v * 0.5 ? 1 : 0]; }) });
    const n = Math.max(2, Math.floor(L / gap)); for (let i = 0; i <= n; i++) { const t = (i + R.n()) / (n + 1); if (!lv && t < 0.08) continue; for (const q of [-1, 1]) leaf(x + (X - x) * t + R.r(-3, 3), y + (Y - y) * t + R.r(-3, 3), a + q * R.r(lo, hi) * (1 - t * 0.35) * D, sz * R.r(0.62, 1.08)); } leaf(X, Y, a + R.r(-12, 12) * D, sz * R.r(0.75, 1));
    if (lv < twigs.length) for (let i = 1, m = twigs[lv]; i <= m; i++) { const t = i / (m + 0.6), q = i & 1 ? 1 : -1; twig(x + (X - x) * t, y + (Y - y) * t, a + q * R.r(30, 62) * D, L * R.r(0.46, 0.68) * (1 - t * 0.35), lv + 1); } };
  twig(S / 2, S * 0.99, R.r(-7, 7) * D, S * 0.66, 0); jobs.sort((a, b) => a.z - b.z); for (const j of jobs) j.f();
  return half(cv, side);
}
// brings the double-sized drawing down to its final size
function half(cv: Canvas, side: number): Buffer {
  const S = side * 2, out = Buffer.alloc(side * side * 4); for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) { let r = 0, g = 0, b = 0, a = 0; for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const o = ((y * 2 + j) * S + x * 2 + i) * 4; r += cv.px[o]; g += cv.px[o + 1]; b += cv.px[o + 2]; a += cv.px[o + 3]; } const o = (y * side + x) * 4, k2 = a > 0.01 ? 1 / a : 0; out[o] = Math.min(255, r * k2); out[o + 1] = Math.min(255, g * k2); out[o + 2] = Math.min(255, b * k2); out[o + 3] = Math.round((a / 4) * 255); } return out;
}

// conifers: long needles in tufts at the ends (pine), or short ones all along the twigs (spruce), with snow lying on them if asked
export function needles(kind: 'pine' | 'spruce', col: string[], metres: number, side: number, R: Rand, snow = false): Buffer {
  const S = side * 2, cv = new Canvas(S), px = S / metres, D = Math.PI / 180, cols = col.map(hex), wood = hex('#5c4836'), jobs: { z: number; f: () => void }[] = [], pick = (k: number) => { const c = cols[Math.floor(R.n() * cols.length)]; return c.map(v => v * k); }, bow = () => R.r(-1, 1);
  const tuft = (x: number, y: number, a: number, z: number) => { const L = 0.085 * px * R.r(0.75, 1.1), lit = (0.5 + 0.62 * z) * R.r(0.9, 1.1), n = 46, set = Array.from({ length: n }, () => ({ a: a + (R.n() + R.n() + R.n() - 1.5) * 78 * D, l: L * R.r(0.7, 1.05), c: pick(lit * R.r(0.72, 1.3)), b: bow() * 0.16, back: R.n() * L * 0.35 })); jobs.push({ z, f: () => { cv.shade(x + Math.sin(a) * L * 0.1 + 4, y - Math.cos(a) * L * 0.1 + 8, a, L * 1.1, L * 1.5, 0.34); for (const q of set) { const sx = x - Math.sin(a) * q.back, sy = y + Math.cos(a) * q.back, mx = sx + Math.sin(q.a) * q.l * 0.5, my = sy - Math.cos(q.a) * q.l * 0.5, e = q.a + q.b; cv.line(sx, sy, mx, my, 2.3, 2.1, q.c); cv.line(mx, my, mx + Math.sin(e) * q.l * 0.5, my - Math.cos(e) * q.l * 0.5, 2.1, 0.9, q.c); } } }); };
  const brush = (x: number, y: number, a: number, L: number, z: number) => { const X = x + Math.sin(a) * L, Y = y - Math.cos(a) * L, lit = (0.52 + 0.6 * z) * R.r(0.9, 1.1), n = Math.ceil(L / 1.5), set = Array.from({ length: n * 2 }, (_, i) => { const t = (i >> 1) / n, q = i & 1 ? 1 : -1; return { t, a: a + q * R.r(26, 62) * (1 - t * 0.35) * D, l: 0.021 * px * R.r(0.75, 1.15) * (1 - t * 0.3), c: pick(lit * R.r(0.75, 1.2) * (0.86 + 0.34 * t)) }; }); const lumps = snow ? Array.from({ length: Math.ceil(L / 7) }, () => ({ t: R.n(), o: R.r(-3.5, 3.5), w: R.r(5, 12), k: R.r(0.84, 1) })) : [];
    jobs.push({ z, f: () => { cv.shade(x + 4, y + 9, a, L, 0.05 * px, 0.34); cv.line(x, y, X, Y, 3.4, 1.6, wood.map(v => v * 0.8)); for (const q of set) { const sx = x + (X - x) * q.t, sy = y + (Y - y) * q.t; cv.line(sx, sy, sx + Math.sin(q.a) * q.l, sy - Math.cos(q.a) * q.l, 2.4, 1.1, q.c); } for (const q of lumps) { const sx = x + (X - x) * q.t + q.o, sy = y + (Y - y) * q.t - 2, e = a + bow() * 0.5; cv.line(sx, sy, sx + Math.sin(e) * q.w, sy - Math.cos(e) * q.w, q.w, q.w * 0.6, [232 * q.k, 238 * q.k, 246 * q.k], 0.05); } } }); };
  const stem = (x: number, y: number, a: number, L: number, lv: number) => { const X = x + Math.sin(a) * L, Y = y - Math.cos(a) * L; jobs.push({ z: 0.3 + lv * 0.05, f: () => cv.line(x, y, X, Y, 9 - lv * 2.6, 5 - lv * 1.5, wood, 0.2) });
    if (kind === 'pine') { tuft(X, Y, a, R.r(0.45, 1)); if (lv) for (const t of [0.62, 0.34]) for (const q of [-1, 1]) tuft(x + (X - x) * t, y + (Y - y) * t, a + q * R.r(28, 60) * D, R.n()); const m = lv === 0 ? 11 : lv === 1 ? 4 : 0; for (let i = 1; i <= m; i++) { const t = (i + 0.2) / (m + 1), q = i & 1 ? 1 : -1; stem(x + (X - x) * t, y + (Y - y) * t, a + q * R.r(32, 62) * D, L * R.r(0.42, 0.62) * (1 - t * 0.35), lv + 1); } return; }
    brush(x, y, a, L, R.r(0.35, 0.8)); const m = lv === 0 ? 11 : lv === 1 ? 7 : 0; for (let i = 1; i <= m; i++) { const t = i / (m + 0.7); for (const q of [-1, 1]) stem(x + (X - x) * t, y + (Y - y) * t, a + q * R.r(40, 58) * D, L * (lv ? 0.34 : 0.56) * R.r(0.8, 1.1) * (1 - t * 0.62), lv + 1); } };
  stem(S / 2, S * 0.99, R.r(-5, 5) * D, S * (kind === 'pine' ? 0.72 : 0.84), 0); jobs.sort((a, b) => a.z - b.z); for (const j of jobs) j.f(); return half(cv, side);
}
// a whole spruce bough from above, 2.8 m long with its stem at the bottom. the picture is 1.4 m wide, so it is twice as fine across as along
export const BOUGH = 2.8, reach = (v: number) => 0.6 * Math.min(1, 0.42 + v * 1.9) * (1 - v ** 2.1) ** 0.85 + 0.05; // reach: half its width in metres, v from the stem to the tip
export function bough(col: string[], side: number, R: Rand, snow: boolean): Buffer {
  const S = side * 2, cv = new Canvas(S), px = S / BOUGH, D = Math.PI / 180, cols = col.map(hex), wood = hex('#4e3d2e'), jobs: { z: number; f: () => void }[] = [];
  const brush = (x: number, y: number, a: number, L: number, z: number, thick: number) => { // a twig with needles all round it
    const X = x + Math.sin(a) * L, Y = y - Math.cos(a) * L, lit = (0.5 + 0.6 * z) * R.r(0.88, 1.12), n = Math.ceil(L / 1.15), set = Array.from({ length: n * 2 }, (_, i) => { const t = (i >> 1) / n, q = i & 1 ? 1 : -1, c = cols[Math.floor(R.n() * cols.length)], k = lit * R.r(0.72, 1.22) * (0.8 + 0.42 * t); return { t, a: a + q * R.r(24, 68) * (1 - t * 0.45) * D, l: 0.019 * px * R.r(0.75, 1.2) * (1 - t * 0.25), c: c.map(v => v * k) }; });
    jobs.push({ z, f: () => { cv.shade(x + 2, y + 6, a, L, 0.055 * px, 0.36); cv.line(x, y, X, Y, thick, 1.6, wood.map(v => v * (0.7 + 0.4 * z))); for (const q of set) { const sx = x + (X - x) * q.t, sy = y + (Y - y) * q.t; cv.line(sx, sy, sx + Math.sin(q.a) * q.l, sy - Math.cos(q.a) * q.l, 2.2, 1.1, q.c); } } });
  };
  const pillow = (x: number, y: number, a: number, L: number, W: number, z: number) => { const k = R.r(0.93, 1), p = R.r(0, 9), w = R.r(3, 5), n = R.r(0.1, 0.26); jobs.push({ z, f: () => { cv.shade(x + 1, y + 5, a, L, W * 1.25, 0.3); cv.stamp(x, y, a, L, W, (u, v) => { const t = v * 2 - 1, d = u * u + t * t, th = Math.atan2(u, t), e = 1 - n * (0.5 + 0.5 * Math.sin(th * w + p)) - n * 0.6 * (0.5 + 0.5 * Math.sin(th * w * 2.7 + p * 3)), q = Math.max(0, Math.min(1, (e - d) * 4)), h = Math.sqrt(Math.max(0, 1 - d / e)), g = Math.min(1, 0.35 + h * 0.9) * k; return [(176 + 66 * g) * k, (190 + 56 * g) * k, (212 + 38 * g) * k, q]; }); } }); };
  const at = (v: number): [number, number, number] => [S / 2 + Math.sin(v * 3.1 + 0.4) * 0.022 * px * (1 - v * 0.4), S * 0.992 - v * 2.72 * px, 0.12 * Math.cos(v * 3.1 + 0.4) * 0.3];
  for (let i = 0; i < 24; i++) { const [x, y] = at(i / 24), [X, Y] = at((i + 1) / 24); jobs.push({ z: 0.42, f: () => cv.line(x, y, X, Y, 0.034 * px * (1 - i / 26), 0.034 * px * (1 - (i + 1) / 26), wood, 0.2) }); brush(x, y, Math.atan2(X - x, y - Y), Math.hypot(X - x, Y - y) * 1.15, R.r(0.45, 0.85), 2); if (snow && R.n() < 0.92) pillow((x + X) / 2 + R.r(-7, 7), y + 10, R.r(-0.4, 0.4), 0.2 * px * R.r(0.8, 1.25), (0.09 + 0.08 * (1 - i / 24)) * px * R.r(0.8, 1.3), R.r(0.8, 1.05)); }
  const ph = R.r(0, 6); for (let v = 0.015, i = 0; v < 0.985; v += R.r(0.011, 0.016) * (1 - v * 0.25), i++) for (const q of [-1, 1]) { // the side twigs, longest a third of the way out
    const [x, y, b] = at(v), a = b + q * R.r(46, 60) * (1 - v * 0.42) * D, L = Math.max(0.05, (reach(v) - 0.03) / Math.max(0.5, Math.sin(Math.abs(a)))) * px * R.r(0.62, 1) * (0.8 + 0.26 * Math.sin(i * 0.83 + q * 2 + ph)), z = R.r(0.05, 0.75), X = Math.sin(a) * L, Y = -Math.cos(a) * L; brush(x, y, a, L, z, 3.4);
    const m = Math.floor(L / (0.055 * px)); for (let j = 1; j <= m; j++) for (const s of [-1, 1]) { const t = (j - R.r(0, 0.5)) / (m + 0.5), l = L * 0.36 * (1 - t * 0.72) * R.r(0.7, 1.15); if (l > 0.022 * px) brush(x + X * t, y + Y * t, a + s * R.r(34, 56) * D, l, Math.min(1, z + R.r(-0.05, 0.12)), 2.2); }
    if (snow) for (let t = R.r(0.02, 0.2); t < 0.92; t += R.r(0.12, 0.3)) if (R.n() < 0.9 - t * 0.45) pillow(x + X * t + R.r(-5, 5), y + Y * t + R.r(-5, 5), a + R.r(-0.5, 0.5), R.r(0.09, 0.2) * px * (1 - t * 0.3), R.r(0.06, 0.125) * px * (1 - t * 0.4), Math.min(1.1, z + R.r(0.05, 0.34)));
  }
  jobs.sort((a, b) => a.z - b.z); for (const j of jobs) j.f();
  const out = Buffer.alloc(side * side * 4); for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) { let r = 0, g = 0, b = 0, a = 0; for (const j of [0, 1]) { const o = ((y * 2 + j) * S + x + side / 2) * 4; r += cv.px[o]; g += cv.px[o + 1]; b += cv.px[o + 2]; a += cv.px[o + 3]; } const o = (y * side + x) * 4, k = a > 0.01 ? 1 / a : 0; out[o] = Math.min(255, r * k); out[o + 1] = Math.min(255, g * k); out[o + 2] = Math.min(255, b * k); out[o + 3] = Math.round((a / 2) * 255); } return out;
}
// one palm leaf: narrow leaflets down both sides of a rib, folded along the middle, the lowest ones drying out
export function frond(col: string[], side: number, R: Rand): Buffer {
  const S = side * 2, cv = new Canvas(S), D = Math.PI / 180, cols = col.map(hex), dry = hex('#a08a52'), n = 74, set: { t: number; q: number; z: number }[] = []; for (let i = 0; i < n; i++) for (const q of [-1, 1]) set.push({ t: (i + R.r(0.2, 0.8)) / n, q, z: R.n() }); set.sort((a, b) => a.z - b.z); const rib = (t: number) => [S * (0.5 + Math.sin(t * 2.6) * 0.012), S * (0.985 - t * 0.88)];
  for (const e of set) { const [x, y] = rib(e.t), L = S * 0.43 * Math.sin(Math.PI * Math.min(1, e.t * 0.8 + 0.2)) ** 0.7 * R.r(0.9, 1.04), a0 = e.q * (66 - e.t * 44 + R.r(-5, 5)) * D, bend = e.q * R.r(0.12, 0.42), old = Math.max(0, Math.min(1, (0.16 - e.t) * 6 + R.r(-0.3, 0.25))), k = (0.66 + 0.5 * e.z) * R.r(0.9, 1.1), c0 = cols[Math.floor(R.n() ** 1.6 * cols.length)], c = c0.map((v, i) => (v * (1 - old) + dry[i] * old) * k); let px = x, py = y, a = a0; const N = 7; for (let i = 0; i < N; i++) { const t0 = i / N, t1 = (i + 1) / N, w = (t: number) => Math.max(1, S * 0.0125 * Math.min(1, t * 6 + 0.35) * (1 - t) ** 0.55), nx = px + (Math.sin(a) * L) / N, ny = py - (Math.cos(a) * L) / N, tip = i === N - 1 && old < 0.4 ? 0.9 : 1; cv.line(px, py, nx, ny, w(t0), w(t1), c.map((v, q) => (tip < 1 ? v * 0.7 + dry[q] * 0.3 : v)), 0.17); px = nx; py = ny; a += bend / N; } }
  for (let i = 0; i < 30; i++) { const [x, y] = rib(i / 30), [X, Y] = rib((i + 1) / 30), w = (t: number) => S * (0.013 - 0.0105 * t); cv.line(x, y, X, Y, w(i / 30), w((i + 1) / 30), hex('#9a9458').map(v => v * 0.95), 0.12); } return half(cv, side);
}
// leafless winter twigs: crooked, forking and thin, with a bud now and then
export function twigs(col: string[], metres: number, side: number, R: Rand): Buffer {
  const S = side * 2, cv = new Canvas(S), px = S / metres, D = Math.PI / 180, cols = col.map(hex), jobs: { z: number; f: () => void }[] = [];
  const go = (x: number, y: number, a: number, L: number, w: number, lv: number) => {
    const n = Math.max(3, Math.round(L / (0.055 * px))), z = R.n() * 0.5 + (lv ? 0 : 0.5), c = cols[Math.floor(R.n() * cols.length)].map(v => v * (0.72 + 0.4 * z) * R.r(0.88, 1.12)); let at = a, q = R.n() < 0.5 ? 1 : -1;
    for (let i = 0; i < n; i++) { at += R.r(-13, 13) * D - at * 0.05; const x0 = x, y0 = y, x1 = x + (Math.sin(at) * L) / n, y1 = y - (Math.cos(at) * L) / n, w0 = w * (1 - (i / n) * 0.6), w1 = w * (1 - ((i + 1) / n) * 0.6); jobs.push({ z, f: () => cv.line(x0, y0, x1, y1, Math.max(2.4, w0), Math.max(2.2, w1), c, 0.22) }); x = x1; y = y1; if (lv < 3 && i + 1 < n && (i > 1 || lv) && R.n() < [0.62, 0.5, 0.36][lv]) { go(x, y, at + q * R.r(24, 52) * D, L * R.r(0.42, 0.7) * (1 - (i / n) * 0.4), w * 0.6, lv + 1); q = -q; } }
  };
  go(S / 2, S * 0.99, R.r(-6, 6) * D, S * 0.74, 0.017 * px, 0); jobs.sort((a, b) => a.z - b.z); for (const j of jobs) j.f(); return half(cv, side);
}
