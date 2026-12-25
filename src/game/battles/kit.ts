// shorthand for writing battles.
import type { Order, Script, UnitSpec, When } from '../../sim/types.ts';
import type { Paint } from '../../world/field.ts';
import type { Plan } from '../battle.ts';

type P = [number, number];
export const start: When = { on: 'start' };
export const at = (t: number): When => ({ on: 'time', t });
export const near = (d: number): When => ({ on: 'near', d });
export const once = (id: string, what: 'fights' | 'breaks' | 'moves' | 'arrives'): When => ({ on: 'unit', id, what });
type Act = Script & { path: P[] };
const act = (o: Order) => (when: When = start, ...path: P[]): Act => ({ do: o, when, path });
export const hold = act('hold'), advance = act('advance'), charge = act('charge'), skirmish = act('skirmish');
// a unit on the near side, facing away from the camera
export const mine = (id: string, name: string, troop: string, men: number, x: number, z: number, files: number, o: Partial<UnitSpec> = {}): UnitSpec => ({ id, name, troop, men, x, z, face: 0, files, ...o });
// and one on the far side, facing it
export const theirs = (id: string, name: string, troop: string, men: number, x: number, z: number, files: number, ...ai: (Script | Partial<UnitSpec>)[]): UnitSpec => { const s = ai.filter((a): a is Script => 'when' in a), o = Object.assign({}, ...ai.filter(a => !('when' in a))) as Partial<UnitSpec>; return { id, name, troop, men, x, z, face: 180, files, ...o, ai: s.length ? s : undefined }; };
// one line of a plan: orders, then where to stand
export const plan = (orders?: Act | null, x?: number, z?: number, files?: number, face?: number): Plan[string] => { const p: Plan[string] = {}; if (orders) p.orders = { do: orders.do, when: orders.when, path: orders.path, ...(orders.shape ? { shape: orders.shape } : {}) }; if (x !== undefined) p.x = x; if (z !== undefined) p.z = z; if (files !== undefined) p.files = files; if (face !== undefined) p.face = face; return p; };
export const shaped = <T extends Act>(a: T, shape: Script['shape']): T => ({ ...a, shape });
// scenery in bulk: [x, z, turn] and [x, z, turn, width, length, height]
export const props = (kind: string, ...at: [number, number, number?][]): Paint[] => at.map(([x, z, rot], i) => ({ t: 'prop', at: [x, z], kind, rot: rot ?? ((i * 47) % 80) - 40 }));
export const houses = (style: string, ...at: [number, number, number?, number?, number?, number?][]): Paint[] => at.map(([x, z, rot = 0, w = 6, l = 9, h = 2.7]) => ({ t: 'house', at: [x, z], w, l, h, rot, style }));
const dice = (k: number) => () => (k = (k * 16807) % 2147483647) / 2147483647, round1 = (v: number) => Math.round(v * 10) / 10;
// n things strewn over a box, always the same ones
export const strewn = (kind: string, seed: number, n: number, [x0, z0, x1, z1]: [number, number, number, number]): Paint[] => { const r = dice(seed); return Array.from({ length: n }, () => ({ t: 'prop', at: [round1(x0 + r() * (x1 - x0)), round1(z0 + r() * (z1 - z0))], kind, rot: Math.round(r() * 360) })); };
export const shells = (seed: number, n: number, [x0, z0, x1, z1]: [number, number, number, number], big = 3.4): Paint => { const r = dice(seed); return { t: 'craters', at: Array.from({ length: n }, () => [round1(x0 + r() * (x1 - x0)), round1(z0 + r() * (z1 - z0)), round1(big * (0.4 + r() * 0.6))]) }; };
