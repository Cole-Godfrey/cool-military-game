// sound helpers for the bakers. everything is mono floats at 44.1 khz.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export type Snd = Float32Array;
export const SR = 44100, TAU = Math.PI * 2;
export const sec = (s: number) => Math.round(s * SR);
export const db = (d: number) => 10 ** (d / 20);

export function load(file: string, from = 0, to = 0): Snd {
  const a = ['-v', 'error', ...(from ? ['-ss', String(from)] : []), ...(to ? ['-to', String(to)] : []), '-i', file, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'];
  const b = execFileSync('ffmpeg', a, { maxBuffer: 1 << 30 }); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + (b.length & ~3)));
}
export function rng(seed: number) { let s = seed | 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(TAU * r());

// ---------- shaping
export type Filter = 'lp' | 'hp' | 'bp' | 'peak' | 'low' | 'high';
export function eq(x: Snd, type: Filter, f: number, q = 0.707, gain = 0): Snd {
  const w = (TAU * Math.min(f, SR * 0.49)) / SR, c = Math.cos(w), s = Math.sin(w), al = s / (2 * q), A = 10 ** (gain / 40), rA = 2 * Math.sqrt(A) * al; let b0 = 0, b1 = 0, b2 = 0, a0 = 1, a1 = 0, a2 = 0;
  if (type === 'lp') { b0 = b2 = (1 - c) / 2; b1 = 1 - c; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
  else if (type === 'hp') { b0 = b2 = (1 + c) / 2; b1 = -1 - c; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
  else if (type === 'bp') { b0 = al; b2 = -al; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
  else if (type === 'peak') { b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * c; a2 = 1 - al / A; }
  else if (type === 'low') { b0 = A * (A + 1 - (A - 1) * c + rA); b1 = 2 * A * (A - 1 - (A + 1) * c); b2 = A * (A + 1 - (A - 1) * c - rA); a0 = A + 1 + (A - 1) * c + rA; a1 = -2 * (A - 1 + (A + 1) * c); a2 = A + 1 + (A - 1) * c - rA; }
  else { b0 = A * (A + 1 + (A - 1) * c + rA); b1 = -2 * A * (A - 1 + (A + 1) * c); b2 = A * (A + 1 + (A - 1) * c - rA); a0 = A + 1 - (A - 1) * c + rA; a1 = 2 * (A - 1 - (A + 1) * c); a2 = A + 1 - (A - 1) * c - rA; }
  const o = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = x[i], y = (b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = v; y2 = y1; y1 = y; o[i] = y; } return o;
}
export const gain = (x: Snd, g: number): Snd => x.map(v => v * g);
export const peak = (x: Snd) => { let p = 0; for (const v of x) p = Math.max(p, Math.abs(v)); return p; };
// loudest 50 ms, in rms
export function loud(x: Snd, win = 0.05): number { const n = Math.min(x.length, sec(win)); let s = 0, m = 0; for (let i = 0; i < x.length; i++) { s += x[i] * x[i]; if (i >= n) s -= x[i - n] * x[i - n]; if (i >= n - 1) m = Math.max(m, s); } return Math.sqrt(m / n); }
export const rms = (x: Snd) => Math.sqrt(x.reduce((a, v) => a + v * v, 0) / x.length);
// set the loudest part to a level, rounding off peaks that would clip
export function level(x: Snd, d: number, top = 0.9): Snd { const g = db(d) / (loud(x) + 1e-9), k = 0.6 * top; return x.map(v => { const y = v * g, a = Math.abs(y); return a <= k ? y : Math.sign(y) * (k + (top - k) * Math.tanh((a - k) / (top - k))); }); }
export function fade(x: Snd, a: number, b: number): Snd { const o = x.slice(), A = sec(a), B = sec(b), n = o.length; for (let i = 0; i < Math.min(A, n); i++) o[i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / A); for (let i = 0; i < Math.min(B, n); i++) o[n - 1 - i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / B); return o; }
export const cut = (x: Snd, a: number, b: number): Snd => x.slice(Math.max(0, sec(a)), Math.min(x.length, sec(b)));
// from just before the hit to where it has died away
export function trim(x: Snd, thr = 0.12, tail = -46, max = 9, lead = 0.003): Snd { const p = peak(x); let i = 0; while (i < x.length && Math.abs(x[i]) < thr * p) i++; const s = Math.max(0, i - sec(lead)), w = sec(0.02); let e = x.length; const lim = db(tail) * p; for (; e > s + w; e -= w) { let q = 0; for (let k = e - w; k < e; k++) q = Math.max(q, Math.abs(x[k])); if (q > lim) break; } e = Math.min(e, s + sec(max)); return fade(x.slice(s, e), Math.min(0.002, lead), Math.min(0.12, ((e - s) / SR) * 0.4)); }
// where separate hits start in a longer recording
export function hits(x: Snd, gap = 0.25, thr = 0.2): number[] { const p = peak(x), o: number[] = []; let last = -9; for (let i = 0; i < x.length; i++) if (Math.abs(x[i]) > thr * p && i - last > gap * SR) { o.push(i / SR); last = i; } else if (Math.abs(x[i]) > thr * p) last = Math.max(last, i - gap * SR * 0.7); return o; }
export function speed(x: Snd, k: number): Snd { const n = Math.floor((x.length - 3) / k), o = new Float32Array(Math.max(1, n)); for (let i = 0; i < n; i++) { const p = i * k, j = Math.floor(p), f = p - j, a = x[Math.max(0, j - 1)], b = x[j], c = x[j + 1], d = x[j + 2]; o[i] = b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))); } return k > 1.05 ? eq(o, 'lp', 20000 / k) : o; }
export function add(dst: Snd, src: Snd, at: number, g = 1) { const s = Math.round(at * SR); for (let i = 0; i < src.length; i++) { const k = s + i; if (k >= 0 && k < dst.length) dst[k] += src[i] * g; } return dst; }
// the same, but whatever runs past the end comes in again at the start
export function wrap(dst: Snd, src: Snd, at: number, g = 1) { const n = dst.length, s = Math.round(at * SR); for (let i = 0; i < src.length; i++) dst[(((s + i) % n) + n) % n] += src[i] * g; return dst; }
export const mix = (n: number, ...p: [Snd, number, number][]): Snd => { const o = new Float32Array(sec(n)); for (const [s, at, g] of p) add(o, s, at, g); return o; };
// make a stretch of steady sound go round without a seam
export function round(x: Snd, len: number, over = 0.8): Snd { const n = sec(len), v = sec(over), o = x.slice(0, n); for (let i = 0; i < v; i++) { const t = i / v, a = Math.sin((t * Math.PI) / 2), b = Math.cos((t * Math.PI) / 2); o[i] = x[i] * a + (x[n + i] ?? 0) * b; } return o; }

// ---------- made from nothing
export function noise(n: number, r: () => number, tilt = 0): Snd { const o = new Float32Array(sec(n)); if (!tilt) { for (let i = 0; i < o.length; i++) o[i] = r() * 2 - 1; return o; } let b0 = 0, b1 = 0, b2 = 0, b = 0; for (let i = 0; i < o.length; i++) { const w = r() * 2 - 1; if (tilt === 1) { b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913; o[i] = (b0 + b1 + b2 + w * 0.1848) * 0.2; } else { b = 0.996 * b + w * 0.09; o[i] = b; } } return o; }
export const env = (x: Snd, f: (t: number) => number): Snd => x.map((v, i) => v * f(i / SR));
export function tone(n: number, f: (t: number) => number, a: (t: number) => number): Snd { const o = new Float32Array(sec(n)); let p = 0; for (let i = 0; i < o.length; i++) { const t = i / SR; p += (TAU * f(t)) / SR; o[i] = Math.sin(p) * a(t); } return o; }

// ---------- open air: a few far echoes in a soft tail
function fft(re: Float64Array, im: Float64Array, inv: boolean) { const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } } for (let L = 2; L <= n; L <<= 1) { const a = ((inv ? 1 : -1) * TAU) / L, wr = Math.cos(a), wi = Math.sin(a); for (let i = 0; i < n; i += L) { let cr = 1, ci = 0; for (let k = 0; k < L / 2; k++) { const u = i + k, v = u + L / 2, xr = re[v] * cr - im[v] * ci, xi = re[v] * ci + im[v] * cr; re[v] = re[u] - xr; im[v] = im[u] - xi; re[u] += xr; im[u] += xi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } } } if (inv) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; } }
export function convolve(x: Snd, h: Snd): Snd { let n = 1; while (n < x.length + h.length) n <<= 1; const a = new Float64Array(n), b = new Float64Array(n), c = new Float64Array(n), d = new Float64Array(n); a.set(x); c.set(h); fft(a, b, false); fft(c, d, false); for (let i = 0; i < n; i++) { const r = a[i] * c[i] - b[i] * d[i]; b[i] = a[i] * d[i] + b[i] * c[i]; a[i] = r; } fft(a, b, true); const o = new Float32Array(x.length + h.length); for (let i = 0; i < o.length; i++) o[i] = a[i]; return o; }
export function room(t60: number, seed: number, dark = 2600, pre = 0.02, taps = 0): Snd { const r = rng(seed); let x = env(noise(t60 * 1.15, r), t => (t < pre ? 0 : 10 ** ((-3 * (t - pre)) / t60) * Math.min(1, (t - pre) / 0.03))); x = eq(eq(x, 'lp', dark), 'hp', 90); for (let k = 0; k < taps; k++) { const at = 0.12 + r() * t60 * 0.6, w = 0.03 + r() * 0.05; add(x, eq(env(noise(w, r), t => Math.sin((Math.PI * t) / w)), 'lp', dark * 0.7), at, 0.9 * 10 ** ((-2.4 * at) / t60)); } return gain(x, 1 / Math.sqrt(x.reduce((a, v) => a + v * v, 0))); }
export function air(x: Snd, wet: number, t60 = 1.6, seed = 7, dark = 2600, taps = 4, dry = 1): Snd { const w = convolve(x, room(t60, seed, dark, 0.03, taps)), o = gain(w, wet); for (let i = 0; i < x.length; i++) o[i] += x[i] * dry; return o; }
export function airRound(x: Snd, wet: number, t60 = 1.4, seed = 7, dark = 2600): Snd { const w = convolve(x, room(t60, seed, dark, 0.03, 3)), o = x.slice(); for (let i = 0; i < w.length; i++) o[i % o.length] += w[i] * wet; return o; }

// ---------- writing
export function wav(ch: Snd[]): Buffer { const n = ch[0].length, c = ch.length, b = Buffer.alloc(44 + n * c * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * c * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(c, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * c * 2, 28); b.writeUInt16LE(c * 2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * c * 2, 40); for (let i = 0; i < n; i++) for (let k = 0; k < c; k++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, ch[k][i])) * 32767), 44 + (i * c + k) * 2); return b; }
export function encode(ch: Snd[], out: string, rate: number) { const d = mkdtempSync(join(tmpdir(), 'snd-')), f = join(d, 'a.wav'); writeFileSync(f, wav(ch)); execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', f, '-c:a', 'aac_at', '-b:a', `${rate}k`, '-movflags', '+faststart', out]); rmSync(d, { recursive: true }); }
