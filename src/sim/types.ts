// shapes shared by the battle, the scenarios and the screens.

// ---------- soldiers
export type Kind = 'foot' | 'horse' | 'elephant' | 'crew' | 'tank';
export interface Weapon {
  set: string;          // motion set, see src/game/motions.ts
  reach: number;        // metres
  dmg: number;          // out of 100
  pen: number;          // share of armour ignored
  cyc: number;          // seconds between blows
  brace?: boolean;      // can be set against horses
}
export type ShotKind = 'arrow' | 'bolt' | 'javelin' | 'stone' | 'ball' | 'bullet' | 'auto';
export interface Missile {
  kind: ShotKind;
  range: number;
  speed: number;        // metres a second
  spread: number;       // radians, one standard deviation
  dmg: number;
  pen: number;
  reload: number;       // seconds
  ammo: number;
  moving?: boolean;     // can shoot on the move
  close?: number;       // javelins and pistols: only thrown this near
  bite?: number;        // share of hits on a shield that go through it
}
export interface Troop {
  name: string;
  looks: string[];
  officer?: string;     // look of the man in charge, in units without a named leader
  horse?: string;       // tack model
  coat?: number[];      // horse colours
  cloth?: number[];     // colours for the saddle cloths or housings, one of them for each horse
  tint?: number[];      // clothing colours handed out at random
  kind: Kind;
  hp: number;
  armour: number;       // 0..1
  shield: number;       // chance to stop a frontal blow
  cover?: number;       // chance the shield stops a missile from the front
  skill: number;        // 0..1
  nerve: number;        // 0..100, starting morale
  walk: number;
  run: number;
  jog?: number;                    // pace of a charge along a drawn path, for people who ran to battle
  mass: number;
  file: number;         // spacing side to side
  rank: number;         // spacing front to back
  ranks: number;        // usual depth
  loose?: number;       // how far a man will step out of line to fight
  melee: Weapon;
  side?: Weapon;        // second weapon once the first is thrown, broken or useless
  shot?: Missile;
  gun?: string;         // artillery piece served by the crew
  main?: string;        // a tank's main gun
  crew?: [string, 'drive' | 'bow' | 'spear'][]; // who sits on an elephant
  fear?: number;        // shakes nearby enemies, horses most
  low?: number;         // when halted: 1 mostly kneels, 2 mostly lies down, 3 serves a machine gun
}

// ---------- orders
export type Order = 'hold' | 'advance' | 'charge' | 'skirmish';
export type Shape = 'line' | 'deep' | 'loose' | 'square' | 'wedge' | 'wall';
export type When =
  | { on: 'start' }
  | { on: 'time'; t: number }
  | { on: 'near'; d: number }                        // an enemy comes this close
  | { on: 'unit'; id: string; what: 'fights' | 'breaks' | 'moves' | 'arrives' };
export interface Orders {
  do: Order;
  when: When;
  path: [number, number][];
  shape: Shape;
  hold?: number;        // hold fire until the enemy is this close
}

export interface UnitSpec {
  id: string;
  name: string;
  troop: string;
  men: number;
  x: number; z: number; face: number;                // face in degrees, 0 looks towards +z
  files?: number;
  orders?: Partial<Orders>;
  leader?: { name: string; look: string; horse?: string };
  fixed?: boolean;      // player may not move it
  arrive?: number;      // comes onto the field after this many seconds
  note?: string;
  ai?: Script[];
  hidden?: boolean;     // not shown to the player during setup
  shapes?: Shape[];
  limit?: [number, number][]; // own placement area
}
// what an ai unit does, checked in turn. later lines win once their condition is met
export interface Script { when: When; do: Order; path?: [number, number][]; shape?: Shape; face?: number; side?: number }

export interface SideSpec { name: string; short: string; color: string; units: UnitSpec[]; ally?: number }

// ---------- ground
export type GroundKind = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;
export const G = { open: 0, wood: 1, deep: 2, shallow: 3, mud: 4, road: 5, block: 6, trench: 7, ditch: 8, stakes: 9, ice: 10, rough: 11 } as const;

// ---------- goals
export type Goal =
  | { kind: 'rout'; share: number }                                  // break this share of the enemy
  | { kind: 'hold'; zone: [number, number, number]; t: number }      // keep a circle until the time is up
  | { kind: 'take'; zone: [number, number, number]; t: number }      // hold a circle for ten seconds before the time is up
  | { kind: 'kill'; unit: string; flight?: boolean }                  // flight: running away counts too
  | { kind: 'exit'; edge: 'n' | 's' | 'e' | 'w'; share: number }     // get this share of the army off an edge
  | { kind: 'last'; t: number; keep?: number };                      // still be fighting when the time is up, with this share of the army (a tenth)
export type Rule =
  | { kind: 'keep'; unit: string }                                    // lose at once if this unit is destroyed
  | { kind: 'bar'; edge: 'n' | 's' | 'e' | 'w'; share: number };     // or if this share of the enemy walks off this edge
