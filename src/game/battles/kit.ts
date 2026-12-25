// shorthand for writing battles.
import type { Order, Script, UnitSpec, When } from '../../sim/types.ts';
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
