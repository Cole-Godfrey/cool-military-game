// finds the note a recording plays, so samples can be trusted whatever their file names say.
import { type Snd, SR } from './dsp.ts';
export function midiOf(x: Snd, at = 0.25): number {
  let s = Math.floor(Math.min(at * SR, x.length * 0.3)); const N = Math.min(8192, x.length - s - 2400); if (N < 1500) { s = 0; } const n = Math.min(8192, x.length - s) - 2400; if (n < 400) return 0;
  const lo = Math.floor(SR / 2400), hi = Math.floor(SR / 28), d = new Float64Array(hi + 1); let sum = 0, best = 0, bv = 1e9; const H = Math.min(hi, 2399);
  for (let L = 1; L <= H; L++) { let q = 0; for (let i = 0; i < n; i++) { const v = x[s + i] - x[s + i + L]; q += v * v; } sum += q; d[L] = (q * L) / (sum + 1e-12); }
  for (let L = lo; L < H; L++) if (d[L] < 0.16 && d[L] <= d[L + 1]) { best = L; break; } if (!best) for (let L = lo; L < H; L++) if (d[L] < bv) { bv = d[L]; best = L; }
  const a = d[best - 1], b = d[best], c = d[best + 1], sh = a + c - 2 * b ? (a - c) / (2 * (a + c - 2 * b)) : 0; return 69 + 12 * Math.log2(SR / (best + sh) / 440);
}
