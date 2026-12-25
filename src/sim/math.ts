// maths used by the battle. the browser's own sin, exp and friends differ between machines,
// so everything here is built from + - * / and sqrt, which don't. same setup, same battle, everywhere.
export const PI = 3.141592653589793;
export const TAU = 6.283185307179586;

export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const len = (x: number, z: number) => Math.sqrt(x * x + z * z);

export function sin(a: number): number {
  a -= TAU * Math.floor(a / TAU + 0.5);
  if (a > PI / 2) a = PI - a;
  else if (a < -PI / 2) a = -PI - a;
  const s = a * a;
  return a * (1 + s * (-1 / 6 + s * (1 / 120 + s * (-1 / 5040 + s / 362880))));
}
export const cos = (a: number) => sin(a + PI / 2);

export function atan2(y: number, x: number): number {
  const ax = Math.abs(x), ay = Math.abs(y), hi = Math.max(ax, ay);
  if (hi === 0) return 0;
  const t = Math.min(ax, ay) / hi, s = t * t;
  let r = t * (0.99997726 + s * (-0.33262347 + s * (0.19354346 + s * (-0.11643287 + s * (0.05265332 - s * 0.01172120)))));
  if (ay > ax) r = PI / 2 - r;
  if (x < 0) r = PI - r;
  return y < 0 ? -r : r;
}
export const wrap = (a: number) => a - TAU * Math.floor(a / TAU + 0.5);
export const turnTo = (a: number, b: number, step: number) => {
  const d = wrap(b - a);
  return Math.abs(d) <= step ? b : a + (d > 0 ? step : -step);
};
export function exp(x: number): number { // good enough for falloffs, x <= 0
  if (x < -20) return 0;
  let n = 1, y = x;
  while (y < -0.5) { y /= 2; n *= 2; }
  let r = 1 + y * (1 + y * (0.5 + y * (1 / 6 + y * (1 / 24 + y / 120))));
  while (n > 1) { r *= r; n /= 2; }
  return r;
}

export class Rng {
  private s: number;
  constructor(seed: number) { this.s = (seed | 0) || 1; for (let i = 0; i < 8; i++) this.next(); }
  next(): number {
    let t = (this.s = (this.s + 0x6d2b79f5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  range(a: number, b: number) { return a + (b - a) * this.next(); }
  // bell curve, mean 0 and spread 1
  gauss() { return (this.next() + this.next() + this.next() + this.next() + this.next() + this.next() - 3) * 1.4142135; }
  chance(p: number) { return this.next() < p; }
}
