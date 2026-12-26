// the battle itself. every soldier is simulated on their own: they keep their place in the ranks,
// pick opponents, tire, get frightened and run. thirty steps a second, fully repeatable from the seed.
import { atan2, clamp, cos, len, mix, PI, Rng, sin, TAU, turnTo, wrap } from './math.ts';
import { COVER, Ground } from './ground.ts';
import { G, type Goal, type Order, type Orders, type Rule, type Script, type Shape, type SideSpec, type Troop, type UnitSpec, type Weapon, type When } from './types.ts';
import { posts } from './crew.ts';

export const HZ = 30, DT = 1 / HZ;
export const S = { form: 0, fight: 1, flee: 2, down: 3, dead: 4, gone: 5, stray: 6, wait: 7 } as const;
export const A = { none: 0, ready: 1, hit1: 2, hit2: 3, hit3: 4, block: 5, draw: 6, aim: 7, fire: 8, load: 9, cheer: 10, flee: 11, down: 12, up: 13, brace: 14, throw: 15, rear: 16 } as const;
export const E = { death: 1, arrow: 2, stick: 3, shot: 4, blood: 5, clang: 6, gun: 7, bounce: 8, boom: 9, unit: 10, crash: 11, splash: 12, tank: 13, flat: 14 } as const;
export const U = { breaks: 1, rallies: 2, fights: 3, gone: 4, arrives: 5, leader: 6, moves: 7, volley: 8 } as const;
export const ESTRIDE = 9, SNAP = 7, USTATE = 15, GSTATE = 7;
export const PROJ = { arrow: 0, bolt: 1, javelin: 2, stone: 3, ball: 4, shell: 5 } as const;

export interface GunType { name: string; ball: number; can: number; reload: number; range: number; canister: number; shell?: boolean; crew: number; bolt?: boolean; spread: number; rapid?: number; speed?: number; lob?: boolean; min?: number; quiet?: boolean; breech?: boolean; nose?: number /* how far the muzzle is ahead of the axle */ }
export interface Setup {
  seed: number; ground: Ground; troops: Record<string, Troop>; guns: Record<string, GunType>; sides: SideSpec[]; goal: Goal; rules?: Rule[]; time: number;
  hostile?: boolean[][];                     // who fights whom, defaults to everyone else
  odds?: number;                             // how much harder the player's army hits and holds than history alone would have it
  start?: (sim: Sim) => void; tick?: (sim: Sim, t: number) => void;
}

export class Unit {
  i = 0; side = 0; spec: UnitSpec; T: Troop; w: Weapon;
  first = 0; n0 = 0; alive = 0; ready = 0; fleeing = 0; kills = 0; lost = 0;
  ax = 0; az = 0; face = 0; vx = 0; vz = 0; speed = 0; snugged = false; snug = new Float32Array(0);
  files = 1; shape: Shape = 'line'; owner: Int32Array = new Int32Array(0); ox: Float32Array = new Float32Array(0); oz: Float32Array = new Float32Array(0); of: Float32Array = new Float32Array(0); behind: Int32Array = new Int32Array(0);
  order: Order = 'hold'; path: [number, number][] = []; leg = 0; when: When = { on: 'start' }; begun = false; arrived = false; script: Script[] = []; holdFire = 0; boats = 0; // boats: how many it is still climbing out of
  mor = 60; mor0 = 60; shock = 0; seen = 0; broken = false; brokeAt = -1; rallied = false;
  contact = 0; lag = 0; cx = 0; cz = 0; rad = 5; hw = 5; hd = 2; // hw, hd: half the width and depth it really covers
  front = 0; ammo = 0;
  tgt = -1; aimx = 0; aimz = 0; near = 1e9; nearU = -1; foughtAt = -1e9; pull = -1; turned = -1e9; dressed = 0; deadSince = 0;
  route: [number, number][] = []; routeT = -1e9; rtx = 0; rtz = 0; pace = 0; charging = false; wide = 0; narrowT = -1e9;
  vol = 0; volT = 0; smoke = 0; flankHits = 0; leader = -1; home = 0; guns: number[] = []; mark = -1; fightT = 0; shots = 0; brace = false; halted = true; stuck = 0;
  shown = false; // has moved or fired, so everyone knows where it is
  constructor(spec: UnitSpec, T: Troop) { this.spec = spec; this.T = T; this.w = T.melee; }
  get up() { return !this.broken && this.alive > 0; }
}

export interface Gun { x: number; z: number; yaw: number; type: string; unit: number; load: number; full: number; /* how long this loading takes */ fired: number; crew: number[]; live: boolean; hx: number; hz: number; burst: number; heat: number; ax: number; az: number }

const CELL = 2;
const PACE = 1.5; // men spend more time watching for an opening than striking

export class Sim {
  tick = 0; rng: Rng; g: Ground; units: Unit[] = []; n = 0; sides: number; hostile: boolean[][]; guns: Gun[] = []; ev: number[] = []; done = 0; reason = ''; progress = 0; held = 0; men0: number[] = []; exited: number[] = [];
  x!: Float32Array; z!: Float32Array; vx!: Float32Array; vz!: Float32Array; kx!: Float32Array; kz!: Float32Array; yaw!: Float32Array; hp!: Float32Array; hhp!: Float32Array; sta!: Float32Array; un!: Uint16Array; sd!: Uint8Array; st!: Uint8Array; act!: Uint8Array; actT!: Int32Array; until!: Int32Array; cd!: Float32Array; tg!: Int32Array; hitAt!: Int32Array; slot!: Int32Array; ammo!: Int16Array; nerve!: Float32Array; mounted!: Uint8Array; rel!: Float32Array; foes!: Uint8Array; wpn!: Uint8Array; low!: Uint8Array; laid!: Uint8Array; might: number[] = []; gunOf!: Int16Array; jx!: Float32Array; jz!: Float32Array; aim!: Float32Array; r!: Float32Array; half!: Float32Array; im!: Float32Array;
  private head!: Int32Array; private next!: Int32Array; private at!: Int32Array; private rest!: Int32Array; private who!: Uint8Array; private foesOf: number[] = []; private gw: number; private gh: number;
  // things in the air
  pn = 0; px = new Float32Array(4096); py = new Float32Array(4096); pz = new Float32Array(4096); pvx = new Float32Array(4096); pvy = new Float32Array(4096); pvz = new Float32Array(4096); pk = new Uint8Array(4096); pd = new Float32Array(4096); pp = new Float32Array(4096); ps = new Uint8Array(4096); pid = new Int32Array(4096); page = new Float32Array(4096); pu = new Uint16Array(4096); private pseq = 0;

  constructor(public setup: Setup) {
    this.rng = new Rng(setup.seed); this.g = setup.ground.own(); this.sides = setup.sides.length; this.gw = Math.ceil(this.g.size / CELL) + 2; this.gh = this.gw;
    this.hostile = setup.hostile ?? setup.sides.map((a, i) => setup.sides.map((b, j) => i !== j && (a.ally === undefined || a.ally !== b.ally)));
    const od = setup.odds ?? 1; this.might = setup.sides.map((_, i) => (this.hostile[0][i] ? 1 : od));
    let n = 0; for (const s of setup.sides) for (const u of s.units) n += u.men + (u.leader ? 1 : 0); this.n = n; this.alloc(n);
    let k = 0;
    setup.sides.forEach((s, si) => { this.exited.push(0); let men = 0; for (const spec of s.units) { const T = setup.troops[spec.troop]; if (!T) throw new Error('no troop ' + spec.troop); const u = new Unit(spec, T); u.i = this.units.length; u.side = si; u.first = k; u.n0 = spec.men + (spec.leader ? 1 : 0); k += u.n0; men += u.n0; this.units.push(u); this.raise(u); } this.men0.push(men); });
    // home is the side of the field each army runs back to
    for (const u of this.units) { let ex = 0, ez = 0, en = 0; for (const o of this.units) if (this.hostile[u.side][o.side] && !o.spec.arrive) { ex += o.ax * o.n0; ez += o.az * o.n0; en += o.n0; } let mx = 0, mz = 0, mn = 0; for (const o of this.units) if (o.side === u.side && !o.spec.arrive) { mx += o.ax * o.n0; mz += o.az * o.n0; mn += o.n0; } u.home = en && mn ? atan2(mx / mn - ex / en, mz / mn - ez / en) : u.face + PI; }
    setup.start?.(this); this.grid(); for (const u of this.units) this.survey(u);
  }

  private alloc(n: number) {
    for (const k of ['x', 'z', 'vx', 'vz', 'kx', 'kz', 'yaw', 'hp', 'hhp', 'sta', 'cd', 'nerve', 'rel', 'jx', 'jz', 'aim', 'r', 'half', 'im'] as const) this[k] = new Float32Array(n);
    this.un = new Uint16Array(n); for (const k of ['sd', 'st', 'act', 'mounted', 'foes', 'wpn', 'low', 'laid'] as const) this[k] = new Uint8Array(n);
    for (const k of ['actT', 'until', 'tg', 'hitAt', 'slot'] as const) this[k] = new Int32Array(n).fill(-1); this.ammo = new Int16Array(n); this.gunOf = new Int16Array(n).fill(-1);
    this.head = new Int32Array(this.gw * this.gh); this.rest = new Int32Array(this.gw * this.gh); this.who = new Uint8Array(this.gw * this.gh); this.next = new Int32Array(n); this.at = new Int32Array(n).fill(-1);
  }

  // ---------- raising a unit
  private raise(u: Unit) {
    const { spec: s, T } = u, o: Partial<Orders> = s.orders ?? {}, R = this.rng; u.ax = s.x; u.az = s.z; u.face = (s.face * PI) / 180; u.mor = u.mor0 = T.nerve; u.shape = o.shape ?? 'line'; u.order = o.do ?? 'hold'; u.path = o.path ?? []; u.when = o.when ?? { on: 'start' }; u.holdFire = o.hold ?? 0; u.script = [...(s.ai ?? [])];
    u.files = Math.max(1, Math.min(s.files ?? Math.ceil(u.n0 / T.ranks), u.n0)); u.wide = u.files; u.alive = u.ready = u.n0; u.leader = s.leader ? u.first : -1;
    this.shapeUp(u);
    for (let q = 0; q < u.n0; q++) {
      const i = u.first + q; u.owner[q] = i; this.slot[i] = q; this.un[i] = u.i; this.sd[i] = u.side; this.hp[i] = T.hp * R.range(0.9, 1.1) * (i === u.leader ? 2.6 : 1); this.hhp[i] = T.kind === 'horse' ? 150 : 0; this.mounted[i] = T.kind === 'horse' ? 1 : 0; this.sta[i] = 1; this.rel[i] = T.kind === 'tank' ? 0 : u.face; this.ammo[i] = T.shot?.ammo ?? 0; this.nerve[i] = R.range(16, 36); this.cd[i] = R.range(0, 1); this.jx[i] = R.gauss() * 0.07; this.jz[i] = R.gauss() * 0.1; this.body(i, T.kind);
    }
    if (T.kind === 'foot') this.shelter(u);
    for (let q = 0; q < u.n0; q++) {
      const i = u.first + q, p = this.place(u, q); this.x[i] = p[0]; this.z[i] = p[1]; this.yaw[i] = u.face + u.of[q]; this.st[i] = s.arrive ? S.wait : S.form;
    }
    if (T.gun) { const G = this.setup.guns[T.gun], c = Math.max(1, Math.floor(u.n0 / G.crew)); for (let k = 0; k < c; k++) { const crew: number[] = []; for (let q = 0; q < G.crew; q++) { const i = u.first + k * G.crew + q; if (i < u.first + u.n0) { crew.push(i); this.gunOf[i] = this.guns.length; } } const lx = cos(u.face), lz = -sin(u.face), off = (k - (c - 1) / 2) * 9; this.guns.push({ x: u.ax + lx * off, z: u.az + lz * off, yaw: u.face, type: T.gun, unit: u.i, load: R.range(1, 4), full: G.reload, fired: -1e9, crew, live: true, hx: off, hz: 0, burst: 0, heat: 0, ax: 0, az: 0 }); u.guns.push(this.guns.length - 1); } this.serve(u, true); }
    u.cx = u.ax; u.cz = u.az; u.ammo = T.shot ? T.shot.ammo * u.n0 : 0; if (T.low) this.stoop(u, true);
  }
  private body(i: number, kind: string) { const big = kind === 'elephant', horse = kind === 'horse', tank = kind === 'tank'; this.r[i] = tank ? 1.5 : big ? 0.95 : horse ? 0.42 : 0.28; this.half[i] = tank ? 1.6 : big ? 1.1 : horse ? 0.72 : 0; this.im[i] = tank ? 0.0005 : big ? 0.012 : horse ? 0.18 : 1 / clamp(this.units[this.un[i]]?.T.mass ?? 80, 50, 120) * 80; }

  // ---------- formations. slots are laid out front rank first
  shapeUp(u: Unit) {
    const T = u.T, n = u.n0, loose = u.shape === 'loose' ? 2.1 : u.shape === 'wall' ? 0.86 : 1, sf = T.file * loose, sr = T.rank * (u.shape === 'loose' ? 1.7 : u.shape === 'wall' ? 0.9 : 1);
    if (u.owner.length !== n) { u.owner = new Int32Array(n).fill(-1); u.ox = new Float32Array(n); u.oz = new Float32Array(n); u.of = new Float32Array(n); u.behind = new Int32Array(n).fill(-1); }
    const m = Math.max(1, u.alive || n); u.behind.fill(-1);
    if (u.shape === 'square') {
      const ranks = 3; let k = 0; const per = Math.ceil(m / ranks), side = Math.max(2, Math.ceil(per / 4));
      for (let r = 0; r < ranks; r++) { const h = (side * sf) / 2 + 0.6 - r * sr, c = r === ranks - 1 ? m - k : per; const ring = k; for (let q = 0; q < c && k < n; q++, k++) { const t = ((q + 0.5) / c) * 4, e = Math.min(3, Math.floor(t)), a = (t - e) * 2 - 1, ang = (e * PI) / 2; const x = a * h, z = h, s = sin(ang), co = cos(ang); u.ox[k] = x * co + z * s; u.oz[k] = z * co - x * s; u.of[k] = ang; if (r < ranks - 1 && ring + per + q < n) u.behind[k] = ring + per + q; } }
      for (; k < n; k++) { u.ox[k] = 0; u.oz[k] = 0; u.of[k] = 0; } return;
    }
    if (u.shape === 'wedge') { let k = 0; for (let r = 0; k < n; r++) { const c = Math.min(2 * r + 1, u.files); for (let q = 0; q < c && k < n; q++, k++) { u.ox[k] = (q - (c - 1) / 2) * sf * 1.05; u.oz[k] = -r * sr * 0.8; u.of[k] = 0; } } for (let k = 0; k < n; k++) { let b = -1, bd = 1e9; for (let j = k + 1; j < n; j++) { const dz = u.oz[k] - u.oz[j], dx = Math.abs(u.ox[k] - u.ox[j]); if (dz > 0.1 && dz < sr && dx + dz < bd) { bd = dx + dz; b = j; } } u.behind[k] = b; } return; }
    const f = Math.max(1, Math.min(u.files, m)); for (let k = 0; k < n; k++) { const r = Math.floor(k / f), c = Math.min(f, Math.max(1, m - r * f)), q = k - r * f; u.ox[k] = (q - (c - 1) / 2) * sf + (r & 1 && u.shape === 'loose' ? sf * 0.5 : 0); u.oz[k] = -r * sr; u.of[k] = 0; if (k + f < n) u.behind[k] = k + f; }
  }
  width(u: Unit) { return u.shape === 'square' ? Math.ceil(u.ready / 12) * u.T.file : u.files * u.T.file * (u.shape === 'loose' ? 2.1 : u.shape === 'wall' ? 0.86 : 1); }
  private place(u: Unit, k: number): [number, number] { const s = sin(u.face), c = cos(u.face), i = u.owner[k], j = u.shape === 'wall' ? 0.4 : 1; const ox = u.ox[k] + (i >= 0 ? this.jx[i] * j : 0), oz = u.oz[k] + (i >= 0 ? this.jz[i] * j : 0) + (u.snugged ? u.snug[k] : 0); return [u.ax + ox * c + oz * s, u.az - ox * s + oz * c]; }
  // hand out places again so nobody has to cross the unit
  dress(u: Unit) {
    const l: number[] = []; for (let i = u.first; i < u.first + u.n0; i++) if (this.st[i] === S.form || this.st[i] === S.fight || this.st[i] === S.down || (u.boats && this.st[i] === S.wait)) l.push(i); u.owner.fill(-1); u.alive = l.length + u.fleeing; const keep = u.alive; u.alive = l.length; this.shapeUp(u); u.alive = keep; const s = sin(u.face), c = cos(u.face), F = (i: number) => (this.x[i] - u.ax) * s + (this.z[i] - u.az) * c, L = (i: number) => (this.x[i] - u.ax) * c - (this.z[i] - u.az) * s;
    if (u.shape === 'square' || u.shape === 'wedge') { const free = new Set(l); for (let k = 0; k < l.length; k++) { const [px, pz] = this.place(u, k); let b = -1, bd = 1e9; for (const i of free) { const d = len(this.x[i] - px, this.z[i] - pz); if (d < bd) { bd = d; b = i; } } free.delete(b); u.owner[k] = b; this.slot[b] = k; } }
    else { const key = new Map(l.map(i => [i, F(i)])); l.sort((a, b) => key.get(b)! - key.get(a)! || a - b); const f = Math.max(1, Math.min(u.files, l.length)); for (let r = 0; r * f < l.length; r++) { const row = l.slice(r * f, (r + 1) * f).sort((a, b) => L(a) - L(b) || a - b); row.forEach((i, q) => { u.owner[r * f + q] = i; this.slot[i] = r * f + q; }); } }
    u.deadSince = 0; u.dressed = this.tick; u.snugged = false;
  }
  private leave(i: number) { // someone dropped out: the file closes up
    const u = this.units[this.un[i]]; let k = this.slot[i]; if (k < 0) return; this.slot[i] = -1; u.owner[k] = -1; let b = u.behind[k]; while (b >= 0) { const j = u.owner[b]; if (j >= 0) { u.owner[k] = j; this.slot[j] = k; u.owner[b] = -1; k = b; } b = u.behind[b]; }
  }

  // ---------- neighbours
  private cell(x: number, z: number) { const h = this.g.size / 2; return clamp(((x + h) / CELL) | 0, 0, this.gw - 1) + clamp(((z + h) / CELL) | 0, 0, this.gh - 1) * this.gw; }
  // every cell holds a list of the men in it, lowest number first, and which sides they are from
  private grid() { this.head.fill(-1); this.who.fill(0); const { st, x, z, head, next, who, at, sd } = this; for (let i = this.n - 1; i >= 0; i--) { const s = st[i]; at[i] = -1; if (s === S.dead || s === S.gone || s === S.wait) continue; const c = this.cell(x[i], z[i]); next[i] = head[c]; head[c] = i; at[i] = c; who[c] |= 1 << sd[i]; } for (let a = 0; a < this.sides; a++) { let m = 0; for (let b = 0; b < this.sides; b++) if (this.hostile[a][b]) m |= 1 << b; this.foesOf[a] = m; } }
  // closest worthwhile enemy, or -1
  private foe(i: number, R: number, front: boolean): number {
    const { x, z, st, sd, head, next, gw, foes, who } = this, X = x[i], Z = z[i], H = this.hostile[sd[i]], M = this.foesOf[sd[i]], h = this.g.size / 2, c = Math.ceil(R / CELL), ci = clamp(((X + h) / CELL) | 0, 0, gw - 1), cj = clamp(((Z + h) / CELL) | 0, 0, this.gh - 1); let best = -1, bd = R * R * 1.4; const s = sin(this.yaw[i]), co = cos(this.yaw[i]);
    for (let b = Math.max(0, cj - c); b <= Math.min(this.gh - 1, cj + c); b++) for (let a = Math.max(0, ci - c), e = Math.min(gw - 1, ci + c); a <= e; a++) if (who[a + b * gw] & M) for (let j = head[a + b * gw]; j >= 0; j = next[j]) {
      if (!H[sd[j]] || st[j] > S.down) continue; const dx = x[j] - X, dz = z[j] - Z; let d = dx * dx + dz * dz; if (d > R * R) continue; d += Math.min(foes[j], 4) * 1.1; if (front && dx * s + dz * co < 0) d = d * 1.8 + 1; if (j === this.tg[i]) d *= 0.65; if (st[j] === S.down) d += 2; if (d < bd) { bd = d; best = j; } }
    return best;
  }

  emit(t: number, a = 0, b = 0, c = 0, d = 0, e = 0, f = 0, g = 0, h = 0) { this.ev.push(t, a, b, c, d, e, f, g, h); }
  private does(i: number, a: number) { this.act[i] = a; this.actT[i] = this.tick; }

  // ---------- one step
  step() {
    if (this.done && this.tick > this.done + 70 * HZ) return; if (this.done) { const t = this.tick - this.done; if (t === HZ) this.settle(); if (t > 2.5 * HZ && t < 6 * HZ) for (let i = t % 97; i < this.n; i += 97) if (this.act[i] >= A.draw && this.act[i] <= A.load) this.does(i, A.none); } this.tick++; this.grid(); this.foes.fill(0); for (let i = 0; i < this.n; i++) if (this.st[i] === S.fight && this.tg[i] >= 0) this.foes[this.tg[i]]++;
    for (const u of this.units) { if (u.spec.arrive) { const t = this.tick - u.spec.arrive * HZ; if (t === -20 || (this.tick === 1 && t > -20)) this.board(u); if (t >= 0 && this.st[u.first] === S.wait) this.arrive(u); if (t >= 0 && u.boats) this.unload(u, t); } if (u.alive <= 0) continue; if ((this.tick + u.i) % 6 === 0) this.survey(u); if ((this.tick + u.i) % 6 === 3) { this.command(u); this.spirit(u); if (u.T.low) this.stoop(u); if (u.T.kind === 'foot') this.shelter(u); } this.march(u); if (u.T.gun) this.serve(u, false); else if (u.T.kind === 'tank') this.tanks(u); else if (u.T.shot) this.volley(u); }
    for (let i = 0; i < this.n; i++) if (this.st[i] < S.dead || this.st[i] === S.stray) this.soldier(i);
    this.collide(); this.fly(); this.setup.tick?.(this, this.tick * DT); if (this.tick % 15 === 0) this.judge();
  }
  // men told to hold near a wall or a trench line up behind it or climb in
  shelter(u: Unit) {
    if (u.order !== 'hold' || u.speed > 0.3 || u.broken || u.shape === 'square' || u.shape === 'wedge' || u.contact > 0.2) { u.snugged = false; return; } if (u.snugged) return;
    const n = u.owner.length, s = sin(u.face), c = cos(u.face), f = Math.max(1, u.files); if (u.snug.length !== n) u.snug = new Float32Array(n); u.snug.fill(0); let any = false;
    for (let k = 0; k < n; k++) {
      const r = Math.floor(k / f), back = r * u.T.rank, X = u.ax + u.ox[k] * c + (u.oz[k] + back) * s, Z = u.az - u.ox[k] * s + (u.oz[k] + back) * c, at = (d: number) => this.g.k(X + s * d, Z + c * d); // where this file's front man would stand
      let wall = 99, lo = 99, hi = 99; for (let d = 0; d <= 6; d += 0.25) { if (at(d) === G.ditch) { wall = d; break; } if (d <= 4 && at(-d) === G.ditch) { wall = -d; break; } }
      if (wall < 90) { u.snug[k] = wall - 1 - r * 0.85 + back; any = true; continue; }
      for (let d = 0; d <= 5 && hi > 90; d += 0.25) for (const q of [d, -d]) if (at(q) === G.trench) { lo = hi = q; while (at(hi + 0.2) === G.trench) hi += 0.2; while (at(lo - 0.2) === G.trench) lo -= 0.2; break; }
      if (hi < 90) { u.snug[k] = Math.max(lo + 0.5, hi - 0.6 - r * 1.1) + back; any = true; }
    }
    u.snugged = any;
  }
  // riflemen of the last hundred years get down when they stop
  // early: how they wait before the battle, for the picture only
  private stoop(u: Unit, early = false) {
    const L = u.T.low!, still = u.speed < 0.3 && !u.broken && u.contact < 0.15, crew = L === 3 ? this.setup.guns[u.T.gun!].crew : 1;
    for (let i = u.first; i < u.first + u.n0; i++) {
      let w = 0; if (still && (early || this.st[i] === S.form) && len(this.vx[i], this.vz[i]) < 0.4 && this.act[i] !== A.cheer) { const h = (i * 61) % 100; w = L === 3 ? [3, 1, 2, 2, 2][(i - u.first) % crew % 5] : this.g.k(this.x[i], this.z[i]) === G.trench ? 0 : L === 2 ? (h < 64 ? 2 : h < 88 ? 1 : 0) : h < 72 ? 1 : 0; }
      if (early) this.laid[i] = w; else if (!w) this.low[i] = this.laid[i] = 0; else if (this.low[i] !== w && (L === 3 || this.rng.chance(0.3))) this.low[i] = w;
    }
  }
  private arrive(u: Unit) { u.when = u.when ?? { on: 'start' }; for (let q = 0; q < (u.boats || u.n0); q++) { const i = u.first + q; this.st[i] = S.form; this.laid[i] = 0; } this.emit(E.unit, u.i, U.arrives); this.dress(u); }
  // people who come by water wait at the bows of the nearest boats and run out one after the other
  private board(u: Unit) {
    if (u.T.kind !== 'foot') return; const B = this.g.boats.map(b => ({ b, d: len(b[0] - u.cx, b[1] - u.cz) })).filter(q => q.d < 45).sort((a, b) => a.d - b.d).slice(0, 3); u.boats = B.length;
    if (B.length) for (let q = 0; q < u.n0; q++) { const i = u.first + q, [x, z, a] = B[q % B.length].b, w = Math.floor(q / B.length) % 2 ? 0.6 : -0.6; this.x[i] = x + sin(a) * 8 + cos(a) * w; this.z[i] = z + cos(a) * 8 - sin(a) * w; this.yaw[i] = a; this.vx[i] = sin(a) * 2; this.vz[i] = cos(a) * 2; }
  }
  private unload(u: Unit, t: number) { const out = Math.min(u.n0, (1 + Math.floor(t / (HZ * 0.3))) * u.boats); for (let q = 0; q < out; q++) { const i = u.first + q; if (this.st[i] === S.wait) this.st[i] = S.form; } if (out >= u.n0) { u.boats = 0; this.dress(u); } }

  // where the unit is, how tidy it is, who is close
  private survey(u: Unit) {
    let sx = 0, sz = 0, n = 0, lag = 0, m = 0, fight = 0, fr = 0, front = 0, flee = 0, ammo = 0, down = 0, aboard = 0; const { st, x, z } = this; if (st[u.first] === S.wait) return;
    for (let i = u.first; i < u.first + u.n0; i++) { const s = st[i]; if (s === S.flee) { flee++; continue; } if (s === S.wait) aboard++; if (s >= S.dead) continue; sx += x[i]; sz += z[i]; n++; ammo += this.ammo[i]; if (s === S.down) down++; if (s === S.fight) fight++; if (s === S.form) { const [px, pz] = this.place(u, this.slot[i]); lag += Math.min(12, len(px - x[i], pz - z[i])); m++; } if (this.slot[i] >= 0 && this.slot[i] < u.files) { fr++; if (s === S.fight) front++; } }
    u.ready = n + aboard; u.fleeing = flee; u.alive = n + flee + aboard; u.ammo = ammo; if (!n) { u.contact = 0; if (!u.broken && !flee) return; return; }
    u.cx = sx / n; u.cz = sz / n; u.lag = m ? lag / m : 0; u.contact = Math.max(fr ? front / fr : 0, fight / n); let rad = 0, ll = 0, ff = 0; const sf = sin(u.face), cf = cos(u.face); for (let i = u.first; i < u.first + u.n0; i++) if (st[i] < S.flee) { const dx = x[i] - u.cx, dz = z[i] - u.cz, d = dx * dx + dz * dz, l = dx * cf - dz * sf, f = dx * sf + dz * cf; if (d > rad) rad = d; ll += l * l; ff += f * f; } u.rad = Math.sqrt(rad); u.hw = Math.min(u.rad, Math.sqrt(ll / n) * 1.73); u.hd = Math.min(u.rad, Math.sqrt(ff / n) * 1.73);
    if (u.contact > 0.08) { if (this.tick - u.foughtAt > HZ * 12) { this.emit(E.unit, u.i, U.fights); u.fightT = this.tick; } u.foughtAt = this.tick; }
    let bd = 1e9, bu = -1; for (const o of this.units) { if (!this.hostile[u.side][o.side] || o.alive <= 0 || st[o.first] === S.wait) continue; const g = this.gap(u, o), d = g + (o.broken ? 60 : 0) + (o.i === u.tgt ? -4 : 0); if (d < bd) { bd = d; bu = o.i; } } u.near = Math.max(0, bd); u.nearU = bu;
    if (u.deadSince > u.n0 * 0.1 && u.contact < 0.05 && this.tick - u.dressed > HZ * 4) this.dress(u);
  }

  // open ground between two units, treating each as a line with some depth
  gap(u: Unit, o: Unit): number {
    const a = cos(u.face) * u.hw, b = -sin(u.face) * u.hw, c = cos(o.face) * o.hw, d = -sin(o.face) * o.hw; let m = 1e9, nx = 0, nz = 1;
    const t = (px: number, pz: number, x0: number, z0: number, vx: number, vz: number) => { const q = clamp(((px - x0) * vx + (pz - z0) * vz) / (vx * vx + vz * vz || 1e-6), -1, 1), ex = x0 + vx * q - px, ez = z0 + vz * q - pz, l = len(ex, ez); if (l < m) { m = l; nx = ex / (l || 1); nz = ez / (l || 1); } };
    t(u.cx + a, u.cz + b, o.cx, o.cz, c, d); t(u.cx - a, u.cz - b, o.cx, o.cz, c, d); t(o.cx + c, o.cz + d, u.cx, u.cz, a, b); t(o.cx - c, o.cz - d, u.cx, u.cz, a, b); t(u.cx, u.cz, o.cx, o.cz, c, d); t(o.cx, o.cz, u.cx, u.cz, a, b);
    return Math.max(0, m - u.hd * Math.abs(nx * sin(u.face) + nz * cos(u.face)) - o.hd * Math.abs(nx * sin(o.face) + nz * cos(o.face)));
  }

  private met(u: Unit, w: When): boolean {
    const t = this.tick * DT; if (w.on === 'start') return true; if (w.on === 'time') return t >= w.t; if (w.on === 'near') return u.near <= w.d;
    const o = this.units.find(q => q.spec.id === w.id); if (!o) return true; if (w.what === 'fights') return o.foughtAt > 0; if (w.what === 'breaks') return o.broken || o.alive <= 0; if (w.what === 'moves') return o.begun; return o.arrived;
  }

  // ---------- what the unit is trying to do
  private command(u: Unit) {
    if (u.broken || u.ready <= 0 || this.st[u.first] === S.wait) return; const T = u.T;
    for (let k = 0; k < u.script.length; k++) { const s = u.script[k]; if (!s || !this.met(u, s.when)) continue; for (let q = 0; q <= k; q++) u.script[q] = null as never; u.order = s.do; u.path = s.path ?? []; u.leg = 0; u.when = { on: 'start' }; u.begun = false; u.arrived = false; u.tgt = -1; u.route = []; if (s.side !== undefined) this.defect(u, s.side); if (s.face !== undefined) { u.face = (s.face * PI) / 180; this.dress(u); } if (s.shape && s.shape !== u.shape) { u.shape = s.shape; this.dress(u); } }
    if (!u.begun) { if (!this.met(u, u.when)) { this.defend(u); return; } u.begun = true; if (u.order !== 'hold' || u.path.length) this.emit(E.unit, u.i, U.moves); }
    if (u.pull > this.tick) { u.tgt = -1; return; } if (T.gun) return;
    const horse = T.kind === 'horse' || T.kind === 'elephant', done = u.leg >= u.path.length; if (done && !u.arrived) u.arrived = true;
    if (T.kind === 'horse' && u.contact > 0.12 && u.fightT > u.pull && this.tick - u.fightT > HZ * 10 && u.order !== 'hold' && u.nearU >= 0) { const o = this.units[u.nearU], solid = !o.broken && o.T.kind !== 'horse' && o.ready > o.n0 * 0.4 && o.mor > 32; if (solid) { const d = len(u.cx - o.cx, u.cz - o.cz) || 1, lim = this.g.size / 2 - 10, bx = clamp(u.cx + ((u.cx - o.cx) / d) * 62, -lim, lim), bz = clamp(u.cz + ((u.cz - o.cz) / d) * 62, -lim, lim); u.pull = this.tick + HZ * 8; for (let i = u.first; i < u.first + u.n0; i++) if (this.st[i] === S.fight) { this.st[i] = S.form; this.tg[i] = -1; this.hitAt[i] = -1; this.does(i, A.none); } u.route = []; this.refront(u, atan2(bx - u.cx, bz - u.cz)); this.goto(u, bx, bz, T.run * 0.8); return; } }
    const shooter = !!T.shot && u.ammo > u.ready * 0.6 && !T.shot.close, reachR = shooter ? T.shot!.range : 0;
    if (u.order === 'hold') { if (!done) { this.goto(u, u.path[u.leg][0], u.path[u.leg][1], T.walk); return; } this.defend(u); return; }
    if (u.order === 'skirmish') { const o = u.nearU >= 0 ? this.units[u.nearU] : null; if (o && u.near < Math.max(14, reachR * 0.36) && !o.broken) { const d = len(u.cx - o.cx, u.cz - o.cz) || 1, bx = u.cx + ((u.cx - o.cx) / d) * 30, bz = u.cz + ((u.cz - o.cz) / d) * 30, lim = this.g.size / 2 - 12; if (Math.abs(bx) < lim && Math.abs(bz) < lim) { this.goto(u, bx, bz, T.run * 0.85, true); return; } } if (o && u.near < reachR * 0.82 && u.ammo > 0) { this.stop(u, o); return; } if (!done) { this.goto(u, u.path[u.leg][0], u.path[u.leg][1], T.walk * 1.4); return; } if (o && u.ammo > 0 && u.near < 1e8) { this.goto(u, o.cx, o.cz, T.walk * 1.3); return; } if (u.ammo <= 0 && o) { u.order = 'advance'; } else this.stop(u, o); return; }
    // advance and charge: follow the path, then fall on whoever is in reach
    const all = u.order === 'charge', grab = done ? 1e8 : (all ? 42 : 30) * (horse ? 1.5 : 1); let t = u.tgt >= 0 ? this.units[u.tgt] : null; if (t && (t.alive <= 0 || !this.hostile[u.side][t.side] || (t.broken && this.tick - t.brokeAt > HZ * (horse ? 9 : 2.5)))) { t = null; u.tgt = -1; }
    if (!t || this.tick % 30 < 6) { const b = this.pick(u, grab, done ? null : u.path[u.leg]); if (b) t = b; }
    if (t) {
      const d = this.gap(u, t); if (shooter && !all && d < reachR * (T.shot!.kind === 'ball' ? (reachR > 150 ? 0.45 : 0.58) : 0.72) && this.lane(u, t) && this.room(u, t, false)) { u.tgt = t.i; this.stop(u, t); return; }
      if (shooter && all && d < 48 && d > 16 && T.shot!.kind === 'ball' && u.contact < 0.02 && (u.shots === 0 || u.vol > 0) && this.lane(u, t) && this.room(u, t, true)) { u.tgt = t.i; this.stop(u, t); return; } this.attack(u, t); return;
    }
    u.tgt = -1; if (!done) { const [px, pz] = u.path[u.leg]; if (shooter && !all && u.nearU >= 0 && u.near < reachR * (T.shot!.kind === 'ball' ? 0.55 : 0.7) && this.lane(u, this.units[u.nearU]) && this.room(u, this.units[u.nearU], false)) { this.stop(u, this.units[u.nearU]); return; } this.goto(u, px, pz, all && T.jog && u.near > 60 ? T.jog : all && u.near < 60 ? Math.max(T.jog ?? 0, mix(T.walk, T.run, 0.6)) : all && T.kind === 'horse' ? T.run * 0.4 : T.walk * 1.15); return; }
    this.defend(u);
  }
  private defect(u: Unit, side: number) { u.side = side; for (let i = u.first; i < u.first + u.n0; i++) this.sd[i] = side; for (let i = 0; i < this.n; i++) if (this.un[i] === u.i || (this.tg[i] >= 0 && this.un[this.tg[i]] === u.i)) this.tg[i] = -1; u.tgt = -1; u.home += PI; this.dress(u); }
  private lane(u: Unit, t: Unit) { return this.g.sees(u.cx, this.g.y(u.cx, u.cz) + 1.7, u.cz, t.cx, this.g.y(t.cx, t.cz) + 1.4, t.cz) || (u.T.shot!.kind === 'arrow' && u.near < u.T.shot!.range * 0.75); }
  // pick someone to attack, spreading units along the enemy line. on a drawn path only those in the way count
  private pick(u: Unit, grab: number, way: number[] | null): Unit | null {
    let b: Unit | null = null, bs = 1e9; const s = sin(u.face), c = cos(u.face), px = way ? way[0] - u.ax : 0, pz = way ? way[1] - u.az : 0, pl = len(px, pz) || 1;
    for (const o of this.units) { if (!this.hostile[u.side][o.side] || o.alive <= 0 || this.st[o.first] === S.wait) continue; const dx = o.cx - u.cx, dz = o.cz - u.cz, d = this.gap(u, o); if (d > grab) continue; if (way && d > 12) { const on = (dx * px + dz * pz) / pl, off = Math.abs(dx * pz - dz * px) / pl, turn = Math.abs(cos(o.face) * pz + sin(o.face) * px) / pl; if (on < 0 || on > pl + 25 || off > u.hw * 0.8 + o.hw * turn + o.hd * (1 - turn) + 5) continue; } let k = d + Math.abs(dx * c - dz * s) * 0.35; if (dx * s + dz * c < 0 && d > 12) k += 45; if (o.broken) k += 70; if (o.i === u.tgt) k -= 14; for (const f of this.units) if (f !== u && f.side === u.side && f.tgt === o.i) k += 9; if (u.T.kind === 'horse') { if (o.w.brace && !o.broken) k += 45; if (o.T.shot && !o.w.brace) k -= 25; if (o.T.gun) k -= 15; } if (k < bs) { bs = k; b = o; } } return b;
  }
  private defend(u: Unit) { // stand, but turn to meet someone close by
    u.tgt = -1; const o = u.nearU >= 0 ? this.units[u.nearU] : null; this.stop(u, o && u.near < (u.T.shot && !u.T.shot.close ? u.T.shot.range : 26) && !o.broken ? o : null); u.brace = u.w.brace === true && !!o && u.near < 45 && o.T.kind !== 'foot';
  }
  private stop(u: Unit, faceTo: Unit | null) {
    u.pace = 0; u.charging = false; u.halted = true; u.route = []; if (!faceTo || u.shape === 'square' || u.contact > 0.12) return; const a = atan2(faceTo.cx - u.cx, faceTo.cz - u.cz), d = Math.abs(wrap(a - u.face)); if (d < (u.snugged ? 1.05 : u.T.low ? 0.8 : 0.45)) return; if (this.tick - u.turned < HZ * (u.T.ranks > 8 ? 6 : 2.5)) return; u.turned = this.tick; this.refront(u, a);
  }
  private refront(u: Unit, a: number) { u.face = a; u.ax = u.cx + (sin(a) * (this.depth(u) - u.T.rank)) / 2; u.az = u.cz + (cos(a) * (this.depth(u) - u.T.rank)) / 2; if (u.guns.length) return; this.dress(u); }
  depth(u: Unit) { return u.shape === 'square' ? 0 : Math.ceil(u.ready / Math.max(1, u.files)) * u.T.rank; }
  private goto(u: Unit, x: number, z: number, pace: number, away = false) {
    u.halted = false; u.charging = false; u.pace = pace; const horse = u.T.kind === 'horse' || u.T.kind === 'elephant';
    if (!u.route.length || len(u.rtx - x, u.rtz - z) > 10 || this.tick - u.routeT > HZ * 6) { u.rtx = x; u.rtz = z; u.routeT = this.tick; u.route = this.g.clear(u.ax, u.az, x, z, 1.5) ? [[x, z]] : this.g.route(u.ax, u.az, x, z, horse); }
    if (away && u.T.kind !== 'horse') { /* infantry face about to fall back */ const a = atan2(x - u.cx, z - u.cz); if (Math.abs(wrap(a - u.face)) > 1.6) this.refront(u, a); }
  }
  private attack(u: Unit, t: Unit) {
    u.tgt = t.i; const T = u.T, horse = T.kind === 'horse' || T.kind === 'elephant'; u.brace = false; let bx = t.cx, bz = t.cz, bd = 1e9; const s = sin(u.face), c = cos(u.face);
    for (let i = t.first; i < t.first + t.n0; i++) if (this.st[i] < S.dead) { const dx = this.x[i] - u.cx, dz = this.z[i] - u.cz, d = len(dx, dz) + Math.abs(dx * c - dz * s) * 0.5; if (d < bd) { bd = d; bx = this.x[i]; bz = this.z[i]; } }
    const wx = mix(bx, t.cx, 0.45), wz = mix(bz, t.cz, 0.45), d = len(bx - u.ax, bz - u.az); u.aimx = wx; u.aimz = wz; const light = T.run >= 4.2 && T.armour < 0.25; const run = horse ? (d < 55 ? T.run : d < 110 ? T.run * 0.62 : d < 200 || u.order === 'charge' ? T.run * 0.38 : T.walk) : d < (u.order === 'charge' ? (light ? 85 : 55) : 14) && T.ranks < 9 ? T.run * 0.92 : light && u.order === 'charge' && d < 260 ? T.run * 0.56 : T.walk * 1.1; u.charging = run > T.walk * 1.6; this.goto(u, wx, wz, run); u.charging = run > T.walk * 1.6;
  }

  // ---------- moving the formation
  private march(u: Unit) {
    if (u.broken || this.st[u.first] === S.wait) { u.vx = u.vz = 0; return; } const T = u.T, fight = u.contact > 0.1 && u.pull < this.tick;
    if (fight) { // the line shifts with the men at the front
      u.vx = u.vz = 0; u.speed = 0; if ((this.tick + u.i) % 3 === 0) { let p = 0, n = 0, q = 0, fx = 0, fz = 0; const s = sin(u.face), c = cos(u.face); for (let i = u.first; i < u.first + u.n0; i++) { if (this.st[i] !== S.fight) continue; const k = this.slot[i]; if (k < 0) continue; if (k < u.files * 2) { const [px, pz] = this.place(u, k); p += (this.x[i] - px) * s + (this.z[i] - pz) * c; q += (this.x[i] - px) * c - (this.z[i] - pz) * s; n++; } const t = this.tg[i]; if (t >= 0) { fx += this.x[t] - this.x[i]; fz += this.z[t] - this.z[i]; } }
        if (n) { const m = clamp(p / n + (u.order === 'hold' ? -0.05 : 0.12), -0.5, 0.5) * 0.09, l = clamp(q / n, -0.5, 0.5) * 0.04; u.ax += s * m + c * l; u.az += c * m - s * l; if (u.shape !== 'square' && (fx || fz)) { const a = atan2(fx, fz), d = wrap(a - u.face); if (Math.abs(d) > 1.15 && this.tick - u.turned > HZ * (T.ranks > 8 ? 8 : 4)) { u.turned = this.tick; this.refront(u, a); } else if (Math.abs(d) < 1) u.face = turnTo(u.face, a, 0.004); } } }
      return;
    }
    if (u.halted || !u.route.length) { u.vx *= 0.8; u.vz *= 0.8; u.speed = 0; return; } u.shown = true;
    const [tx, tz] = u.route[0], dx = tx - u.ax, dz = tz - u.az, d = len(dx, dz), last = u.route.length === 1; if (d < (last ? 1 : 4)) { u.route.shift(); if (last) { if (u.tgt < 0 && u.leg < u.path.length && len(u.path[u.leg][0] - u.ax, u.path[u.leg][1] - u.az) < 4) u.leg++; u.vx = u.vz = 0; } return; }
    const a = atan2(dx, dz), off = Math.abs(wrap(a - u.face)), hw = Math.max(1, this.width(u) / 2), square = u.shape === 'square';
    // turning: about-face when it is nearly behind, otherwise wheel no faster than the outer man can walk
    if (!square) { if (off > 2.0 && this.tick - u.turned > HZ * 2) { u.turned = this.tick; this.refront(u, a); return; } u.face = turnTo(u.face, a, clamp((T.walk * 1.5) / hw, 0.1, 2.2) * DT); }
    const mass = clamp(1.25 - (u.lag - 0.4) / (u.charging ? 6 : 2.6), 0.22, 1), aim = square ? 0.75 : off > 0.6 ? 0.25 : 1; let v = u.pace * mass * aim * Math.max(0.2, this.g.pace(u.ax, u.az, T.kind === 'horse')) * this.g.grade(u.ax, u.az, dx / d, dz / d); if (u.shape === 'wall') v *= 0.72; u.speed += clamp(v - u.speed, -4 * DT, (T.kind === 'horse' ? 2.6 : 2) * DT); u.vx = (dx / d) * u.speed; u.vz = (dz / d) * u.speed; u.ax += u.vx * DT; u.az += u.vz * DT;
    if ((this.tick + u.i) % 15 === 0 && !square && u.shape !== 'wedge') { const fx = dx / d, fz = dz / d, sf = T.file * (u.shape === 'loose' ? 2.1 : 1), w = Math.min(this.g.width(u.ax, u.az, fx, fz, u.wide * sf + 4), this.g.width(u.ax + fx * 7, u.az + fz * 7, fx, fz, u.wide * sf + 4)), f = clamp(Math.floor((w - 1) / sf), 3, u.wide); if (f < u.files * 0.92) { u.files = f; u.narrowT = this.tick; this.dress(u); } else if (f > u.files * 1.2 && this.tick - u.narrowT > HZ * (2 + this.depth(u) / Math.max(1, u.speed))) { u.files = Math.min(u.wide, f); this.dress(u); } }
  }

  // ---------- nerve
  private spirit(u: Unit) {
    if (this.st[u.first] === S.wait) return; const dt = 6 * DT, L = u.lost - u.seen; u.seen = u.lost; const loss = L / u.n0; u.shock = u.shock * 0.94 + loss * 100; u.mor -= (loss * 100 * (0.46 + u.shock * 0.03)) / this.might[u.side];
    if (u.broken) { if (u.fleeing <= 0 && u.ready <= 0) return; if (!u.rallied && this.tick - u.brokeAt > HZ * 9 && u.near > 70 && u.T.nerve > 58 && u.alive > u.n0 * 0.45 && u.shock < 2) { u.rallied = true; this.rally(u); } return; } if (this.done) return;
    let d = 0; const engaged = u.contact > 0.08; const horse = u.T.kind === 'horse' || u.T.kind === 'elephant', prey = u.nearU >= 0 && this.units[u.nearU].broken; if (engaged) { d += prey ? 1 : -0.3; if (u.flankHits > 0 && !prey) d -= Math.min(4.5, (u.flankHits / Math.max(6, u.ready)) * (horse ? 14 : 55)); } else if (u.near > 45 && u.shock < 1.5) d += 0.6; else d += 0.1; u.flankHits *= 0.8;
    let foe = 0, pal = 0, dread = 0; for (const o of this.units) { if (o === u || o.alive <= 0 || this.st[o.first] === S.wait) continue; const q = len(o.cx - u.cx, o.cz - u.cz); if (this.hostile[u.side][o.side]) { if (q < 45 + o.rad) { foe += o.broken ? 0 : o.ready * (o.T.kind === 'horse' ? 1.6 : 1); if (o.charging && o.T.kind === 'horse' && !o.broken && q < 60 + u.rad && this.gap(u, o) < 30) d -= (horse ? 0.5 : u.shape === 'square' || u.w.reach > 3 ? 0.2 : u.w.brace ? 0.9 : 3.6) * (o.contact > 0.15 ? 0.2 : 1); if (o.T.fear && !o.broken) dread = Math.max(dread, o.T.fear * (u.T.kind === 'horse' ? 2.2 : 1) * Math.max(0, 1 - q / 55) * (1.45 - u.T.nerve / 100)); } } else if (o.side === u.side && q < 40 + o.rad) pal += o.broken ? 0 : o.ready; }
    d -= dread / 14; if (foe > (pal + u.ready) * 1.8) d -= 0.5; for (const o of this.units) if (o.side === u.side && o.leader >= 0 && this.st[o.leader] < S.flee && len(this.x[o.leader] - u.cx, this.z[o.leader] - u.cz) < 55) d += 0.6; const T = this.tick * DT; if (this.men0[u.side]) { let up = 0; for (const o of this.units) if (o.side === u.side && !o.broken) up += o.ready; const share = up / this.men0[u.side]; if (share < 0.36 && T > 20) d -= (0.36 - share) * 9; }
    u.mor = Math.min(u.mor0 + 8 - (u.lost / u.n0) * 100, u.mor + d * dt); // the fallen are never quite forgotten
    if (u.mor < 21 || u.ready < u.n0 * 0.14) { this.breaks(u); return; }
    if (u.mor < 37 && engaged) for (let i = u.first; i < u.first + u.n0; i++) if (this.st[i] <= S.fight && i !== u.leader && u.mor < this.nerve[i] && this.rng.chance(0.16)) this.run(i);
  }
  private breaks(u: Unit) {
    u.broken = true; u.brokeAt = this.tick; this.emit(E.unit, u.i, U.breaks); for (let i = u.first; i < u.first + u.n0; i++) if (this.st[i] <= S.fight) this.until[i] = this.tick + Math.floor(this.rng.range(0, 1.6) * HZ);
    // skirmishers are expected to run, and fresh troops shrug it off
    for (const o of this.units) { if (o === u || o.alive <= 0) continue; const q = len(o.cx - u.cx, o.cz - u.cz); if (o.side === u.side && !o.broken && q < 60 + o.rad) o.mor -= (6 * (1.25 - o.T.nerve / 100) * Math.min(2, u.n0 / 100) * 1.4 + 1) * Math.min(1, (u.T.nerve / o.T.nerve) * (u.T.nerve / o.T.nerve)) * (u.order === 'skirmish' ? 0.5 : 1) * mix(0.45, 1, clamp(o.lost / (o.n0 * 0.12), 0, 1)); else if (this.hostile[u.side][o.side] && q < 60) o.mor = Math.min(o.mor0 + 8, o.mor + 5); }
  }
  private rally(u: Unit) { u.broken = false; u.mor = 40; u.shock = 0; for (let i = u.first; i < u.first + u.n0; i++) if (this.st[i] === S.flee) { this.st[i] = S.form; this.does(i, A.none); } u.fleeing = 0; u.order = 'hold'; u.path = []; u.leg = 0; let sx = 0, sz = 0, n = 0; for (let i = u.first; i < u.first + u.n0; i++) if (this.st[i] < S.dead) { sx += this.x[i]; sz += this.z[i]; n++; } u.ax = u.cx = sx / n; u.az = u.cz = sz / n; u.face = u.home + PI; u.halted = true; this.dress(u); this.emit(E.unit, u.i, U.rallies); }
  private run(i: number) { if (this.st[i] === S.flee) return; this.leave(i); this.st[i] = S.flee; this.tg[i] = -1; this.hitAt[i] = -1; this.does(i, A.flee); }

  // ---------- one soldier
  private soldier(i: number) {
    const { x, z, st, yaw } = this, u = this.units[this.un[i]], T = u.T, s = st[i], X = x[i], Z = z[i], on = this.mounted[i] === 1, tick = this.tick; let wx = 0, wz = 0, face = yaw[i], turn = on ? 2.6 : 7, top = T.run;
    if (s === S.down) { this.vx[i] *= 0.86; this.vz[i] *= 0.86; if (tick > this.until[i]) { st[i] = u.broken ? S.flee : S.form; this.does(i, u.broken ? A.flee : A.none); if (u.broken && this.slot[i] >= 0) this.leave(i); } else if (tick === this.until[i] - 44) this.does(i, A.up); this.move(i, on); return; }
    if (s === S.stray) { const a = this.rel[i]; wx = sin(a) * 9; wz = cos(a) * 9; face = a; if (!this.g.open(X + sin(a) * 4, Z + cos(a) * 4)) this.rel[i] += 0.7; if ((tick + i) % 40 === 0) this.rel[i] += this.rng.range(-0.3, 0.3); this.steer(i, wx, wz, 5, face, 2.2); this.move(i, true); this.exits(i, u); return; }
    if (u.broken && s !== S.flee) { if (tick >= this.until[i]) this.run(i); }
    if (st[i] === S.flee) { // away from the nearest threat, towards home
      let a = u.home; if ((tick + i) % 12 === 0) { const e = this.foe(i, 9, false); this.tg[i] = e; } const e = this.tg[i]; let fx = sin(a), fz = cos(a); if (e >= 0 && st[e] < S.dead) { const dx = X - x[e], dz = Z - z[e], d = len(dx, dz) || 1; fx = fx * 0.7 + dx / d; fz = fz * 0.7 + dz / d; } const l = len(fx, fz) || 1; fx /= l; fz /= l; if (!this.g.open(X + fx * 3, Z + fz * 3)) { const q = fx; if (this.g.open(X + fz * 3, Z - fx * 3)) { fx = fz; fz = -q; } else { fx = -fz; fz = q; } } a = atan2(fx, fz) + this.jx[i] * 3; if (T.kind === 'elephant') { if ((tick + i) % 50 === 0) this.rel[i] = this.rng.range(-1.7, 1.7); a = u.home + this.rel[i]; } const v = T.run * (0.86 + this.jz[i]) * mix(0.72, 1, this.sta[i]); this.steer(i, sin(a) * v, cos(a) * v, on ? 4 : 5, a, turn); this.tire(i, u); this.move(i, on); this.exits(i, u); return; }
    if (T.kind === 'tank') { this.drive(i, u); return; }
    const w = this.wpn[i] && T.side ? T.side : u.w, busy = this.hitAt[i] >= 0;
    // look for a fight
    if (((tick + i) % (st[i] === S.fight ? 9 : 7) === 0 || (st[i] === S.fight && (this.tg[i] < 0 || st[this.tg[i]] >= S.dead || !this.hostile[this.sd[i]][this.sd[this.tg[i]]]))) && !busy) {
      const loose = u.pull > tick ? -0.6 : T.gun ? 1 : u.shape === 'wall' || u.brace ? 0.5 : u.shape === 'square' ? 0.4 : (T.loose ?? (T.kind === 'horse' ? 7 : 2.6)) * (u.order === 'hold' ? 0.75 : 1) + (u.order !== 'hold' && T.ranks < 9 && this.tick - u.foughtAt < 30 && this.slot[i] < u.files * 2 ? Math.min(on ? 20 : 11, (this.tick - u.fightT) * (on ? 0.12 : 0.05)) : 0); const e = this.foe(i, w.reach + Math.max(0, loose) + (on ? 0.8 : 0), u.shape !== 'loose');
      if (e >= 0 && (u.near < 60 || true)) { if (st[i] !== S.fight) { st[i] = S.fight; if (this.act[i] !== A.throw) this.does(i, A.ready); } this.tg[i] = e; } else if (st[i] === S.fight) { st[i] = S.form; this.tg[i] = -1; this.does(i, A.none); }
    }
    if (st[i] === S.fight && this.tg[i] >= 0) {
      const e = this.tg[i], dx = x[e] - X, dz = z[e] - Z, d = len(dx, dz) || 0.01, body = this.r[e] + this.half[e] * 0.6, gap = d - body, a = atan2(dx, dz); face = a; turn = on ? 3 : 9; const reach = w.reach;
      const want = busy ? reach * 0.72 : reach * (0.82 + 0.1 * sin(tick * 0.05 + i * 1.7)); let go = clamp((gap - want) * 2.2, -1.3, on ? 4.5 : 2.6); if (go > 0 && gap > reach && !on) { // don't shove past the man in front
        const c = this.cell(X + (dx / d) * 0.8, Z + (dz / d) * 0.8); for (let j = this.head[c]; j >= 0; j = this.next[j]) if (j !== i && this.sd[j] === this.sd[i] && st[j] < S.flee) { const ax = x[j] - X, az = z[j] - Z; if (ax * dx + az * dz > 0 && ax * ax + az * az < 0.95) { go = Math.min(go, 0.35); break; } } }
      const k = this.slot[i]; if (k >= 0 && !on && (u.shape !== 'loose')) { const [px, pz] = this.place(u, k), lx = px - X, lz = pz - Z, l = len(lx, lz), max = (T.loose ?? 2.6) + 0.6 + (u.order !== 'hold' ? Math.min(11, (this.tick - u.fightT) * 0.05) : 0); if (l > max) { wx += (lx / l) * (l - max) * 1.2; wz += (lz / l) * (l - max) * 1.2; } } wx += (dx / d) * go; wz += (dz / d) * go; if (on && gap < reach + 0.6) { wx += (dz / d) * 0.5 * (i & 1 ? 1 : -1); wz -= (dx / d) * 0.5 * (i & 1 ? 1 : -1); }
      this.cd[i] -= DT * mix(0.62, 1, this.sta[i]); const facing = Math.abs(wrap(a - yaw[i])); if (!busy && this.cd[i] <= 0 && gap <= reach && facing < (on ? 1.9 : 0.8)) { const v = this.rng.next(); this.does(i, v < 0.45 ? A.hit1 : v < 0.8 ? A.hit2 : A.hit3); this.hitAt[i] = tick + Math.floor(0.42 * HZ); this.cd[i] = w.cyc * PACE * this.rng.range(0.75, 1.3); }
      if (busy && tick >= this.hitAt[i]) { this.hitAt[i] = -1; if (gap <= reach + 0.45) this.strike(i, e, w, a); }
      if (!busy && tick - this.actT[i] > 28 && this.act[i] !== A.ready) this.does(i, A.ready); this.steer(i, wx, wz, on ? 5 : 8, face, turn);
    } else {
      const k = this.slot[i]; if (busy) this.hitAt[i] = -1; if (k < 0) { this.steer(i, 0, 0, 5, face, turn); this.move(i, on); return; } const [px, pz] = this.place(u, k), dx = px - X, dz = pz - Z, d = len(dx, dz), going = u.speed > 0.3; const lim = Math.min(top, Math.max(T.walk * 1.5, u.speed * 1.4 + 0.6) + (d > 5 ? 2 : 0)); if (d > 0.14 || going) { const g = d < 0.6 && !going ? 1.4 : 1.9; wx = u.vx + dx * g; wz = u.vz + dz * g; const l = len(wx, wz); if (l > lim) { wx *= lim / l; wz *= lim / l; } }
      const l = len(wx, wz); if (l > T.walk * 1.7 || (d > 2.2 && l > 0.6)) face = atan2(wx, wz); else if (T.gun) face = this.rel[i]; else { face = u.face + u.of[k]; if (T.shot && (this.act[i] === A.aim || this.act[i] === A.fire || this.act[i] === A.draw) && tick - this.actT[i] < 90 && Math.abs(wrap(this.rel[i] - face)) < 1.15) face = this.rel[i]; if (u.brace && u.nearU >= 0 && k < u.files * 2 && u.shape !== 'square') face = u.face; } if (T.kind === 'horse' && l > 1.2) face = atan2(wx, wz);
      if (u.contact > 0.1 && u.pull < tick && !on && u.order !== 'hold') { const s2 = sin(u.face), c2 = cos(u.face); wx += s2 * 0.22; wz += c2 * 0.22; } // ranks behind lean in
      if (this.act[i] === A.none || this.act[i] === A.brace || this.act[i] === A.ready) { const b = u.brace && k < u.files * 3 && l < 0.6 ? A.brace : (u.near < 16 || u.contact > 0.05) && l < 2.2 && k < u.files * 2 ? A.ready : A.none; if (b !== this.act[i]) this.does(i, b); } this.steer(i, wx, wz, on ? 3.4 : 6.5, face, turn); if (T.kind === 'horse' || !on) this.tire(i, u);
    }
    if (st[i] === S.fight) this.sta[i] = Math.max(0.25, this.sta[i] - 0.0042 * DT * (T.armour + 0.6)); this.move(i, on);
  }
  private tire(i: number, u: Unit) { const v = len(this.vx[i], this.vz[i]), T = u.T, r = v / T.run; if (r > 0.55) this.sta[i] = Math.max(0.2, this.sta[i] - (r - 0.45) * 0.028 * DT * (0.7 + T.armour)); else if (r < 0.2) this.sta[i] = Math.min(1, this.sta[i] + 0.012 * DT); }
  private steer(i: number, wx: number, wz: number, acc: number, face: number, turn: number) {
    const u = this.units[this.un[i]], on = this.mounted[i] === 1; if (on) { // horses go where they point
      const l = len(wx, wz); if (l > 1.2) { const a = turnTo(this.yaw[i], atan2(wx, wz), turn * DT), k = Math.max(0.15, cos(wrap(atan2(wx, wz) - a))); wx = sin(a) * l * k; wz = cos(a) * l * k; face = a; } }
    const p = this.g.pace(this.x[i], this.z[i], on || u.T.kind === 'elephant'); if (p < 1 && p > 0) { wx *= p; wz *= p; } const dx = wx - this.vx[i], dz = wz - this.vz[i], d = len(dx, dz), m = acc * DT * (p < 0.7 ? 0.6 : 1); if (d > m) { this.vx[i] += (dx / d) * m; this.vz[i] += (dz / d) * m; } else { this.vx[i] = wx; this.vz[i] = wz; } this.yaw[i] = wrap(turnTo(this.yaw[i], face, turn * DT));
  }
  private move(i: number, on: boolean) {
    if (on && this.mounted[i] === 1 && this.g.k(this.x[i], this.z[i]) === G.stakes && len(this.vx[i], this.vz[i]) > 1.6 && this.rng.chance(0.1)) { this.hhp[i] -= 45 * this.rng.range(0.6, 1.4); this.vx[i] *= 0.3; this.vz[i] *= 0.3; if (this.hhp[i] <= 0) { this.horseDown(i, -sin(this.yaw[i]), -cos(this.yaw[i]), 1, -1); return; } this.does(i, A.rear); }
    const nx = this.x[i] + (this.vx[i] + this.kx[i]) * DT, nz = this.z[i] + (this.vz[i] + this.kz[i]) * DT; this.kx[i] *= 0.88; this.kz[i] *= 0.88; if (this.g.open(nx, nz)) { this.x[i] = nx; this.z[i] = nz; } else if (this.g.open(nx, this.z[i])) { this.x[i] = nx; this.vz[i] *= 0.5; } else if (this.g.open(this.x[i], nz)) { this.z[i] = nz; this.vx[i] *= 0.5; } else { this.vx[i] = this.vz[i] = 0; if (!this.g.open(this.x[i], this.z[i])) { this.x[i] = nx; this.z[i] = nz; } }
  }
  // tanks steer towards their place and flatten what they roll over
  private drive(i: number, u: Unit) {
    const k = this.slot[i]; if (k < 0) return; const [px, pz] = this.place(u, k), X = this.x[i], Z = this.z[i], dx = px - X, dz = pz - Z, d = len(dx, dz), go = u.speed > 0.2 || d > 3; let v = 0, a = u.face; if (go && d > 0.6) { a = atan2(u.vx * 1.2 + dx * 0.5, u.vz * 1.2 + dz * 0.5); const off = Math.abs(wrap(a - this.yaw[i])); v = off > 0.9 ? 0 : Math.min(u.T.run, u.speed + d * 0.35) * (1 - off * 0.8); }
    this.yaw[i] = wrap(turnTo(this.yaw[i], a, 0.55 * DT)); const now = this.vx[i] * sin(this.yaw[i]) + this.vz[i] * cos(this.yaw[i]), s = now + clamp(v * this.g.pace(X, Z, false, true) - now, -3 * DT, 1.3 * DT); this.vx[i] = sin(this.yaw[i]) * s; this.vz[i] = cos(this.yaw[i]) * s; this.move(i, true);
    if (s > 0.3 && this.g.k(this.x[i], this.z[i]) === G.stakes && this.g.set(this.x[i], this.z[i], 2.2, G.stakes, G.open)) this.emit(E.flat, this.x[i], this.z[i], this.yaw[i]);
  }
  private exits(i: number, u: Unit) { const h = this.g.size / 2 - 3; if (Math.abs(this.x[i]) > h || Math.abs(this.z[i]) > h) { if (this.st[i] === S.flee) { u.alive--; u.fleeing = Math.max(0, u.fleeing - 1); } this.st[i] = S.gone; } }

  // ---------- blows
  private strike(i: number, e: number, w: Weapon, a: number) {
    const R = this.rng, ui = this.units[this.un[i]], ue = this.units[this.un[e]], D = ue.T, st = this.st[e]; if (st >= S.dead) return; const back = Math.abs(wrap(a - this.yaw[e])); const rear = back < 0.9, flank = back < 1.9 && !rear; // same heading means from behind
    const up = clamp(this.g.y(this.x[i], this.z[i]) - this.g.y(this.x[e], this.z[e]) + (this.mounted[i] ? 0.5 : 0) - (this.mounted[e] ? 0.5 : 0), -1, 1); let p = (w.reach > 3 ? 0.36 : 0.46) + (ui.T.skill - D.skill) * 0.4 + up * 0.13 + (rear ? 0.3 : flank ? 0.14 : 0) + (st === S.down || st === S.flee ? 0.35 : 0) - (this.mounted[i] === 1 && this.mounted[e] === 1 ? 0.09 : 0) + (this.sta[i] - this.sta[e]) * 0.22 + (this.foes[e] > 1 ? 0.05 * Math.min(4, this.foes[e] - 1) : 0); if (ue.brace && !rear) p -= 0.08;
    const dx = sin(a), dz = cos(a); if (rear || flank) ue.flankHits += rear ? 1 : 0.5;
    const guard = st === S.flee || st === S.down ? 0 : rear ? 0 : D.shield * (flank ? 0.5 : 1) * (ue.shape === 'wall' ? 1.25 : 1) * mix(0.7, 1, this.sta[e]) * (w.set === 'ax' || w.set === 'th' ? 0.7 : 1);
    if (!R.chance(clamp(p, 0.08, 0.96)) || R.chance(guard)) { if (st <= S.fight && this.hitAt[e] < 0 && R.chance(0.5)) this.does(e, A.block); this.emit(E.clang, this.x[e] - dx * 0.3, this.z[e] - dz * 0.3, D.shield > 0.2 ? 1 : 0, w.dmg); if (!this.mounted[e] && D.kind === 'foot') { this.kx[e] += dx * 0.35; this.kz[e] += dz * 0.35; } return; }
    if (D.kind === 'tank') { if (R.chance(0.3)) this.hurt(e, 170, 1, dx, dz, 0, i, 6); return; } // grenades and satchel charges
    this.hurt(e, w.dmg * R.range(0.65, 1.35), w.pen, dx, dz, w.dmg / 60, i, this.mounted[i] ? 2 : 0);
    if (ui.T.kind === 'elephant') { const X = this.x[e], Z = this.z[e], c = this.cell(X, Z); for (let j = this.head[c]; j >= 0; j = this.next[j]) if (j !== e && this.st[j] < S.dead && this.hostile[this.sd[i]][this.sd[j]] && !this.half[j] && R.chance(0.55)) { this.hurt(j, w.dmg * R.range(0.4, 1), 0.6, dx, dz, 2.5, i, 1); if (this.st[j] < S.dead) this.fell(j, dx * 4, dz * 4, 2.6); } }
  }
  hurt(e: number, dmg: number, pen: number, dx: number, dz: number, force: number, by: number, cause: number) {
    const u = this.units[this.un[e]], T = u.T; if (this.st[e] >= S.dead) return; dmg *= (by >= 0 ? this.might[this.sd[by]] : 1) / this.might[this.sd[e]]; if (T.kind === 'tank') { if (dmg < 110) return; const q = -(dx * sin(this.yaw[e]) + dz * cos(this.yaw[e])); dmg *= q > 0.55 ? 0.7 : q > -0.6 ? 1.35 : 2; } dmg *= 1 - T.armour * (1 - pen); const big = T.kind === 'elephant' || T.kind === 'tank';
    if (this.mounted[e] && this.rng.chance(0.42)) { this.hhp[e] -= dmg; this.emit(E.blood, this.x[e], this.z[e], 1.1, dx, dz, dmg); if (this.hhp[e] <= 0) this.horseDown(e, dx, dz, force, by); return; }
    this.hp[e] -= dmg; if (dmg > 6 && !(T.kind === 'tank')) this.emit(E.blood, this.x[e], this.z[e], this.mounted[e] ? 2.1 : big ? 2 : 1.2, dx, dz, dmg); if (!big) { this.kx[e] += dx * force * 0.9; this.kz[e] += dz * force * 0.9; } this.cd[e] = Math.max(this.cd[e], 0.35);
    if (this.hp[e] <= 0) this.kill(e, dx, dz, force, by, cause);
  }
  kill(e: number, dx: number, dz: number, force: number, by: number, cause: number) {
    const u = this.units[this.un[e]]; if (this.st[e] >= S.dead) return; const was = this.st[e]; if (was !== S.flee) this.leave(e); else u.fleeing--; u.alive--; u.lost++; u.deadSince++; if (by >= 0) this.units[this.un[by]].kills++; this.emit(E.death, e, dx, dz, force, cause, this.mounted[e]);
    if (e === u.leader) { this.emit(E.unit, u.i, U.leader); for (const o of this.units) if (o.side === u.side && !o.broken) o.mor -= 11 * (1.4 - o.T.nerve / 100); }
    if (this.mounted[e]) { this.st[e] = S.stray; this.mounted[e] = 2; this.rel[e] = this.yaw[e] + this.rng.range(-1.2, 1.2); this.act[e] = A.none; } else this.st[e] = S.dead; if (u.T.kind === 'tank') this.g.set(this.x[e], this.z[e], 1.6, -1, G.block); this.tg[e] = -1; this.hitAt[e] = -1; if (u.alive <= 0) this.emit(E.unit, u.i, U.gone);
  }
  private horseDown(e: number, dx: number, dz: number, force: number, by: number) { // the rider may get up and fight on foot
    this.emit(E.death, e, dx, dz, force, 9, 3); this.mounted[e] = 0; this.body(e, 'foot'); this.wpn[e] = this.units[this.un[e]].T.side ? 1 : 0; if (this.rng.chance(0.5) || this.units[this.un[e]].T.kind !== 'horse') { this.kill(e, dx, dz, force + 1, by, 3); return; } this.fell(e, this.vx[e] * 0.8, this.vz[e] * 0.8, 2.6);
  }
  private fell(e: number, kx: number, kz: number, t: number) { this.kx[e] += kx; this.kz[e] += kz; if (this.st[e] === S.down) return; if (this.st[e] === S.flee) this.units[this.un[e]].broken = this.units[this.un[e]].broken; this.st[e] = S.down; this.until[e] = this.tick + Math.floor(t * HZ); this.hitAt[e] = -1; this.tg[e] = -1; this.does(e, A.down); }

  // ---------- bodies pushing on each other
  private collide() {
    const { x, z, st, sd, next, gw, r, half, yaw, im, rest, at } = this, h = this.g.size / 2; rest.set(this.head);
    for (let i = 0; i < this.n; i++) {
      if (at[i] >= 0) rest[at[i]] = next[i]; /* what is left in the lists is everyone after i */ if (st[i] === S.dead || st[i] >= S.gone && st[i] !== S.stray) continue; const X = x[i], Z = z[i], ci = clamp(((X + h) / CELL) | 0, 0, gw - 1), cj = clamp(((Z + h) / CELL) | 0, 0, this.gh - 1), reach = half[i] > 1 ? 2 : 1, si = half[i] ? sin(yaw[i]) : 0, ki = half[i] ? cos(yaw[i]) : 0;
      const big = half[i] > 1, small = half[i] < 1, own = r[i] + half[i], list = big ? this.head : rest, a0 = Math.max(0, ci - reach), a1 = Math.min(gw - 1, ci + reach), b1 = Math.min(this.gh - 1, cj + reach);
      for (let b = Math.max(0, cj - reach); b <= b1; b++) for (let a = a0; a <= a1; a++) for (let j = list[a + b * gw]; j >= 0; j = next[j]) {
        let dx = x[j] - x[i], dz = z[j] - z[i]; const lim = own + r[j] + half[j]; if (dx * dx + dz * dz > lim * lim) continue; if (big ? j === i || (j < i && half[j] >= 1) : small && half[j] > 1) continue;
        let t = 0; if (half[i]) { t = clamp(dx * si + dz * ki, -half[i], half[i]); dx -= si * t; dz -= ki * t; } if (half[j]) { const sj = sin(yaw[j]), kj = cos(yaw[j]), q = clamp(-(dx * sj + dz * kj), -half[j], half[j]); dx += sj * q; dz += kj * q; }
        const foe = this.hostile[sd[i]][sd[j]] || (half[i] > 1 && st[i] === S.flee) || (half[j] > 1 && st[j] === S.flee); let min = r[i] + r[j]; if (st[i] === S.down || st[j] === S.down) min *= 0.6; const d2 = dx * dx + dz * dz; if (d2 >= min * min) continue; let d = Math.sqrt(d2); if (d < 1e-3) { dx = 0.01 * ((i & 1) - 0.5); dz = 0.01; d = len(dx, dz); } const nx = dx / d, nz = dz / d, o = min - d, wi = im[i], wj = im[j], k = (foe ? 0.7 : 0.42) / (wi + wj);
        if (foe && (this.mounted[i] || this.mounted[j] || half[i] > 1 || half[j] > 1)) { const rv = (this.vx[i] - this.vx[j]) * nx + (this.vz[i] - this.vz[j]) * nz; if (rv > 2.4) { if (len(this.vx[i], this.vz[i]) >= len(this.vx[j], this.vz[j])) this.crash(i, j, nx, nz, rv); else this.crash(j, i, -nx, -nz, rv); } else if (half[i] > 1) this.trample(i, j, nx, nz); else if (half[j] > 1) this.trample(j, i, -nx, -nz); }
        const pi = o * k * wi, pj = o * k * wj; const ax = x[i] - nx * pi, az = z[i] - nz * pi, bx = x[j] + nx * pj, bz = z[j] + nz * pj; if (this.g.open(ax, az)) { x[i] = ax; z[i] = az; } if (this.g.open(bx, bz)) { x[j] = bx; z[j] = bz; }
      }
    }
  }
  // a horse at speed meets a body
  private crash(i: number, j: number, nx: number, nz: number, v: number) {
    const ui = this.units[this.un[i]], uj = this.units[this.un[j]], R = this.rng, facing = Math.abs(wrap(atan2(-nx, -nz) - this.yaw[j])), set = uj.w.brace && this.st[j] <= S.fight && facing < 1 && uj.mor > 30, heavy = this.half[i] > 1; if (this.st[j] >= S.dead || this.st[i] === S.stray) return;
    if (set && !heavy) { const deep = uj.w.reach > 3 ? 1.25 : uj.shape === 'square' || uj.shape === 'wall' ? 1.05 : uj.files * 4 <= uj.ready + 3 ? 0.75 : uj.files * 3 <= uj.ready + 3 ? 0.46 : 0.32, k = (uj.brace || uj.halted ? 1 : 0.6) * deep; this.hhp[i] -= v * 9 * k * R.range(0.5, 1.3); this.vx[i] *= 0.25; this.vz[i] *= 0.25; this.emit(E.crash, this.x[i], this.z[i], v); if (this.hhp[i] <= 0) { this.horseDown(i, -nx, -nz, 1, j); return; } if (R.chance(0.3) && this.mounted[i]) this.does(i, A.rear); if (R.chance(0.85 * k)) return; }
    if (this.mounted[j] || this.half[j] > 0) { this.vx[i] *= 0.45; this.vz[i] *= 0.45; if (v > 5 && R.chance(0.25)) this.hurt(j, v * 5, 0.4, nx, nz, 1, i, 2); this.emit(E.crash, this.x[i], this.z[i], v); return; }
    const f = heavy ? 1.6 : 1; this.emit(E.crash, this.x[j], this.z[j], v); this.vx[i] *= heavy ? 0.985 : 0.8; this.vz[i] *= heavy ? 0.985 : 0.8; const w = ui.w; if (R.chance(heavy ? 0.5 : 0.4 + v * 0.03)) this.hurt(j, (w.set === 'cl' ? 14 : 8) * v * f * R.range(0.5, 1.2), 0.45, nx, nz, v * 0.5 * f, i, 1); if (this.st[j] < S.dead && R.chance(clamp((v - 1.6) / 5, 0, 0.92) * (uj.shape === 'wall' || uj.T.ranks > 8 ? 0.6 : 1))) this.fell(j, nx * v * 0.55 * f, nz * v * 0.55 * f, R.range(2.2, 3.4)); else { this.kx[j] += nx * v * 0.4; this.kz[j] += nz * v * 0.4; }
  }
  private trample(i: number, j: number, nx: number, nz: number) { if (this.st[j] >= S.dead || !this.rng.chance(0.05)) return; const v = 2.5 + len(this.vx[i], this.vz[i]); this.hurt(j, 34 * this.rng.range(0.6, 1.5), 0.6, nx, nz, 2.2, i, 1); if (this.st[j] < S.dead && !this.mounted[j]) this.fell(j, nx * v, nz * v, 2.6); }

  // ---------- shooting
  private volley(u: Unit) {
    const T = u.T, m = T.shot!; u.smoke *= 0.9965; if (u.broken || u.ready <= 0 || u.ammo <= 0 || u.contact > 0.35 || this.st[u.first] === S.wait || this.still) return; const moving = u.speed > 0.6, R = this.rng;
    if (moving && !m.moving && !m.close) { u.vol = 0; return; }
    let o: Unit | null = u.mark >= 0 ? this.units[u.mark] : null; if (o && o.alive <= 0) o = null; if ((this.tick + u.i) % 8 === 0 && !u.vol) { o = null; { let bd = 1e9; for (const q of this.units) { if (!this.hostile[u.side][q.side] || q.alive <= 0 || this.st[q.first] === S.wait) continue; const dx = q.cx - u.cx, dz = q.cz - u.cz, d = this.gap(u, q); if (d > m.range || !this.spotted(q, d)) continue; if (Math.abs(wrap(atan2(dx, dz) - u.face)) > (u.shape === 'square' || u.shape === 'loose' || m.moving ? 3.2 : 1.05)) continue; if (q.contact > 0.15 && !m.close && this.mixed(q, u.side)) continue; const k = d + (q.broken ? 60 : 0); if (k >= bd) continue; if (m.kind !== 'arrow' && m.kind !== 'stone' && !this.g.sees(u.cx, this.g.y(u.cx, u.cz) + 1.8, u.cz, q.cx, this.g.y(q.cx, q.cz) + 1.5, q.cz)) continue; const w = this.mask(u, q); if (w > 0.5 || k + w * 60 >= bd) continue; bd = k + w * 60; o = q; } u.mark = o ? o.i : -1; } }
    if (!o) { for (let i = u.first; i < u.first + u.n0; i++) if (this.cd[i] > 0) this.cd[i] -= DT; if (u.vol) u.vol = 0; return; } const gap = this.gap(u, o); if (u.holdFire && gap > u.holdFire && !u.vol) return; const gunp = m.kind === 'ball', depth = gunp || m.kind === 'bullet' || m.kind === 'auto' ? (u.shape === 'square' ? 2 : 3)   : m.kind === 'bolt' ? 2 : m.kind === 'javelin' ? 4 : 99, lim = u.files * depth;
    if (gunp && T.kind === 'foot') { // volleys: make ready, present, fire, then load together
      if (u.vol === 0) { if (gap > m.range * 0.92) return; let ok = 0, all = 0; const bears = (k: number) => u.shape !== 'square' || Math.abs(wrap(atan2(o!.cx - u.cx - u.ox[k] * cos(u.face), o!.cz - u.cz + u.ox[k] * sin(u.face)) - u.face - u.of[k])) < 0.95; for (let k = 0; k < Math.min(lim, u.owner.length); k++) { const i = u.owner[k]; if (i < 0 || !bears(k)) continue; all++; if (this.cd[i] <= 0 && this.st[i] === S.form) ok++; } if (all && ok / all > 0.72) { u.vol = 1; u.volT = this.tick; for (let k = 0; k < Math.min(lim, u.owner.length); k++) { const i = u.owner[k]; if (i >= 0 && bears(k) && this.st[i] === S.form) { this.does(i, A.aim); this.aim[i] = this.lift(i, u, o); } } } }
      else if (u.vol === 1 && this.tick - u.volT > HZ * 1.25) { u.vol = 2; u.volT = this.tick; u.shots++; this.emit(E.unit, u.i, U.volley); for (let k = 0; k < Math.min(lim, u.owner.length); k++) { const i = u.owner[k]; if (i >= 0) this.until[i] = this.tick + Math.floor(Math.abs(R.gauss()) * 5); } } else if (u.vol === 2) { for (let k = 0; k < Math.min(lim, u.owner.length); k++) { const i = u.owner[k]; if (i < 0 || this.act[i] !== A.aim || this.until[i] > this.tick) continue; this.shoot(i, u, o); } if (this.tick - u.volT > 24) u.vol = 0; }
    }
    for (let i = u.first; i < u.first + u.n0; i++) { // everyone else works at their own pace
      if (this.st[i] !== S.form || this.ammo[i] <= 0) continue; if (this.act[i] === A.load && this.tick - this.actT[i] > m.reload * HZ) this.does(i, A.none); if (this.cd[i] > 0) this.cd[i] -= DT * mix(0.75, 1, this.sta[i]); if (gunp && T.kind === 'foot') continue; const k = this.slot[i]; if (k < 0 || k >= lim) continue; const on = this.mounted[i] === 1, wind = m.kind === 'arrow' ? 1.87 : m.close ? 0.6 : m.kind === 'auto' ? 0.35 : 0.9, draw = m.kind === 'arrow' ? A.draw : m.close ? A.throw : A.aim;
      if (this.act[i] === draw) { if (this.tick - this.actT[i] >= wind * HZ && this.until[i] !== -2) { this.shoot(i, u, o); } else if (this.until[i] === -2 && this.tick - this.actT[i] > (wind + (m.close ? 0.7 : 0.9)) * HZ) { this.does(i, A.none); this.until[i] = -1; } } else if (this.cd[i] <= 0 && this.act[i] !== A.block) { if (m.close && gap > m.close + (on ? 6 : 0)) continue; if (!m.close && gap > m.range) continue; if (R.chance(0.12)) { this.does(i, draw); this.until[i] = -1; this.aim[i] = this.lift(i, u, o); } }
    }
  }
  // how far up a man has to aim, only for show
  private lift(i: number, u: Unit, o: Unit): number { this.rel[i] = atan2(o.cx - this.x[i], o.cz - this.z[i]); const m = u.T.shot!, d = Math.max(4, len(o.cx - this.x[i], o.cz - this.z[i])), h = this.g.y(o.cx, o.cz) - this.g.y(this.x[i], this.z[i]); if (m.kind !== 'arrow' && m.kind !== 'stone') return clamp(h / d, -0.5, 0.6); const v = m.speed * m.speed, q = v * v - 9.81 * (9.81 * d * d + 2 * h * v); if (q <= 0) return 0.75; if (m.kind === 'arrow' && d > 45 && this.slot[i] >= u.files) return atan2(0.55 + 0.35 * clamp((d - 45) / 50, 0, 1), 1); return clamp(atan2(v - Math.sqrt(q), 9.81 * d), -0.4, 0.95); }
  private mixed(q: Unit, side: number) { for (const o of this.units) if (o.side === side && o.contact > 0.1 && len(o.cx - q.cx, o.cz - q.cz) < o.rad + q.rad) return true; return false; }
  // does a closed body of friends stand between two places. men lying down or on lower ground do not count
  private blocked(u: Unit, x: number, z: number, tx: number, tz: number, up: number): Unit | null {
    const y = this.g.y(x, z) + up, ty = this.g.y(tx, tz) + 1.1, dx = tx - x, dz = tz - z, L = len(dx, dz) || 1;
    for (const f of this.units) {
      if (f === u || f.alive <= 0 || f.broken || this.hostile[u.side][f.side] || this.st[f.first] === S.wait) continue; const T = f.T, horse = T.kind === 'horse'; if (T.gun || !(horse || T.kind === 'foot') || T.file * (f.shape === 'loose' ? 2.1 : 1) > (horse ? 3 : 1.4)) continue;
      const c = cos(f.face), s = sin(f.face), px = (x - f.cx) * c - (z - f.cz) * s, pz = (x - f.cx) * s + (z - f.cz) * c, vx = dx * c - dz * s, vz = dx * s + dz * c, w = f.hw + 0.2, h = Math.max(f.hd, 0.6) + 0.2; if (Math.abs(px) < w && Math.abs(pz) < h) continue;
      let a = 0, b = 1 - 4 / L; for (const [p, v, q] of [[px, vx, w], [pz, vz, h]]) { if (Math.abs(v) < 1e-6) { if (Math.abs(p) > q) b = -1; continue; } const t0 = (-q - p) / v, t1 = (q - p) / v; a = Math.max(a, Math.min(t0, t1)); b = Math.min(b, Math.max(t0, t1)); } if (a >= b) continue;
      const t = (a + b) / 2; if (y + (ty - y) * t - this.g.y(x + dx * t, z + dz * t) < (horse ? 2.7 : T.low === 2 ? 0.6 : T.low ? 1.3 : 1.9)) return f;
    } return null;
  }
  // how much of its front has friends standing before it, 0 to 1
  private mask(u: Unit, o: Unit): number {
    const m = u.T.shot!; if (m.kind === 'arrow' || m.kind === 'stone' || m.close) return 0; const c = cos(u.face), s = sin(u.face), k = c * cos(o.face) + s * sin(o.face) < 0 ? -1 : 1, up = u.T.kind === 'horse' ? 2.2 : u.T.low === 2 ? 0.45 : u.T.low ? 1.05 : 1.45; let n = 0; this.veil = null;
    for (let q = -2; q <= 2; q++) { const w = q * 0.4 * u.hw, v = q * 0.4 * o.hw * k, f = this.blocked(u, u.cx + w * c, u.cz - w * s, o.cx + v * cos(o.face), o.cz - v * sin(o.face), up); if (f) { n++; this.veil = f; } } return n / 5;
  }
  private veil: Unit | null = null; // the friends the last mask() found in the way
  // may it stop here and shoot: friends in front who are fighting themselves are left to it, idle ones are passed
  private room(u: Unit, o: Unit, must: boolean) { if (this.mask(u, o) <= 0.5) return true; const f = this.veil!; return !must && ((f.mark >= 0 && f.ammo > 0) || f.contact > 0.05); }
  // men who lie or kneel in hiding are not seen from far away until they fire or move
  private spotted(o: Unit, d: number) { return (o.T.low ?? 0) < (o.T.gun ? 1 : 2) || o.shown || d < 70; }
  private aimAt(o: Unit): number { for (let k = 0; k < 6; k++) { const i = o.first + Math.floor(this.rng.next() * o.n0); if (this.st[i] < S.dead) return i; } for (let i = o.first; i < o.first + o.n0; i++) if (this.st[i] < S.dead) return i; return -1; }
  private shoot(i: number, u: Unit, o: Unit) {
    const m = u.T.shot!, R = this.rng, X = this.x[i], Z = this.z[i], y0 = this.g.y(X, Z) + (u.T.kind === 'elephant' ? 3.5 : this.mounted[i] ? 2.2 : this.low[i] === 2 ? 0.45 : this.low[i] ? 1.05 : 1.45), sp = m.spread * (1.5 - u.T.skill * 0.7) * (1 + Math.min(1.2, u.smoke * 0.02)) * (u.speed > 1 ? 1.8 : 1) * mix(1.35, 1, this.sta[i]), chest = (t: number) => this.g.y(this.x[t], this.z[t]) + (this.low[t] === 2 ? 0.28 : this.low[t] ? 0.75 : 1.1);
    if (m.kind === 'ball' || m.kind === 'bullet' || m.kind === 'auto') { // he tries three men, and keeps his shot when there is always a friend in between
      for (let k = 0, n = m.kind === 'auto' ? 4 : 1; k < 3; k++) { const t = this.aimAt(o); if (t < 0) break; const dx = this.x[t] - X, dz = this.z[t] - Z, d = len(dx, dz) || 1, a = atan2(dx, dz), up = (chest(t) - y0) / d; let b = 0; while (b < n && this.ray(i, X, y0, Z, a + R.gauss() * sp, up + R.gauss() * sp * 0.6, m.range * 1.8, m.dmg, m.pen, m.kind === 'ball' ? 0 : 1, d)) b++; if (!b) continue; u.shown = true; this.ammo[i]--; this.cd[i] = m.reload * R.range(0.85, 1.2); this.does(i, A.fire); u.smoke += m.kind === 'ball' ? 1 : 0.06; if (this.ammo[i] > 0 && m.kind === 'ball') this.actT[i] = this.tick; return; }
      this.does(i, A.none); this.cd[i] = R.range(0.6, 1.8); return;
    }
    const t = this.aimAt(o); this.ammo[i]--; this.cd[i] = (m.reload - (m.kind === 'arrow' ? 0.72 : 0)) * R.range(0.85, 1.2); if (t < 0) return; let dx = this.x[t] - X, dz = this.z[t] - Z; const d = len(dx, dz) || 1, y1 = chest(t); let a = atan2(dx, dz);
    this.until[i] = -2; const lead = d / m.speed; dx += this.vx[t] * lead * 0.8; dz += this.vz[t] * lead * 0.8; a = atan2(dx, dz) + R.gauss() * sp; const D = len(dx, dz), g = 9.81, v = m.speed, h = y1 - y0, k = v * v, q = k * k - g * (g * D * D + 2 * h * k); let tan = q > 0 ? (k - Math.sqrt(q)) / (g * D) : 1, V = v; if (m.kind === 'arrow' && D > 45 && this.slot[i] >= u.files) { tan = 0.55 + 0.35 * clamp((D - 45) / 50, 0, 1); V = Math.min(v, Math.sqrt((g * D * D * (1 + tan * tan)) / Math.max(1, 2 * (D * tan - h)))) * (1 + R.gauss() * sp * 0.8); } else tan *= 1 + R.gauss() * sp * 0.9; const c = 1 / Math.sqrt(1 + tan * tan); this.launch(X, y0, Z, sin(a) * V * c, V * c * tan, cos(a) * V * c, PROJ[m.kind as 'arrow'], m.dmg, m.pen, u.side, u.i);
  }
  launch(x: number, y: number, z: number, vx: number, vy: number, vz: number, kind: number, dmg: number, pen: number, side: number, unit: number) { if (this.pn >= 4095) return; const p = this.pn++; this.px[p] = x; this.py[p] = y; this.pz[p] = z; this.pvx[p] = vx; this.pvy[p] = vy; this.pvz[p] = vz; this.pk[p] = kind; this.pd[p] = dmg; this.pp[p] = pen; this.ps[p] = side; this.pu[p] = unit; this.page[p] = 0; this.pid[p] = this.pseq = (this.pseq + 1) % 8192; this.emit(E.arrow, this.pid[p], x, y, z, vx, vy, vz, kind); }
  // straight shot from a firearm. false: a friend is in the way, so he does not fire
  ray(i: number, x: number, y: number, z: number, a: number, rise: number, range: number, dmg: number, pen: number, kind: number, near: number): boolean {
    const dx = sin(a), dz = cos(a), side = this.sd[i], { st, sd, head, next } = this; let d = 0.9, hit = -1, stop = range;
    while (d < range) { const X = x + dx * d, Z = z + dz * d, Y = y + rise * d - 0.00012 * d * d; if ((d | 0) % 3 === 0 && d > 12 && this.g.y(X, Z) > Y) { stop = d; break; } if (this.g.k(X, Z) === G.wood && this.rng.chance(0.03)) { stop = d; break; } const c = this.cell(X, Z); for (let j = head[c]; j >= 0; j = next[j]) { if (j === i || st[j] >= S.dead) continue; const pal = !this.hostile[side][sd[j]]; if (pal && (d < 2.5 || d > near - 1.5 || (d < 14 && this.un[j] === this.un[i]))) continue; const ax = this.x[j] - X, az = this.z[j] - Z, t = ax * dx + az * dz; if (t < -1.1 || t > 1.1) continue; const q = Math.abs(ax * dz - az * dx), R = this.half[j] ? this.r[j] + 0.25 : 0.24; if (q > R) continue; const tall = this.half[j] ? 2.4 : this.low[j] === 2 ? 0.52 : this.low[j] ? 1.2 : 1.75, top = this.g.y(this.x[j], this.z[j]) + tall; if (Y > top || Y < top - tall * 0.97) continue; if (pal) return false; if (this.rng.chance(COVER[this.g.k(this.x[j], this.z[j])] * (this.st[j] <= S.fight ? 1 : 0.4))) { this.units[this.un[j]].shock += 0.05; continue; } hit = j; break; } if (hit >= 0) { stop = d; break; } d += 1.6; }
    this.emit(E.shot, x, y, z, a, rise, stop, kind, i); if (hit >= 0) { const T = this.units[this.un[hit]].T; const s = T.cover ?? T.shield; if (T.kind !== 'tank' && this.rng.chance(s * 0.12)) return true; this.hurt(hit, dmg * this.rng.range(0.7, 1.4) * mix(1, 0.7, clamp(d / range, 0, 1)), pen, dx, dz, 0.9, i, 4); }
    return true;
  }
  private fly() {
    const { px, py, pz, pvx, pvy, pvz, pk } = this; for (let p = this.pn - 1; p >= 0; p--) {
      const k = pk[p], ox = px[p], oy = py[p], oz = pz[p]; pvy[p] -= 9.81 * DT; const nx = ox + pvx[p] * DT, ny = oy + pvy[p] * DT, nz = oz + pvz[p] * DT; this.page[p] += DT; let end = false; const gy = this.g.y(nx, nz), v = Math.sqrt(pvx[p] * pvx[p] + pvy[p] * pvy[p] + pvz[p] * pvz[p]);
      if (Math.min(oy, ny) - gy < 3.4 && this.page[p] > 0.1) { const sn = Math.max(1, Math.ceil((v * DT) / 1.2)); for (let s = 1; s <= sn && !end; s++) { const t = s / sn, X = ox + (nx - ox) * t, Y = oy + (ny - oy) * t, Z = oz + (nz - oz) * t; end = this.touch(p, k, X, Y, Z, v); } if (end && k >= PROJ.ball) end = k === PROJ.shell || Math.abs(pvx[p]) + Math.abs(pvz[p]) < 16; }
      px[p] = nx; py[p] = ny; pz[p] = nz;
      if (!end && ny <= gy) { if (k === PROJ.ball) { const h = len(pvx[p], pvz[p]); if (h < 22 || this.g.k(nx, nz) === G.deep || this.g.k(nx, nz) === G.mud) { end = true; this.emit(E.bounce, this.pid[p], nx, gy, nz, 1); } else { py[p] = gy + 0.05; pvy[p] = Math.abs(pvy[p]) * 0.42 + 0.5; pvx[p] *= 0.76; pvz[p] *= 0.76; this.emit(E.bounce, this.pid[p], nx, gy, nz, 0, pvx[p], pvy[p], pvz[p]); } } else { end = true; if (k === PROJ.shell) this.burst(nx, gy, nz, this.pd[p], 5.5, this.ps[p], this.pu[p]); else this.emit(E.stick, this.pid[p], nx, gy, nz, this.g.k(nx, nz) === G.deep || this.g.k(nx, nz) === G.shallow ? 3 : 0); } }
      const h = this.g.size / 2 + 60; if (!end && (Math.abs(nx) > h || Math.abs(nz) > h || this.page[p] > 14)) { end = true; this.emit(E.stick, this.pid[p], nx, ny, nz, 3); }
      if (end) { const q = --this.pn; for (const a of [px, py, pz, pvx, pvy, pvz, this.pd, this.pp, this.page]) a[p] = a[q]; pk[p] = pk[q]; this.ps[p] = this.ps[q]; this.pid[p] = this.pid[q]; this.pu[p] = this.pu[q]; }
    }
  }
  private touch(p: number, k: number, X: number, Y: number, Z: number, v: number): boolean {
    const { st, sd, head, next } = this, ball = k >= PROJ.ball, side = this.ps[p], h = this.g.size / 2, ci = clamp(((X + h) / CELL) | 0, 0, this.gw - 1), cj = clamp(((Z + h) / CELL) | 0, 0, this.gh - 1), l = Math.max(0.1, len(this.pvx[p], this.pvz[p])), dx = this.pvx[p] / l, dz = this.pvz[p] / l;
    for (let b = Math.max(0, cj - 1); b <= Math.min(this.gh - 1, cj + 1); b++) for (let a = Math.max(0, ci - 1); a <= Math.min(this.gw - 1, ci + 1); a++) for (let j = head[a + b * this.gw]; j >= 0; j = next[j]) {
      if (st[j] >= S.dead) continue; const foe = this.hostile[side][sd[j]]; if (!foe && (this.page[p] < 0.5 || this.un[j] === this.pu[p])) continue; const ax = this.x[j] - X, az = this.z[j] - Z, R = (this.half[j] ? this.r[j] + 0.35 : 0.3) + (ball ? 0.12 : 0); if (ax * ax + az * az > R * R) continue; const base = this.g.y(this.x[j], this.z[j]), top = base + (this.half[j] > 1 ? 3.1 : this.half[j] ? 2.45 : st[j] === S.down || this.low[j] === 2 ? 0.52 : this.low[j] ? 1.25 : 1.78); if (Y > top || Y < base) continue; if (!foe && this.rng.chance(0.85)) continue; const u = this.units[this.un[j]], T = u.T; const by = this.units[this.pu[p]].first;
      if (ball) { if (k === PROJ.shell) { this.burst(X, base, Z, this.pd[p], 5.5, side, this.pu[p]); return true; } this.hurt(j, this.pd[p] * clamp(v / 90, 0.4, 1.3), 0.95, dx, dz, 5, by, 5); this.pvx[p] *= 0.86; this.pvz[p] *= 0.86; continue; }
      if (this.rng.chance(COVER[this.g.k(this.x[j], this.z[j])])) continue; const into = Math.abs(wrap(atan2(-dx, -dz) - this.yaw[j])), sh = st[j] === S.flee || st[j] === S.down ? 0 : (T.cover ?? T.shield) * (into < 1.1 ? 1 : into < 2 ? 0.35 : 0) * (u.shape === 'wall' ? 1.2 : 1) * (1 - (this.units[this.pu[p]].T.shot?.bite ?? 0)); if (this.rng.chance(Math.min(0.92, sh))) { this.emit(E.stick, this.pid[p], X, Y, Z, 2, j); if (st[j] <= S.fight && this.rng.chance(0.4) && this.hitAt[j] < 0) this.does(j, A.block); u.shock += 0.02; return true; }
      if (this.rng.chance(T.armour * (1 - this.pp[p]) * 0.65)) { this.emit(E.stick, this.pid[p], X, Y, Z, 3, j); this.emit(E.clang, X, Z, 1, this.pd[p]); u.shock += 0.02; return true; }
      this.emit(E.stick, this.pid[p], X, Y, Z, 1, j); this.hurt(j, this.pd[p] * this.rng.range(0.6, 1.4), this.pp[p], dx, dz, k === PROJ.javelin ? 1.4 : 0.7, by, 4); return true;
    } return false;
  }
  burst(x: number, y: number, z: number, dmg: number, R: number, side: number, unit: number) { this.emit(E.boom, x, y, z, R); const h = this.g.size / 2, c = Math.ceil(R / CELL), ci = clamp(((x + h) / CELL) | 0, 0, this.gw - 1), cj = clamp(((z + h) / CELL) | 0, 0, this.gh - 1); void side; for (let b = Math.max(0, cj - c); b <= Math.min(this.gh - 1, cj + c); b++) for (let a = Math.max(0, ci - c); a <= Math.min(this.gw - 1, ci + c); a++) for (let j = this.head[a + b * this.gw]; j >= 0; j = this.next[j]) { if (this.st[j] >= S.dead) continue; const dx = this.x[j] - x, dz = this.z[j] - z, d = len(dx, dz); if (d > R) continue; const f = 1 - d / R, T = this.units[this.un[j]].T; if (this.rng.chance(COVER[this.g.k(this.x[j], this.z[j])] * 0.8 + (this.low[j] === 2 ? 0.45 : 0))) continue; this.hurt(j, dmg * f * this.rng.range(0.6, 1.5) * (T.kind === 'tank' ? 0.8 : 1), 0.7, dx / (d || 1), dz / (d || 1), 2 + f * 4, this.units[unit]?.first ?? -1, 6); if (this.st[j] < S.dead && f > 0.35 && !this.mounted[j] && T.kind === 'foot') this.fell(j, (dx / (d || 1)) * f * 5, (dz / (d || 1)) * f * 5, 2.4); } }

  // ---------- artillery
  private serve(u: Unit, init: boolean) {
    for (const gi of u.guns) { const g = this.guns[gi], T = this.setup.guns[g.type]; if (init || (this.tick + gi) % (T.rapid ? 20 : 10) === 0) { let live = 0; const P = posts(T, (this.tick - g.fired) * DT, g.load / g.full); g.crew.forEach((i, q) => { if (this.st[i] <= S.fight) live++; const a = P[q % P.length], s = sin(g.yaw), c = cos(g.yaw), wx = g.x + a[0] * c + a[1] * s, wz = g.z - a[0] * s + a[1] * c, k = this.slot[i]; if (k >= 0) { const us = sin(u.face), uc = cos(u.face), rx = wx - u.ax, rz = wz - u.az; u.ox[k] = rx * uc - rz * us - this.jx[i]; u.oz[k] = rx * us + rz * uc - this.jz[i]; } this.rel[i] = g.yaw + a[2]; }); g.live = live >= Math.min(2, T.crew); if (init) for (const i of g.crew) { const p = this.place(u, this.slot[i]); this.x[i] = p[0]; this.z[i] = p[1]; this.yaw[i] = this.rel[i]; } }
      if (init || u.broken || !g.live || u.contact > 0.25 || this.still) { g.burst = 0; continue; } if (g.burst > 0) { this.rattle(g, T, u); continue; } let crew = 0; for (const i of g.crew) if (this.st[i] === S.form) crew++; g.load -= DT * clamp(crew / T.crew, 0.3, 1);
      if (g.load > 0) continue;
      let b: Unit | null = null, bk = 1e9; for (const o of this.units) { if (!this.hostile[u.side][o.side] || o.alive <= 0 || this.st[o.first] === S.wait) continue; const dx = o.cx - g.x, dz = o.cz - g.z, d = len(dx, dz); if (d > T.range || !this.spotted(o, d) || d < (T.min ?? 6) || Math.abs(wrap(atan2(dx, dz) - u.face)) > 0.85) continue; if (u.holdFire && d - o.rad > u.holdFire) continue; if (this.mixed(o, u.side) && d > 20) continue; if ((T.shell || T.lob) && this.units.some(f => f.side === u.side && f !== u && f.alive > 0 && !f.broken && this.st[f.first] !== S.wait && len(f.cx - o.cx, f.cz - o.cz) < f.rad + o.rad + 9 && this.gap(f, o) < 8)) continue; if (!T.shell && !this.g.sees(g.x, this.g.y(g.x, g.z) + 1.4, g.z, o.cx, this.g.y(o.cx, o.cz) + 1.5, o.cz)) continue; let k = d - o.ready * 0.35 + (o.broken ? 90 : 0) - (o.T.kind === 'tank' && T.ball > 400 ? 200 : 0) + (o.T.kind === 'tank' && T.rapid ? 900 : 0); if (k < bk && (T.lob || !this.blocked(u, g.x, g.z, o.cx, o.cz, 1))) { bk = k; b = o; } } if (!b) continue; const want = atan2(b.cx - g.x, b.cz - g.z); if (Math.abs(wrap(want - g.yaw)) > 0.03) { g.yaw = wrap(turnTo(g.yaw, want, 0.35 * DT)); continue; } this.discharge(g, gi, T, u, b);
    }
  }
  private rattle(g: Gun, T: GunType, u: Unit) { // one step of a machine-gun burst, walked along the target
    g.burst--; g.heat += T.rapid! * DT; if (g.burst % 9 === 0) { const o = u.mark >= 0 ? this.units[u.mark] : null, t = o && o.alive > 0 ? this.aimAt(o) : -1; if (t >= 0) { g.ax = this.x[t]; g.az = this.z[t]; } } const y = this.g.y(g.x, g.z) + 0.75, dx = g.ax - g.x, dz = g.az - g.z, d = len(dx, dz) || 1, a = atan2(dx, dz); g.yaw = turnTo(g.yaw, a, 0.5 * DT); const by = g.crew.find(i => this.st[i] < S.dead) ?? u.first; if (g.burst % 12 === 0) for (const i of g.crew) if (this.st[i] === S.form && this.low[i] === 3) this.does(i, A.fire);
    while (g.heat >= 1) { g.heat--; this.ray(by, g.x + sin(g.yaw), y, g.z + cos(g.yaw), g.yaw + this.rng.gauss() * T.spread, (this.g.y(g.ax, g.az) + 0.95 - y) / d + this.rng.gauss() * T.spread * 0.5, T.range * 1.3, 82, 0.9, 3, d); } if (!g.burst) { g.load = T.reload * this.rng.range(0.7, 1.3); g.fired = -1e9; }
  }
  private discharge(g: Gun, gi: number, T: GunType, u: Unit, o: Unit) {
    u.shown = true;
    if (T.rapid) { const t = this.aimAt(o); if (t < 0) return; u.mark = o.i; g.ax = this.x[t]; g.az = this.z[t]; g.burst = Math.floor(this.rng.range(30, 60)); g.heat = 0; g.fired = this.tick; this.emit(E.gun, gi, 2, g.burst); return; }
    const R = this.rng, t = this.aimAt(o); if (t < 0) return; const x = g.x + sin(g.yaw) * 1.5, z = g.z + cos(g.yaw) * 1.5, y = this.g.y(g.x, g.z) + 1.0, dx = this.x[t] - x, dz = this.z[t] - z, d = len(dx, dz), a = atan2(dx, dz), h = this.g.y(this.x[t], this.z[t]) + 0.9 - y; g.fired = this.tick; g.load = g.full = T.reload * R.range(0.85, 1.2);
    if (d < T.canister && ![-0.1, 0.1].some(q => this.blocked(u, g.x, g.z, g.x + sin(a + q) * d, g.z + cos(a + q) * d, 1))) { this.emit(E.gun, gi, 1); for (let k = 0; k < T.can; k++) this.ray(g.crew.find(i => this.st[i] < S.dead) ?? u.first, x, y, z, a + R.gauss() * 0.055, h / d + R.gauss() * 0.014, T.canister * 1.5, 52, 0.6, 2, d); return; }
    const armour = o.T.kind === 'tank'; this.emit(E.gun, gi, 0); const v = T.speed ?? (armour ? 260 : T.bolt ? 75 : T.shell ? 120 : 165), sp = T.spread; const k = v * v, q = k * k - 9.81 * (9.81 * d * d + 2 * (h - 0.5) * k), tan = q > 0 ? (T.lob ? k + Math.sqrt(q) : k - Math.sqrt(q)) / (9.81 * d) : T.speed ? 1 : 0.6, A2 = a + R.gauss() * sp, tn = tan + R.gauss() * sp * (T.lob ? 5 : 0.35), c = 1 / Math.sqrt(1 + tn * tn); this.launch(x, y, z, sin(A2) * v * c, v * c * tn, cos(A2) * v * c, (T.shell || T.ball > 400) && !armour ? PROJ.shell : T.bolt ? PROJ.bolt : PROJ.ball, T.ball > 400 && !armour ? 240 : T.ball, 0.9, u.side, u.i);
  }
  // is another tank of the same side in the line of fire
  private queue(i: number, x: number, z: number) { const X = this.x[i], Z = this.z[i], L = len(x - X, z - Z) || 1, dx = (x - X) / L, dz = (z - Z) / L; for (const o of this.units) { if (o.T.kind !== 'tank' || this.hostile[this.sd[i]][o.side]) continue; for (let j = o.first; j < o.first + o.n0; j++) { if (j === i || this.st[j] >= S.dead) continue; const ax = this.x[j] - X, az = this.z[j] - Z, t = ax * dx + az * dz; if (t > 2 && t < L - 4 && Math.abs(ax * dz - az * dx) < 2) return true; } } return false; }
  // every tank picks its own target, armour first
  private tanks(u: Unit) {
    if (u.alive <= 0 || this.st[u.first] === S.wait || this.still) return; const T = this.setup.guns[u.T.main!], R = this.rng; for (let i = u.first; i < u.first + u.n0; i++) {
      if (this.st[i] >= S.dead) continue; const X = this.x[i], Z = this.z[i], y = this.g.y(X, Z) + 2.1; if (this.cd[i] > 0) this.cd[i] -= DT; if ((this.tick + i) % 15 === 0 || (this.tg[i] >= 0 && this.st[this.tg[i]] >= S.dead)) { let b = -1, bk = 1e9; for (const o of this.units) { if (!this.hostile[u.side][o.side] || o.alive <= 0 || this.st[o.first] === S.wait) continue; const d0 = len(o.cx - X, o.cz - Z); if (d0 - o.rad > T.range || !this.spotted(o, d0 - o.rad)) continue; const arm = o.T.kind === 'tank'; for (let q = 0; q < (arm ? o.n0 : 3); q++) { const j = arm ? o.first + q : this.aimAt(o); if (j < 0 || this.st[j] >= S.dead) continue; const d = len(this.x[j] - X, this.z[j] - Z); if (d > T.range) continue; const k = d + (arm ? -160 : o.T.gun ? -90 : 0) + (o.broken ? 120 : 0) - (j === this.tg[i] ? 40 : 0); if (k < bk && this.g.sees(X, y, Z, this.x[j], this.g.y(this.x[j], this.z[j]) + 1.4, this.z[j]) && !this.queue(i, this.x[j], this.z[j])) { bk = k; b = j; } } } this.tg[i] = b; }
      const e = this.tg[i], want = e >= 0 ? wrap(atan2(this.x[e] - X, this.z[e] - Z) - this.yaw[i]) : 0; this.rel[i] = wrap(turnTo(this.rel[i], want, 0.55 * DT)); this.aim[i] = this.rel[i]; if (e < 0) continue; const dx = this.x[e] - X, dz = this.z[e] - Z, d = len(dx, dz) || 1, off = Math.abs(wrap(want - this.rel[i])), o = this.units[this.un[e]], arm = o.T.kind === 'tank', a = this.yaw[i] + this.rel[i], mov = len(this.vx[i], this.vz[i]);
      if (!arm && d < 190 && off < 0.12 && (this.tick + i * 7) % 60 < 34 && this.tick % 3 === 0) this.ray(i, X + sin(a) * 2, y - 0.2, Z + cos(a) * 2, a + R.gauss() * 0.02, (this.g.y(this.x[e], this.z[e]) + 1 - y + 0.2) / d + R.gauss() * 0.01, 260, 70, 0.8, 3, d);
      if (this.cd[i] > 0 || off > 0.03) continue; this.cd[i] = T.reload * R.range(0.85, 1.25); const v = arm ? 280 : 150, h = this.g.y(this.x[e], this.z[e]) + (arm ? 1.3 : 0.4) - y, sp = T.spread * (mov > 1 ? 2 : 1) * (1.4 - u.T.skill * 0.6), t2 = v * v, q = t2 * t2 - 9.81 * (9.81 * d * d + 2 * h * t2), tan = (q > 0 ? (t2 - Math.sqrt(q)) / (9.81 * d) : 0) + R.gauss() * sp * 0.4, A2 = a + R.gauss() * sp, c = 1 / Math.sqrt(1 + tan * tan); this.emit(E.tank, i, a); this.actT[i] = this.tick; this.launch(X + sin(a) * 4.2, y, Z + cos(a) * 4.2, sin(A2) * v * c, v * c * tan, cos(A2) * v * c, arm ? PROJ.ball : PROJ.shell, arm ? T.ball : 230, 0.9, u.side, u.i); }
  }

  // ---------- who is winning
  private strength(side: number, foe: boolean) { let n = 0, m = 0; for (const u of this.units) { if (foe ? !this.hostile[side][u.side] : this.hostile[side][u.side]) continue; m += u.n0; if (!u.broken && this.st[u.first] !== S.gone) n += u.ready; } return m ? n / m : 0; }
  inZone(zone: [number, number, number], side: number): [number, number] { let a = 0, b = 0; const r = zone[2] * zone[2]; for (let i = 0; i < this.n; i++) { if (this.st[i] > S.fight) continue; const dx = this.x[i] - zone[0], dz = this.z[i] - zone[1]; if (dx * dx + dz * dz > r) continue; if (this.hostile[side][this.sd[i]]) b++; else a++; } return [a, b]; }
  private lost(i: number, flight: boolean) { const s = this.st[i]; return s === S.dead || s === S.gone || s === S.stray || (flight && s === S.flee); }
  private away = 0;
  private against() { let n = 0; for (const u of this.units) if (this.hostile[0][u.side]) n += u.n0; return n || 1; }
  // takes everyone off the field who has crossed this edge, and counts them
  private gone(e: string, foe: boolean) { const h = this.g.size / 2 - 14; let out = 0; for (let i = 0; i < this.n; i++) if (this.hostile[0][this.sd[i]] === foe && this.st[i] <= S.fight) { const X = this.x[i], Z = this.z[i]; if ((e === 'n' && Z > h) || (e === 's' && Z < -h) || (e === 'e' && X < -h) || (e === 'w' && X > h)) { out++; this.st[i] = S.gone; const u = this.units[this.un[i]]; u.alive--; u.ready--; if (i === u.leader) u.leader = -1; } } return out; }
  private judge() {
    if (this.done) return; const t = this.tick * DT, G0 = this.setup.goal, mine = this.strength(0, false), theirs = this.strength(0, true) + (this.away ? this.away / this.against() : 0), end = (won: boolean, why: string) => { this.done = this.tick; this.reason = (won ? '+' : '-') + why; if (won) this.progress = 1; for (const u of this.units) if (!u.broken && this.hostile[0][u.side] !== won) for (let i = u.first; i < u.first + u.n0; i++) if (this.st[i] === S.form && this.rng.chance(0.75)) this.does(i, A.cheer); };
    for (const r of this.setup.rules ?? []) { if (r.kind === 'bar') { this.away += this.gone(r.edge, true); if (this.away / this.against() >= r.share) return end(false, 'bar'); continue; } const u = this.units.find(q => q.spec.id === r.unit); if (u && (u.leader >= 0 ? this.lost(u.leader, true) : u.alive <= 0)) { end(false, 'lost:' + r.unit); return; } }
    if (G0.kind === 'rout') { this.progress = clamp((1 - theirs) / G0.share, 0, 1); if (this.progress >= 1) return end(true, 'rout'); }
    if (G0.kind === 'kill') { const u = this.units.find(q => q.spec.id === G0.unit)!; const l = u.leader; const gone = l >= 0 ? this.lost(l, !!G0.flight) : u.alive <= 0; this.progress = Math.max(this.progress, clamp((1 - u.alive / u.n0) * 0.6 + (1 - theirs) * 0.35, 0, 0.98)); if (gone) return end(true, 'kill'); }
    if (G0.kind === 'last' || G0.kind === 'hold') { this.progress = clamp(t / G0.t, 0, 1); if (G0.kind === 'hold') { const [a, b] = this.inZone(G0.zone, 0); if (b > a * 1.2 && b > 6) { this.held += 0.5; if (this.held > 8) return end(false, 'zone'); } else this.held = Math.max(0, this.held - 0.25); } if (t >= G0.t) return end(true, 'time'); if (theirs < 0.12) return end(true, 'rout'); }
    if ((G0.kind === 'take' || G0.kind === 'exit') && theirs < 0.12) return end(true, 'rout'); if (G0.kind === 'take') { const [a, b] = this.inZone(G0.zone, 0); if (a > 8 && a > b * 3) { this.held += 0.5; } else this.held = Math.max(0, this.held - 0.5); this.progress = Math.max(this.progress, clamp(this.held / 10, 0, 0.99), clamp((1 - theirs) * 0.7, 0, 0.7)); if (this.held >= 10) return end(true, 'zone'); if (t >= G0.t) return end(false, 'time'); }
    if (G0.kind === 'exit') { this.exited[0] += this.gone(G0.edge, false); this.progress = clamp(this.exited[0] / this.men0[0] / G0.share, 0, 1); if (this.progress >= 1) return end(true, 'exit'); }
    const left = mine + this.exited[0] / Math.max(1, this.men0[0]); if (left < (G0.kind === 'last' ? G0.keep ?? 0.1 : 0.1)) return end(false, 'army'); if (t >= this.setup.time) return end(false, 'time');
  }

  // it is decided: the beaten side runs, or goes home in good order if only its time was up. then the firing stops
  private settle() {
    const won = this.reason[0] === '+', calm = ['time', 'exit', 'bar'].includes(this.reason.slice(1)), lim = this.g.size / 2 - 12; for (const u of this.units) {
      const lost = this.hostile[0][u.side] === won; u.rallied ||= lost; if (u.broken || u.alive <= 0 || this.st[u.first] === S.wait) continue; u.script = []; u.begun = true; if (lost && !calm) { this.breaks(u); continue; }
      if (!calm) continue; u.order = 'hold'; u.path = []; u.route = []; u.tgt = -1; u.pull = 0; if (!lost || u.T.gun || this.reason === '+exit' || this.reason === '-bar') continue;
      const hot = u.contact > 0.05, a = u.home + clamp(-u.cx / 200, -0.35, 0.35) * cos(u.home), d = u.T.kind === 'horse' ? 170 : 110; u.pull = this.tick + 90 * HZ; for (let i = u.first; i < u.first + u.n0; i++) if (this.st[i] === S.fight) { this.st[i] = S.form; this.tg[i] = -1; this.hitAt[i] = -1; this.does(i, A.none); }
      this.refront(u, a); this.goto(u, clamp(u.cx + sin(a) * d, -lim, lim), clamp(u.cz + cos(a) * d, -lim, lim), hot ? u.T.run * 0.62 : u.T.walk * 1.2);
    }
  }
  private get still() { return this.done > 0 && this.tick > this.done + 2.5 * HZ; } // nobody shoots any more

  // one row per unit for the screens: alive, ready, fleeing, kills, morale, flags, centre x and z, facing, half width, half depth, gap to the enemy, share in contact, ammunition left, killed
  unitState(out: Float32Array) { let o = 0; for (const u of this.units) { const L = u.leader; out[o] = u.alive; out[o + 1] = u.ready; out[o + 2] = u.fleeing; out[o + 3] = u.kills; out[o + 4] = u.mor; out[o + 5] = (u.broken ? 1 : 0) + (this.st[u.first] === S.wait ? 2 : 0) + (u.speed > 0.3 ? 4 : 0) + (u.charging ? 8 : 0) + (L >= 0 && this.st[L] < S.dead ? 16 : 0) + u.side * 32; out[o + 6] = u.cx; out[o + 7] = u.cz; out[o + 8] = u.face; out[o + 9] = u.hw; out[o + 10] = u.hd; out[o + 11] = u.near; out[o + 12] = u.contact; out[o + 13] = u.T.shot ? u.ammo / (u.T.shot.ammo * u.n0) : 0; out[o + 14] = u.lost; o += USTATE; } }
  gunState(out: Float32Array) { let o = 0; for (const g of this.guns) { out[o] = g.x; out[o + 1] = g.z; out[o + 2] = g.yaw; out[o + 3] = g.fired; out[o + 4] = g.live ? 1 : 0; out[o + 5] = this.units[g.unit].i; out[o + 6] = g.load / g.full; o += GSTATE; } }
  // position, heading and pose of everyone, ready to hand to the renderer
  snapshot(out: Float32Array) { for (let i = 0, o = 0; i < this.n; i++, o += SNAP) { out[o] = this.x[i]; out[o + 1] = this.z[i]; out[o + 2] = this.yaw[i]; out[o + 3] = this.st[i] + this.act[i] * 8 + this.mounted[i] * 256 + this.wpn[i] * 1024 + this.sd[i] * 2048 + (this.ammo[i] > 0 ? 16384 : 0) + (this.slot[i] >= 0 && this.slot[i] < this.units[this.un[i]].files ? 32768 : 0) + (this.low[i] || this.laid[i]) * 65536; out[o + 4] = this.actT[i]; out[o + 5] = this.hp[i]; out[o + 6] = this.aim[i]; } }
}
void TAU;
