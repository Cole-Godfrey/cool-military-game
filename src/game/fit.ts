// where a unit may be set up: inside its ground, clear of water and walls, and not on top of anyone else
import type { UnitSpec } from '../sim/types.ts';

export type Pt = [number, number];
export interface Box { cx: number; cz: number; face: number; hw: number; hd: number }
export interface Stand { box: Box; spec: UnitSpec } // spec: the unit as the default line-up has it
type Open = (x: number, z: number) => boolean;

// two turned boxes, with a little give
export function overlap(a: Box, b: Box) { const ax = [Math.cos(a.face), -Math.sin(a.face)], az = [Math.sin(a.face), Math.cos(a.face)], bx = [Math.cos(b.face), -Math.sin(b.face)], bz = [Math.sin(b.face), Math.cos(b.face)], d = [b.cx - a.cx, b.cz - a.cz], e = 0.7, dot = (p: number[], q: number[]) => p[0] * q[0] + p[1] * q[1]; for (const n of [ax, az, bx, bz]) { const r = Math.abs(dot(ax, n)) * a.hw + Math.abs(dot(az, n)) * a.hd + Math.abs(dot(bx, n)) * b.hw + Math.abs(dot(bz, n)) * b.hd; if (Math.abs(dot(d, n)) > r - e) return false; } return true; }
const within = (x: number, z: number, p: Pt[]) => { let q = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) q = !q; return q; };

export function fits(u: Box, spec: UnitSpec, others: Stand[], zone: number[][], open: Open): boolean {
  // where it stands to begin with is always fine, even in an outpost or behind a farm wall
  if (Math.hypot(u.cx - spec.x, u.cz - spec.z) > u.hd + 1.5) {
    const c = Math.cos(u.face), s = Math.sin(u.face), zones = spec.limit ? [spec.limit] : zone.map(([a, b, d, e]) => [[a, b], [d, b], [d, e], [a, e]] as Pt[]);
    let bad = 0, n = 0; for (let a = -1; a <= 1.01; a += 0.25) for (let b = -1; b <= 1.01; b += 1) { const x = u.cx + a * u.hw * c + b * u.hd * s, z = u.cz - a * u.hw * s + b * u.hd * c; n++; if (!zones.some(q => within(x, z, q)) || !open(x, z)) bad++; } if (bad > n * 0.12) return false;
  }
  return !others.some(o => o.spec.id !== spec.id && (o.spec.arrive ?? 0) === (spec.arrive ?? 0) && overlap(u, o.box));
}

// moves the units that don't fit to the nearest place where they do. null if there is none
export function settle(own: Stand[], zone: number[][], open: Open): Record<string, Pt> | null {
  const moved: Record<string, Pt> = {}, set = own.filter(o => o.spec.fixed), todo = own.filter(o => !o.spec.fixed).sort((a, b) => b.box.hw * b.box.hd - a.box.hw * a.box.hd);
  for (const o of todo) {
    if (!fits(o.box, o.spec, set, zone, open)) {
      let at: Box | null = null; for (let r = 2; r < 160 && !at; r += 2) for (let k = 0, n = Math.min(40, 8 + r); k < n && !at; k++) { const a = (k / n) * 6.2832 + r, b = { ...o.box, cx: o.box.cx + Math.cos(a) * r, cz: o.box.cz + Math.sin(a) * r }; if (fits(b, o.spec, set, zone, open)) at = b; }
      if (!at) return null; moved[o.spec.id] = [at.cx - o.box.cx, at.cz - o.box.cz]; set.push({ box: at, spec: o.spec });
    } else set.push(o);
  } return moved;
}
