// keeps whoever is drawn out of walls, trunks and tents. the fight sees the ground in squares of 1.25 m, so it lets a man stand a little inside them
import type { Field } from '../world/field.ts';
import { parked } from './models.ts';

// nothing left to bump into, walls without a roof, round ones, and how far the steps in front stick out
const FLAT = new Set(['burnt']), SHELL = new Set(['ruin', 'husk']), ROUND = new Set(['hut', 'beehive']), STEPS: Record<string, number> = { lodge: 1, temple: 0.5 };
interface Block { x: number; z: number; c: number; s: number; w: number; l: number; round: boolean; kind: number }

export class Walls {
  // the answer to the last question: how far to move, how deep inside it is, and what it is: 0 a solid thing, 1 a house, 2 bare walls
  dx = 0; dz = 0; deep = 0; kind = 0; private n: number; private map: Uint16Array; private far: Float32Array; private list: Block[] = []; private size: number; private built = 0;
  constructor(private field: Field) {
    const n = (this.n = Math.ceil(field.size)); this.size = field.size; this.far = new Float32Array(n * n); this.map = new Uint16Array(n * n); this.reset();
  }
  // everything back to how it stood before the battle, without the wrecks
  reset() {
    if (this.built && this.built === this.list.length) return; const field = this.field; this.list.length = 0; this.far.fill(9); this.map.fill(0);
    for (const h of field.houses) { const st = h.style ?? '', e = STEPS[st] ?? 0; if (!FLAT.has(st)) this.add(h.at[0], h.at[1], ((h.rot ?? 0) * Math.PI) / 180, h.w / 2 + e, h.l / 2 + e, SHELL.has(st) ? 2 : 1, ROUND.has(st)); }
    for (const w of field.walls) if (w.kind === 'wagons') parked(w.pts, w.style, (x, z, a, l) => this.add(x, z, a, l, 1.02));
    for (const [x, z, r] of field.posts) this.add(x, z, 0, r, r, 0, true); this.built = this.list.length;
  }
  add(x: number, z: number, a: number, w: number, l: number, kind = 0, round = false) {
    const h = this.size / 2 + 4; if (Math.abs(x) > h || Math.abs(z) > h || this.list.length > 65000) return;
    const b: Block = { x, z, c: Math.cos(a), s: Math.sin(a), w, l, round, kind }, id = this.list.push(b), n = this.n, reach = round ? 1.8 : 4, r = (round ? w : Math.hypot(w, l)) + reach + 1, i0 = this.cell(x - r), i1 = this.cell(x + r), j0 = this.cell(z - r), j1 = this.cell(z + r);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const X = ((i + 0.5) / n - 0.5) * this.size - x, Z = ((j + 0.5) / n - 0.5) * this.size - z, d = round ? Math.sqrt(X * X + Z * Z) - w : Math.max(Math.abs(X * b.c - Z * b.s) - w, Math.abs(X * b.s + Z * b.c) - l), o = i + j * n; if (d < reach && d < this.far[o]) { this.far[o] = d; this.map[o] = id; } }
  }
  private cell(v: number) { return Math.max(0, Math.min(this.n - 1, Math.floor((v / this.size + 0.5) * this.n))); }
  // is he outside, with something solid close by?
  near(x: number, z: number) { return this.map[this.cell(x) + this.cell(z) * this.n] > 0 && !(this.hit(x, z, 0, 0, 0) && this.deep > 0); }
  // does something half so wide and half so long run into a wall here?
  hit(x: number, z: number, yaw: number, wide: number, long: number): boolean {
    const id = this.map[this.cell(x) + this.cell(z) * this.n]; if (!id) return false;
    const b = this.list[id - 1], X = x - b.x, Z = z - b.z, fx = Math.sin(yaw), fz = Math.cos(yaw), more = long - wide; this.kind = b.kind;
    if (b.round) { const r = Math.sqrt(X * X + Z * Z) || 0.01, R = b.w + wide + (more ? more * Math.abs((X * fx + Z * fz) / r) : 0); this.deep = b.w - r; if (r >= R) return false; this.dx = (X / r) * (R - r); this.dz = (Z / r) * (R - r); return true; }
    const u = X * b.c - Z * b.s, v = X * b.s + Z * b.c, q = Math.max(0, Math.min(1, (this.deep = Math.min(b.w - Math.abs(u), b.l - Math.abs(v))))), pu = b.w + wide + more * Math.max(q, Math.abs(fx * b.c - fz * b.s)) - Math.abs(u), pv = b.l + wide + more * Math.max(q, Math.abs(fx * b.s + fz * b.c)) - Math.abs(v); if (pu <= 0 || pv <= 0) return false; // far inside, turning round makes no difference
    const du = pu < pv ? (u < 0 ? -pu : pu) : 0, dv = pu < pv ? 0 : v < 0 ? -pv : pv; this.dx = du * b.c + dv * b.s; this.dz = dv * b.c - du * b.s; return true;
  }
}
