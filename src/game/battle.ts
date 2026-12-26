// how a battle is written down.
import type { FieldSpec } from '../world/field.ts';
import type { Goal, Orders, Rule, SideSpec, UnitSpec } from '../sim/types.ts';

export type Plan = Record<string, Partial<Pick<UnitSpec, 'x' | 'z' | 'face' | 'files'>> & { orders?: Partial<Orders> }>;
export interface Play {
  who: string;                 // "Miltiades and the Athenians"
  goal: Goal; rules?: Rule[]; time: number;
  task: string;                // the goal in one line
  brief: string;               // what the player walks into
  tip: string;                 // shown after a few defeats
  zone: [number, number, number, number][]; // where units may stand: x0, z0, x1, z1
  start?: Plan;                // how the army stands when the player first sees it
  best?: Plan;                 // how it was really won, used for testing and the replay
  past?: Plan;                 // the same before any tuning, which the other side keeps to
}
export interface BattleSide extends SideSpec { play?: Play; flag: string; banners?: Record<string, string>; music?: string } // banners: units with colours of their own
export interface Battle {
  id: string; name: string; date: string; day?: [number, number]; year: number; place: string;
  men: number;                 // soldiers each figure stands for
  field: FieldSpec; sides: BattleSide[]; hostile?: boolean[][];
  after: string;               // what really happened
  numbers: string;             // how many fought and fell
  era: string;
}
