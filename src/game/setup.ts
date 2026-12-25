// turns a written battle, the side being played and the player's plan into something the sim can run.
import { Ground } from '../sim/ground.ts';
import { Sim, type Setup } from '../sim/sim.ts';
import type { SideSpec, UnitSpec } from '../sim/types.ts';
import { buildField, type Field, type Land, onDeck } from '../world/field.ts';
import type { Battle, Plan } from './battle.ts';
import { GUNS } from './guns.ts';
import ODDS from './odds.json' with { type: 'json' };
import { TROOPS } from './troops.ts';

export const applyPlan = (u: UnitSpec, p?: Plan[string]): UnitSpec => (p ? { ...u, ...p, orders: { ...u.orders, ...p.orders } } : u);
// the player's side always comes first
export const order = (b: Battle, me: number) => [me, ...b.sides.map((_, i) => i).filter(i => i !== me)];
export function sidesFor(b: Battle, me: number, plan: Plan): SideSpec[] {
  const seat = order(b, me), turn = (u: UnitSpec): UnitSpec => (u.ai?.some(s => s.side !== undefined) ? { ...u, ai: u.ai.map(s => (s.side === undefined ? s : { ...s, side: seat.indexOf(s.side) })) } : u); // a traitor's new side has to follow the seating
  return seat.map((i, k) => { const s = b.sides[i], start = s.play?.start ?? {}; if (k) { const best = s.play?.past ?? s.play?.best ?? {}; return { ...s, units: s.units.map(u => (u.ai ? turn(u) : applyPlan(applyPlan(u, start[u.id]), best[u.id]))) }; } // left to itself a side does what it really did
    return { ...s, units: s.units.map(u => { const q = applyPlan(applyPlan(u, start[u.id]), plan[u.id]); return u.fixed ? turn(q) : { ...q, ai: undefined }; }) }; });
}
export const groundOf = (f: Field) => { // the sim only needs the playable square out of the wider height map
  const step = f.span / (f.n - 1), n = Math.round(f.size / step) + 1, h = new Float32Array(n * n), s = f.size / (n - 1); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = Math.min(f.n - 1.001, (i * s - f.size / 2 + f.span / 2) / step), z = Math.min(f.n - 1.001, (j * s - f.size / 2 + f.span / 2) / step), a = x | 0, b = z | 0, u = x - a, v = z - b, p = a + b * f.n; h[i + j * n] = (f.h[p] * (1 - u) + f.h[p + 1] * u) * (1 - v) + (f.h[p + f.n] * (1 - u) + f.h[p + f.n + 1] * u) * v; if (f.bridges.length) h[i + j * n] = Math.max(h[i + j * n], onDeck(f.bridges, i * s - f.size / 2, j * s - f.size / 2)); } return new Ground({ size: f.size, n, h, kn: f.kn, kind: f.kind, boats: f.props.filter(p => p.kind === 'lcvp' || p.kind === 'boat').map(p => [p.x, p.z, p.rot + Math.PI / 2]) }); };
export function setupFor(b: Battle, me: number, plan: Plan, ground: Ground, seed: number, odds = (ODDS as Record<string, number>)[b.id + ':' + me] ?? 1): Setup {
  const o = order(b, me), play = b.sides[me].play!; return { seed, ground, odds, troops: TROOPS, guns: GUNS, sides: sidesFor(b, me, plan), goal: play.goal, rules: play.rules, time: play.time, hostile: b.hostile ? o.map(i => o.map(j => b.hostile![i][j])) : undefined };
}
export const fieldOf = (b: Battle, land: Land | null) => buildField(b.field, land, hash(b.id));
export const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
export const newSim = (b: Battle, me: number, plan: Plan, ground: Ground, seed: number, odds?: number) => new Sim(setupFor(b, me, plan, ground, seed, odds));
export const seedOf = (b: Battle, me: number) => hash(b.id + ':' + me) & 0x7fffffff;
