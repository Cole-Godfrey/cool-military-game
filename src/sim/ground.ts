// the battlefield as the soldiers feel it: heights, footing and what is in the way.
import { clamp } from './math.ts';
import { G } from './types.ts';

export interface GroundData { size: number; n: number; h: Float32Array; kn: number; kind: Uint8Array; boats?: [number, number, number][] }

//                     open wood deep  shal  mud   road  block trench ditch stakes ice   rough
const FOOT = Float32Array.of(1, 0.72, 0, 0.5, 0.52, 1.06, 0, 0.55, 0.34, 0.5, 0.86, 0.72);
const HORSE = Float32Array.of(1, 0.45, 0, 0.5, 0.34, 1.05, 0, 0.2, 0.16, 0.25, 0.62, 0.45);
//                      tanks flatten wire and cross trenches
const TANK = Float32Array.of(1, 0.4, 0, 0.7, 0.72, 1.1, 0, 0.55, 0.5, 0.85, 0.8, 0.9);
export const COVER = Float32Array.of(0, 0.35, 0, 0, 0, 0, 0, 0.72, 0.3, 0.12, 0, 0.12);

export class Ground {
  size: number; n: number; h: Float32Array; kn: number; kind: Uint8Array; boats: [number, number, number][]; // boats on the shore, with the way their bow points
  private half: number; private sh: number; private sk: number;
  constructor(d: GroundData) {
    this.size = d.size; this.n = d.n; this.h = d.h; this.kn = d.kn; this.kind = d.kind; this.boats = d.boats ?? [];
    this.half = d.size / 2; this.sh = (d.n - 1) / d.size; this.sk = d.kn / d.size;
  }
  y(x: number, z: number): number {
    const n = this.n, fx = clamp((x + this.half) * this.sh, 0, n - 1.001), fz = clamp((z + this.half) * this.sh, 0, n - 1.001);
    const i = fx | 0, j = fz | 0, a = fx - i, b = fz - j, p = i + j * n, h = this.h;
    const u = h[p] + (h[p + 1] - h[p]) * a, v = h[p + n] + (h[p + n + 1] - h[p + n]) * a;
    return u + (v - u) * b;
  }
  k(x: number, z: number): number {
    const n = this.kn, i = clamp(((x + this.half) * this.sk) | 0, 0, n - 1), j = clamp(((z + this.half) * this.sk) | 0, 0, n - 1);
    return this.kind[i + j * n];
  }
  open(x: number, z: number): boolean { const k = this.k(x, z); return k !== G.deep && k !== G.block; }
  pace(x: number, z: number, horse: boolean, tank = false): number { return (tank ? TANK : horse ? HORSE : FOOT)[this.k(x, z)]; }
  // a copy whose footing can change during a battle
  own(): Ground { const g = new Ground({ size: this.size, n: this.n, h: this.h, kn: this.kn, kind: this.kind.slice(), boats: this.boats }); return g; }
  set(x: number, z: number, r: number, from: number, to: number): boolean { const s = this.size / this.kn, n = Math.ceil(r / s); let hit = false; for (let b = -n; b <= n; b++) for (let a = -n; a <= n; a++) { if (a * a + b * b > (n + 0.3) * (n + 0.3)) continue; const i = Math.floor((x + this.half) * this.sk) + a, j = Math.floor((z + this.half) * this.sk) + b; if (i < 0 || j < 0 || i >= this.kn || j >= this.kn) continue; const q = i + j * this.kn; if (from < 0 || this.kind[q] === from) { this.kind[q] = to; hit = true; } } return hit; }
  // how much a slope helps or slows someone heading in direction (dx, dz)
  grade(x: number, z: number, dx: number, dz: number): number {
    const s = (this.y(x + dx * 3, z + dz * 3) - this.y(x - dx, z - dz)) / 4;
    return s > 0 ? Math.max(0.42, 1 - s * 1.7) : Math.min(1.12, 1 - s * 0.5);
  }
  // can a point see another over the ground between them
  sees(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): boolean {
    const d = Math.sqrt((x1 - x0) * (x1 - x0) + (z1 - z0) * (z1 - z0)), n = Math.ceil(d / 7);
    for (let i = 1; i < n; i++) { const t = i / n; if (this.y(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t) > y0 + (y1 - y0) * t) return false; }
    return true;
  }
  clear(x0: number, z0: number, x1: number, z1: number, pad = 0): boolean {
    const dx = x1 - x0, dz = z1 - z0, d = Math.sqrt(dx * dx + dz * dz), n = Math.ceil(d / 2.5); if (!n) return true;
    const px = (-dz / d) * pad, pz = (dx / d) * pad;
    for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + dx * t, z = z0 + dz * t; if (!this.open(x, z) || (pad && (!this.open(x + px, z + pz) || !this.open(x - px, z - pz)))) return false; }
    return true;
  }
  // free width across a direction, up to a limit
  width(x: number, z: number, dx: number, dz: number, max: number): number {
    if (!this.open(x, z)) return 0; let w = 0;
    for (const s of [1, -1]) { let r = 1; while (r < max / 2 && this.open(x - dz * r * s, z + dx * r * s)) r += 1; w += r; }
    return w;
  }

  // ---------- finding a way round
  private cs = 0; private cn = 0; private cost: Float32Array[] = [];
  private coarse() {
    const c = 6, n = (this.cn = Math.ceil(this.size / c)); this.cs = this.size / n;
    for (const horse of [false, true]) {
      const o = new Float32Array(n * n);
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let s = 0, bad = 0; for (let b = 0; b < 3; b++) for (let a = 0; a < 3; a++) { const p = this.pace((i + (a + 0.5) / 3) * this.cs - this.half, (j + (b + 0.5) / 3) * this.cs - this.half, horse); if (p <= 0) bad++; else s += 1 / p; } o[i + j * n] = bad >= 5 ? 0 : (s / (9 - bad)) * (1 + bad * 0.25); }
      this.cost.push(o);
    }
  }
  route(x0: number, z0: number, x1: number, z1: number, horse: boolean): [number, number][] {
    if (!this.cn) this.coarse();
    const n = this.cn, s = this.cs, W = this.cost[horse ? 1 : 0], C = (v: number) => clamp(Math.floor((v + this.half) / s), 0, n - 1), P = (i: number) => (i + 0.5) * s - this.half;
    const free = (a: number) => { if (W[a] > 0) return a; for (let r = 1; r < 9; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const x = (a % n) + i, z = ((a / n) | 0) + j; if (x >= 0 && z >= 0 && x < n && z < n && W[x + z * n] > 0) return x + z * n; } return a; };
    const a = free(C(x0) + C(z0) * n), b = free(C(x1) + C(z1) * n), g = new Float32Array(n * n).fill(1e9), from = new Int32Array(n * n).fill(-1), heap: number[] = [], key: number[] = []; g[a] = 0;
    const bx = b % n, bz = (b / n) | 0, est = (c: number) => { const dx = Math.abs((c % n) - bx), dz = Math.abs(((c / n) | 0) - bz); return Math.max(dx, dz) + 0.414 * Math.min(dx, dz); };
    const push = (c: number, k: number) => { let i = heap.length; heap.push(c); key.push(k); while (i) { const p = (i - 1) >> 1; if (key[p] <= k) break; heap[i] = heap[p]; key[i] = key[p]; i = p; } heap[i] = c; key[i] = k; };
    const pop = () => { const r = heap[0], c = heap.pop()!, k = key.pop()!; if (heap.length) { let i = 0; for (;;) { let q = i * 2 + 1; if (q >= heap.length) break; if (q + 1 < heap.length && key[q + 1] < key[q]) q++; if (key[q] >= k) break; heap[i] = heap[q]; key[i] = key[q]; i = q; } heap[i] = c; key[i] = k; } return r; };
    push(a, est(a)); let found = false, guard = 0;
    while (heap.length && guard++ < 60000) {
      const c = pop(); if (c === b) { found = true; break; } const cx = c % n, cz = (c / n) | 0;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { if (!i && !j) continue; const x = cx + i, z = cz + j; if (x < 0 || z < 0 || x >= n || z >= n) continue; const d = x + z * n; if (!W[d] || (i && j && (!W[cx + i + cz * n] || !W[cx + (cz + j) * n]))) continue; const e = g[c] + W[d] * (i && j ? 1.414 : 1); if (e < g[d] - 1e-6) { g[d] = e; from[d] = c; push(d, e + est(d)); } }
    }
    if (!found) return [[x1, z1]];
    const cells: number[] = []; for (let c = b; c !== a && c >= 0; c = from[c]) cells.push(c); cells.reverse();
    // straighten
    const out: [number, number][] = []; let px = x0, pz = z0;
    for (let i = 0; i < cells.length; ) { let j = cells.length - 1; while (j > i && !this.clear(px, pz, P(cells[j] % n), P((cells[j] / n) | 0), 1.5)) j--; px = P(cells[j] % n); pz = P((cells[j] / n) | 0); out.push([px, pz]); i = j + 1; }
    if (this.open(x1, z1)) out[out.length ? out.length - 1 : 0] = [x1, z1]; return out;
  }
}
