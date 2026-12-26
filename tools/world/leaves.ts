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
  const out = Buffer.alloc(side * side * 4); for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) { let r = 0, g = 0, b = 0, a = 0; for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const o = ((y * 2 + j) * S + x * 2 + i) * 4; r += cv.px[o]; g += cv.px[o + 1]; b += cv.px[o + 2]; a += cv.px[o + 3]; } const o = (y * side + x) * 4, k2 = a > 0.01 ? 1 / a : 0; out[o] = Math.min(255, r * k2); out[o + 1] = Math.min(255, g * k2); out[o + 2] = Math.min(255, b * k2); out[o + 3] = Math.round((a / 4) * 255); } return out;
}
