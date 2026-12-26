// how a man gets over a wall and a horse over a fence, and where the walls and fences stand
import type { Field } from '../world/field.ts';

// p runs from 0 to 1 on the way over
const ease = (t: number) => t * t * (3 - 2 * t), at = (p: number, a: number, b: number) => Math.min(1, Math.max(0, (p - a) / (b - a)));
// how high on the wall (0 the ground, 1 the top), how far across (0 this side, 1 the other), how far he leans forward
export const scramble = { up: (p: number) => (p < 0.52 ? ease(at(p, 0.08, 0.42)) : 1 - at(p, 0.52, 0.86) ** 2), over: (p: number) => ease(at(p, 0.2, 0.88)), lean: (p: number) => 0.34 * ease(at(p, 0.07, 0.3)) * (1 - ease(at(p, 0.44, 0.66))) + 0.12 * ease(at(p, 0.82, 0.89)) * (1 - at(p, 0.89, 1)) };
export const leap = { up: (p: number) => 4 * p * (1 - p), over: (p: number) => p };
export const STEP = 0.32; // where he starts when there is hardly anything to climb on his side

// what is done about it: men climb and horses jump, only horses take notice, men climb and horses break it down, it is trodden flat, only horses knock it down
export const enum Way { climb, hedge, smash, tread, poles }
// how high it is, how far it takes up the ground on the outer and the inner side, and how thick it is itself
const SIZE: Record<string, [number, number, number, number?]> = {
  'wall ': [1.12, 0.32, 0.32], 'wall brick': [1.18, 0.23, 0.23], 'wall mud': [1.38, 0.31, 0.31], 'wall high': [2.46, 0.23, 0.23], 'fence ': [1.2, 0.42, 0.42, 0.2], 'fence post': [1.1, 0.13, 0.09], 'fence picket': [1.1, 0.14, 0.09], 'hedge ': [1.5, 0.45, 0.45],
  'breastwork bags': [1.1, 0.38, 0.38], 'breastwork mealie': [1.24, 0.44, 0.44], 'breastwork cotton': [1.46, 0.44, 0.44], 'breastwork gabion': [1.28, 0.48, 0.48], 'breastwork grass': [1.16, 0.24, 0.1], 'breastwork earth': [1.2, 1.15, 0.12, 0.2], 'breastwork logs': [1.14, 1.15, 0.28, 0.28], 'breastwork ': [1.14, 1.15, 0.28, 0.28],
  'stakes palisade': [2.7, 0.16, 0.16], 'stakes lattice': [1.84, 0.14, 0.08, 0.1], 'stakes ': [1.1, 0.9, 0.9], 'stakes dense': [1.1, 0.9, 0.9], 'wire ': [1.1, 1.15, 1.15],
};
export interface Bar { x: number; z: number; ux: number; uz: number; l: number; h: number; out: number; inn: number; thick: number; run: number; way: Way; fence: boolean; a: [number, number] | null; b: [number, number] | null; gone: number } // a, b: which way it faces at its two ends, or null where it stops. gone: when it fell

const REACH = 2.4;
export class Bars {
  list: Bar[] = []; d = 0; px = 0; pz = 0; nx = 0; nz = 0; private n: number; private size: number; private map: Uint16Array; // the last answer: how far from it (the outer side counts up), the nearest point on it, and which way is out
  constructor(field: Field) {
    const n = (this.n = Math.ceil(field.size)); this.size = field.size; this.map = new Uint16Array(n * n); const far = new Float32Array(n * n).fill(REACH);
    field.walls.forEach((w, run) => { const S = SIZE[`${w.kind} ${w.style}`] ?? SIZE[`${w.kind} `]; if (!S) return; const way = w.kind === 'hedge' ? Way.hedge : w.kind === 'wire' ? Way.tread : w.kind === 'stakes' ? (w.style ? Way.smash : Way.poles) : Way.climb; let last: Bar | null = null;
      for (let i = 0; i + 1 < w.pts.length; i++) { const [x, z] = w.pts[i], dx = w.pts[i + 1][0] - x, dz = w.pts[i + 1][1] - z, l = Math.hypot(dx, dz); if (l < 0.05) continue; const b: Bar = { x, z, ux: dx / l, uz: dz / l, l, h: S[0], out: S[1], inn: S[2], thick: S[3] ?? S[1], run, way, fence: w.kind === 'fence', a: null, b: null, gone: 0 }; if (last) { const nx = -last.uz - b.uz, nz = last.ux + b.ux, k = Math.hypot(nx, nz) || 1; last.b = b.a = [nx / k, nz / k]; } last = b; const id = this.list.push(b), c = (v: number) => Math.max(0, Math.min(n - 1, Math.floor((v / this.size + 0.5) * n)));
        for (let j = c(Math.min(z, z + dz) - REACH - 1), j1 = c(Math.max(z, z + dz) + REACH + 1); j <= j1; j++) for (let k = c(Math.min(x, x + dx) - REACH - 1), k1 = c(Math.max(x, x + dx) + REACH + 1); k <= k1; k++) { const X = ((k + 0.5) / n - 0.5) * this.size, Z = ((j + 0.5) / n - 0.5) * this.size; const t = Math.max(0, Math.min(l, (X - x) * b.ux + (Z - z) * b.uz)), d = Math.hypot(X - x - b.ux * t, Z - z - b.uz * t), o = k + j * n; if (d < far[o]) { far[o] = d; this.map[o] = id; } } } });
  }
  reset() { for (const b of this.list) b.gone = 0; }
  // the wall or fence close to here, or 0
  at(x: number, z: number): number { const n = this.n, i = Math.floor((x / this.size + 0.5) * n), j = Math.floor((z / this.size + 0.5) * n), q = i < 0 || j < 0 || i >= n || j >= n ? 0 : this.map[i + j * n], id = q && this.along(q, x, z); return id && this.on(id, x, z) ? id : 0; }
  // the piece of the same wall that he is beside by now
  along(id: number, x: number, z: number): number { for (let k = 0, way = 0; k < 40; k++) { const b = this.list[id - 1], t = (x - b.x) * b.ux + (z - b.z) * b.uz; if (t > b.l && b.b && way >= 0) way = 1; else if (t < 0 && b.a && way <= 0) way = -1; else break; id += way; } return id; }
  // measures from one piece. false beyond a free end, unless he is held to it
  on(id: number, x: number, z: number, held = false): boolean {
    const b = this.list[id - 1], X = x - b.x, Z = z - b.z, t = X * b.ux + Z * b.uz, e = t < 0 ? b.a : t > b.l ? b.b : null; if (!held && ((t < -0.12 && !b.a) || (t > b.l + 0.12 && !b.b))) return false; const q = Math.max(0, Math.min(b.l, t)); this.px = b.x + b.ux * q; this.pz = b.z + b.uz * q; this.nx = -b.uz; this.nz = b.ux;
    if (held || t === q || !e) { this.d = X * this.nx + Z * this.nz; return true; } const dx = x - this.px, dz = z - this.pz, l = Math.sqrt(dx * dx + dz * dz), s = dx * e[0] + dz * e[1] < 0 ? -1 : 1; this.d = l * s; if (l > 0.05) { this.nx = (dx / l) * s; this.nz = (dz / l) * s; } else { this.nx = e[0]; this.nz = e[1]; } return true;
  }
  dx = 0; dy = 0; dz = 0;
  // moves a point of a fallen body out of a wall, over the top or to the side
  hit(x: number, y: number, z: number, r: number, ground: (x: number, z: number) => number): boolean {
    const id = this.at(x, z); if (!id) return false; const b = this.list[id - 1]; if ((b.way !== Way.climb && b.way !== Way.smash) || b.gone) return false; const side = (this.d > 0 ? b.thick : Math.min(b.inn, b.thick)) + r - Math.abs(this.d); if (side <= 0) return false; const top = ground(this.px, this.pz) + b.h + r - y; if (top <= 0) return false; const s = this.d > 0 ? 1 : -1;
    this.dx = this.dy = this.dz = 0; if (top < side || top < 0.16) this.dy = top; else { this.dx = this.nx * s * side; this.dz = this.nz * s * side; } return true;
  }
}
