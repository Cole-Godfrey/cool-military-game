// works out one figure's bones on the cpu, the same way the pose shader does. needed when someone falls.
import type { AnimBank } from './crowd.ts';

const LO = [0, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, 1, 2, 3, 4, 5, 6, -1, -1, -1], UP = [-1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, -1, -1, -1, -1, -1, -1, 12, 13, 14];
type Q = [number, number, number, number]; type V = [number, number, number];
export const qmul = (a: Q, b: Q): Q => [a[3] * b[0] + b[3] * a[0] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] + b[3] * a[1] + a[2] * b[0] - a[0] * b[2], a[3] * b[2] + b[3] * a[2] + a[0] * b[1] - a[1] * b[0], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const qrot = (q: Q, v: V): V => { const [x, y, z, w] = q, a = y * v[2] - z * v[1] + w * v[0], b = z * v[0] - x * v[2] + w * v[1], c = x * v[1] - y * v[0] + w * v[2]; return [v[0] + 2 * (y * c - z * b), v[1] + 2 * (z * a - x * c), v[2] + 2 * (x * b - y * a)]; };
const qax = (x: number, y: number, z: number, r: number): Q => { const s = Math.sin(r / 2); return [x * s, y * s, z * s, Math.cos(r / 2)]; };
export const qmat = (q: Q): number[] => { const [x, y, z, w] = q; return [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]; }; // rows
const nlerp = (a: Q, b: Q, k: number): Q => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1, o: Q = [a[0] + (b[0] * s - a[0]) * k, a[1] + (b[1] * s - a[1]) * k, a[2] + (b[2] * s - a[2]) * k, a[3] + (b[3] * s - a[3]) * k], l = 1 / Math.hypot(...o); return [o[0] * l, o[1] * l, o[2] * l, o[3] * l]; };
interface X { q: Q; p: V }
export class CpuPose {
  M = new Float32Array(22 * 12); // rows of a 3x4 per bone
  constructor(private bank: AnimBank, private mount?: { bank: AnimBank; bones: number; saddle: number }) {}
  private at(d: Float32Array, base: number, frame: number, nb: number, s: number): X { const f = Math.floor(frame), k = frame - f, a = (base + f * nb + s) * 8, g = (i: number): X => ({ q: [d[i], d[i + 1], d[i + 2], d[i + 3]], p: [d[i + 4], d[i + 5], d[i + 6]] }); const A = g(a); if (k < 0.001) return A; const B = g(a + nb * 8); return { q: nlerp(A.q, B.q, k), p: [A.p[0] + (B.p[0] - A.p[0]) * k, A.p[1] + (B.p[1] - A.p[1]) * k, A.p[2] + (B.p[2] - A.p[2]) * k] }; }
  private two(d: Float32Array, I: Float32Array, o: number, k: number, nb: number, s: number): X { const a = this.at(d, I[o], I[o + 1], nb, s); if (k >= 0.999) return a; const b = this.at(d, I[o + 2], I[o + 3], nb, s); return { q: nlerp(b.q, a.q, k), p: [b.p[0] + (a.p[0] - b.p[0]) * k, b.p[1] + (a.p[1] - b.p[1]) * k, b.p[2] + (a.p[2] - b.p[2]) * k] }; }
  // I = instance sheet, o = offset of this figure. result is turned to face its heading, position left out
  eval(I: Float32Array, o: number): Float32Array {
    const d = this.bank.tex.image.data as unknown as Float32Array, J = this.bank.joints, hip = I[o + 14], aim = I[o + 15], yaw = I[o + 3], pel = this.two(d, I, o + 4, I[o + 12], 7, 0), hy = qax(0, 1, 0, hip), pp = qrot(hy, pel.p); const jl = 1 / Math.hypot(1, 0.35, 0.3); let S: { m: number[]; p: V } | null = null;
    if (this.mount && I[o + 20] >= 0) { const s = this.two(this.mount.bank.tex.image.data as unknown as Float32Array, I, o + 20, I[o + 17], this.mount.bones, this.mount.saddle); S = { m: qmat(s.q), p: s.p }; }
    const lq = S ? qax(1, 0, 0, I[o + 16]) : qmul(qax(1, 0, 0, I[o + 16]), qax(0, 0, 1, I[o + 17])), all = qmul(qax(0, 1, 0, yaw), lq), A = qmat(all), sc = I[o + 18];
    for (let b = 0; b < 22; b++) {
      let m: X; if (LO[b] >= 0) { m = b === 0 ? pel : this.two(d, I, o + 4, I[o + 12], 7, LO[b]); m = { q: qmul(hy, m.q), p: qrot(hy, m.p) }; }
      else { m = this.two(d, I, o + 8, I[o + 13], 15, UP[b]); const ap = aim * (b === 1 ? 0.4 : b === 3 || b === 4 ? 0.7 : 1), aq = qmul(qax(1, 0, 0, -ap), qax(-jl, 0.35 * jl, 0.3 * jl, I[o + 19] * (b === 1 ? 0.4 : 1))), r = qrot(aq, [m.p[0], m.p[1] - 0.1, m.p[2]]); m = { q: qmul(aq, m.q), p: [r[0] + pp[0], r[1] + 0.1 + pp[1], r[2] + pp[2]] }; }
      let R = qmat(m.q), t: V = [m.p[0] - (R[0] * J[b * 3] + R[1] * J[b * 3 + 1] + R[2] * J[b * 3 + 2]), m.p[1] - (R[3] * J[b * 3] + R[4] * J[b * 3 + 1] + R[5] * J[b * 3 + 2]), m.p[2] - (R[6] * J[b * 3] + R[7] * J[b * 3 + 1] + R[8] * J[b * 3 + 2])];
      if (S) { t = [0, 1, 2].map(i => S!.m[i * 3] * t[0] + S!.m[i * 3 + 1] * t[1] + S!.m[i * 3 + 2] * t[2] + S!.p[i]) as V; R = mul3(S.m, R); } t = [0, 1, 2].map(i => (A[i * 3] * t[0] + A[i * 3 + 1] * t[1] + A[i * 3 + 2] * t[2]) * sc) as V; R = mul3(A, R);
      for (let r = 0; r < 3; r++) { const q = b * 12 + r * 4; this.M[q] = R[r * 3] * sc; this.M[q + 1] = R[r * 3 + 1] * sc; this.M[q + 2] = R[r * 3 + 2] * sc; this.M[q + 3] = t[r]; } }
    return this.M;
  }
}
export const mul3 = (a: ArrayLike<number>, b: ArrayLike<number>): number[] => { const o = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]; return o; };
