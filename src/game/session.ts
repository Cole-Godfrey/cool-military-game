// one sitting at a battle: loading it, setting up the line, watching it fought out, and the reckoning afterwards.
import { batch, signal } from '@preact/signals';
import * as THREE from 'three';
import type { Marks as MarksT, MarkSet, Pt } from '../render/marks.ts';
import { Marks } from '../render/marks.ts';
import { World } from '../render/world.ts';
import type { Ground } from '../sim/ground.ts';
import { E, ESTRIDE, GSTATE, HZ, S, type Sim, SNAP, U, USTATE } from '../sim/sim.ts';
import type { Kind, Orders, SideSpec, UnitSpec } from '../sim/types.ts';
import type { FromWorker, Tick, ToWorker } from '../sim/worker.ts';
import type { Field } from '../world/field.ts';
import type { Battle, Plan, Play } from './battle.ts';
import { BATTLES } from './battles/index.ts';
import { eye, type Lens, project, Rig, type View } from './camera.ts';
import { dayNo, draft, type Pick, recOf, record, save, type Rec, type Try } from './daily.ts';
import { Director } from './director.ts';
import { fits } from './fit.ts';
import { applyPlan, groundOf, hash, newSim, sidesFor } from './setup.ts';
import { TROOPS } from './troops.ts';
import { asset } from '../shared/asset.ts';

export type Phase = 'load' | 'brief' | 'plan' | 'fight' | 'over';
export interface UnitView { i: number; id: string; name: string; what: string; kind: Kind; shot: boolean; side: number; mine: boolean; color: string; n: number; alive: number; ready: number; kills: number; lost: number; mor: number; broken: boolean; gone: boolean; waiting: boolean; arrive?: number; moving: boolean; charging: boolean; boss: boolean; leader?: string; note?: string; fixed: boolean; x: number; z: number; yaw: number; hw: number; hd: number; ammo: number; contact: number; first: number }
export interface Line { id: number; t: number; text: string; color: string; loud: boolean }
export interface Outcome { won: boolean; why: string; secs: number; mine: Count; theirs: Count; units: UnitView[]; broke: Record<string, number>; rec: Rec; replay: boolean }
export interface Count { n: number; dead: number; fled: number; stand: number }

export const ui = {
  phase: signal<Phase>('load'), load: signal(0), error: signal(''), battle: signal<Battle>(BATTLES[0]), me: signal(0), day: signal<number | null>(null), units: signal<UnitView[]>([]), sel: signal<string | null>(null), plan: signal<Plan>({}), route: signal(false), bad: signal(false), undo: signal(0),
  speed: signal(1), paused: signal(false), time: signal(0), progress: signal(0), feed: signal<Line[]>([]), out: signal<Outcome | null>(null), shown: signal(false), cam: signal<'free' | 'follow' | 'film'>('free'), replay: signal(false), fps: signal(0),
};
export const play = (): Play => ui.battle.value.sides[ui.me.value].play!;

// how long the screen takes between two pictures, watched while the loading screen is up
const beats: number[] = []; if (typeof requestAnimationFrame === 'function') { let last = 0; const beat = (t: number) => { if (last) beats.push((t - last) / 1000); last = t; if (beats.length < 60) requestAnimationFrame(beat); }; requestAnimationFrame(beat); }
const refresh = () => (beats.length < 8 ? 1 / 60 : beats.slice().sort((a, b) => a - b)[beats.length >> 2]);

const wrap = (a: number) => a - 6.283185307 * Math.floor(a / 6.283185307 + 0.5), deg = 180 / Math.PI;
const finger = matchMedia('(pointer: coarse)').matches; // handles are bigger for fingers
export class Session {
  world!: World; rig!: Rig; marks!: MarksT; field!: Field; ground!: Ground; sides: SideSpec[] = []; specs: { spec: UnitSpec; side: number; first: number; n: number }[] = []; private worker!: Worker; private queue: Tick[] = []; private back: Float32Array[] = []; private flying = 0; private run = 0; private acc = 0; private raf = 0; private last = 0; private dead = false; private sim0!: Sim; private lineId = 0; private uiT = 0; private overAt = 0; private slow = 0; private fast = 0; director!: Director; onTags: ((s: Session) => void) | null = null; onSign: ((e: PointerEvent | WheelEvent, u: UnitView) => void) | null = null; onEvents: ((ev: Float32Array, t: Tick) => void) | null = null; onPhase: ((p: Phase) => void) | null = null; onTap: ((k: number) => void) | null = null; onFrame: ((dt: number) => void) | null = null;
  // how much of each edge the panels cover, in pixels: left, top, right, bottom
  private edges = [0, 0, 0, 0]; get cover() { return this.edges; } set cover(c: number[]) { const d = c.some((v, i) => Math.abs(v - this.edges[i]) > 6); this.edges = c; if (d) this.rehome(); }
  private aim: [number, number] = [0, 0]; private stood: Record<string, number> | null = null; // the view we chose, until the player moves the camera
  private rehome() { const a = this.stood, b = this.rig?.want; if (a && ui.phase.value === 'plan' && a.x === b.x && a.z === b.z && a.yaw === b.yaw && a.dist === b.dist) this.home(); }
  size = [1, 1]; private k = 1; private kDrawn = 0; private redraw = true; ro!: ResizeObserver; private exited = 0; private broke: Record<string, number> = {}; hands = 0; // when the player last moved the camera
  constructor(private canvas: HTMLCanvasElement) {}

  // ---------- opening
  private opened = dayNo();
  async open(p: Pick, day: number | null) {
    this.opened = dayNo(); const b = BATTLES.find(q => q.id === p.battle)!, rec = recOf(day, p); batch(() => { ui.phase.value = 'load'; ui.load.value = 0; ui.battle.value = b; ui.me.value = p.side; ui.day.value = day; ui.sel.value = null; ui.plan.value = rec.plan ?? {}; ui.undo.value = 0; ui.out.value = null; ui.shown.value = false; ui.replay.value = false; ui.error.value = ''; });
    this.worker = new Worker(new URL('../sim/worker.ts', import.meta.url), { type: 'module' }); const fieldReady = new Promise<Field>((ok, no) => { this.worker.onmessage = (e: MessageEvent<FromWorker>) => { const m = e.data; if (m.t === 'field') ok(m.field); else if (m.t === 'error') { no(new Error(m.why)); this.fail(m.why); } else this.take(m.run, m.list); }; this.worker.onerror = e => no(new Error(e.message)); }); this.send({ t: 'field', id: b.id, land: asset(`land/${b.id}.bin`) }); this.field = await fieldReady; if (this.dead) return; ui.load.value = 0.1;
    this.ground = groundOf(this.field); this.sides = sidesFor(b, p.side, {}); let first = 0; this.specs = this.sides.flatMap((s, side) => s.units.map(spec => { const n = spec.men + (spec.leader ? 1 : 0), o = { spec, side, first, n }; first += n; return o; }));
    this.world = new World(this.canvas, b, this.field, this.quality()); this.fit(); await this.world.load(this.sides, f => (ui.load.value = 0.1 + f * 0.9)); if (this.dead) return this.close();
    this.marks = new Marks(this.world.frame, this.world.height); this.rig = new Rig(this.world.frame.cam, this.world.height, b.field.size / 2 - 4); this.director = new Director(this); this.preview(); this.director.brief(0); this.centre(1); this.rig.update(1); this.world.update(1, 0); this.world.draw(0.016); ui.phase.value = 'brief'; this.onPhase?.('brief'); this.ro = new ResizeObserver(() => this.fit()); this.ro.observe(this.canvas); this.last = performance.now(); this.raf = requestAnimationFrame(this.frame); void this.world.finish(() => this.dead);
  }
  private quality() { const q = save.value.quality; if (q) return q; const small = Math.min(screen.width, screen.height) < 700 || (navigator.hardwareConcurrency ?? 8) < 6; return small ? 0.5 : 1; }
  private fail(why: string) { ui.error.value = why; console.error(why); }
  private send(m: ToWorker, tr: Transferable[] = []) { this.worker.postMessage(m, tr); }
  fit() { const w = Math.max(2, this.canvas.clientWidth), h = Math.max(2, this.canvas.clientHeight); this.size = [w, h]; this.world?.frame.size(w, h, Math.min(2, devicePixelRatio || 1)); this.rehome(); }
  close() { this.dead = true; cancelAnimationFrame(this.raf); this.ro?.disconnect(); this.worker?.terminate(); if (this.world) { this.world.frame.r.dispose(); this.world.frame.r.forceContextLoss(); } }

  // ---------- setting up
  get seed() { return hash(ui.battle.value.id + ':' + ui.me.value) & 0x7fffffff; }
  // your own late units can be placed too, so they are shown
  preview(plan = ui.plan.value) {
    const s = (this.sim0 = newSim(ui.battle.value, ui.me.value, plan, this.ground, this.seed)), snap = new Float32Array(s.n * SNAP); s.snapshot(snap); this.specs.forEach((q, i) => { const u = s.units[i], late = !q.side && !!q.spec.arrive && !q.spec.fixed; if (late || (q.side && q.spec.hidden)) for (let k = u.first; k < u.first + u.n0; k++) snap[k * SNAP + 3] = late ? S.form : S.wait; }); this.world.reset(snap); const st = new Float32Array(s.units.length * USTATE); s.unitState(st); this.guns(s); this.views(st, true); this.redraw = true;
  }
  private guns(s: Sim) { const g = new Float32Array(s.guns.length * GSTATE); s.gunState(g); this.world.guns.set(g, true); }
  private views(st: Float32Array, setup = false) {
    const b = ui.battle.value; ui.units.value = this.specs.map((q, i) => { const o = i * USTATE, f = st[o + 5], side = f >> 5, T = TROOPS[q.spec.troop]; return { i, id: q.spec.id, name: q.spec.name, what: T.name, kind: T.kind, shot: !!T.shot && !T.shot.close, side, mine: q.side === 0, color: this.sides[side].color, n: q.n, alive: st[o], ready: st[o + 1], lost: st[o + 14], kills: st[o + 3], mor: st[o + 4], broken: !!(f & 1), gone: st[o] <= 0, waiting: setup && !q.side && !q.spec.fixed ? false : !!(f & 2) || (setup && !!q.side && !!q.spec.hidden), arrive: q.spec.arrive, moving: !!(f & 4), charging: !!(f & 8), boss: !!(f & 16), leader: q.spec.leader?.name, note: q.spec.note, fixed: !!q.spec.fixed, x: st[o + 6], z: st[o + 7], yaw: st[o + 8], hw: st[o + 9], hd: st[o + 10], ammo: st[o + 13], contact: st[o + 12], first: q.first }; }); void b;
  }
  specOf(id: string): UnitSpec { const s = this.sides[0].units.find(u => u.id === id)!; return applyPlan(s, ui.plan.value[id]); }
  view(id: string | null) { return id ? ui.units.value.find(u => u.id === id && u.mine) ?? null : null; }
  // change part of a unit's plan and show it at once
  set(id: string, p: Plan[string]) { const old = ui.plan.value[id] ?? {}, n = { ...old, ...p, orders: { ...old.orders, ...p.orders } }, plan = { ...ui.plan.value, [id]: n }; this.preview(plan); const ok = this.fits(id); ui.bad.value = !ok; if (ok) this.change(plan, [id, ...Object.keys(p), ...Object.keys(p.orders ?? {})].join()); return ok; }
  // every change is kept and can be taken back. one drag counts as one change
  private past: Plan[] = []; private what = ''; private when = 0; private saving = 0;
  private change(plan: Plan, what: string) { const t = performance.now(); if (what !== this.what || t - this.when > 900) this.past = [...this.past.slice(-99), ui.plan.value]; this.what = what; this.when = t; ui.undo.value = this.past.length; ui.plan.value = plan; this.store(); }
  undo() { const p = this.past.pop(); if (!p) return; this.what = ''; ui.undo.value = this.past.length; ui.plan.value = p; ui.bad.value = false; this.preview(); this.store(); }
  private store() { const d = ui.day.value, p = { battle: ui.battle.value.id, side: ui.me.value }, plan = ui.plan.value; clearTimeout(this.saving); this.saving = window.setTimeout(() => draft(d, p, plan), 300); }
  settle() { this.what = ''; if (ui.bad.value) { ui.bad.value = false; this.preview(); } } // let go of a unit in a bad place and it goes back
  clearPlan() { if (!Object.keys(ui.plan.value).length) return; this.change({}, 'reset'); ui.bad.value = false; this.preview(); }
  private fits(id: string): boolean {
    const own = this.sim0.units.filter((_, i) => !this.specs[i].side), me = own.findIndex(u => u.spec.id === id); return fits(own[me], this.specs[me].spec, own.map((box, i) => ({ box, spec: this.specs[i].spec })), play().zone, (x, z) => this.ground.open(x, z));
  }
  addPoint(id: string, g: Pt) { const o = this.specOf(id).orders ?? {}, path = [...(o.path ?? []), g].slice(-8); this.set(id, { orders: { path, do: o.do ?? 'hold' } }); }
  // where a point of the field shows on the screen
  private tmp = new THREE.Vector3(); screen(x: number, z: number, up: number): [number, number] | null { const v = this.tmp.set(x, this.world.height(x, z) + up, z).applyMatrix4(this.world.frame.vp); if (v.z > 1 || v.z < -1) return null; return [(v.x * 0.5 + 0.5) * this.size[0], (0.5 - v.y * 0.5) * this.size[1]]; }
  // the ground under a point of the screen
  pick(sx: number, sy: number): Pt | null {
    const cam = this.world.frame.cam, r = this.canvas.getBoundingClientRect(), v = new THREE.Vector3(((sx - r.left) / r.width) * 2 - 1, 1 - ((sy - r.top) / r.height) * 2, 0.5).unproject(cam).sub(cam.position).normalize(), p = cam.position; if (v.y > 0.2) return null; let t = 0.5, prev = 0.5; for (let i = 0; i < 400; i++) { const y = p.y + v.y * t, h = this.world.height(p.x + v.x * t, p.z + v.z * t); if (y < h) { let a = prev, b = t; for (let k = 0; k < 12; k++) { const m = (a + b) / 2; if (p.y + v.y * m < this.world.height(p.x + v.x * m, p.z + v.z * m)) b = m; else a = m; } return [p.x + v.x * b, p.z + v.z * b]; } prev = t; t += Math.max(0.4, (y - h) * 0.45); if (t > 1500) return null; } return null;
  }
  unitAt(x: number, z: number, mine: boolean, pad = 1.2): UnitView | null { let b: UnitView | null = null, bd = 1e9; for (const u of ui.units.value) { if (u.gone || u.waiting || (mine && !u.mine)) continue; const dx = x - u.x, dz = z - u.z, c = Math.cos(u.yaw), s = Math.sin(u.yaw), a = Math.abs(dx * c - dz * s) - u.hw, q = Math.abs(dx * s + dz * c) - u.hd, d = Math.max(a, q); if (d < pad * this.k && d < bd) { bd = d; b = u; } } return b; }
  // handles around the chosen unit: one in front to turn it, one on each flank to widen it
  handles(u: UnitView): { turn: Pt; left: Pt; right: Pt } { const c = Math.cos(u.yaw), s = Math.sin(u.yaw), f = u.hd + 5.5 * this.k, w = u.hw + 2.6 * this.k; return { turn: [u.x + f * s, u.z + f * c], left: [u.x - w * c, u.z + w * s], right: [u.x + w * c, u.z - w * s] }; }
  get lineK() { return this.k; }

  // ---------- fighting
  begin(plan = ui.plan.value, replay = false) {
    batch(() => { ui.phase.value = 'fight'; ui.sel.value = null; ui.route.value = false; ui.paused.value = false; ui.time.value = 0; ui.progress.value = 0; ui.feed.value = []; ui.out.value = null; ui.shown.value = false; ui.replay.value = replay; ui.bad.value = false; }); this.preview(plan); this.run++; this.queue = []; this.flying = 0; this.acc = 0; this.still = 0; this.overAt = 0; this.exited = 0; this.sideNow = []; this.broke = {}; this.redraw = true; this.send({ t: 'start', me: ui.me.value, plan, seed: this.seed, run: this.run }); this.ask(10); this.director.reset(); this.onPhase?.('fight');
  }
  again() { batch(() => { ui.phase.value = 'plan'; ui.shown.value = false; ui.out.value = null; ui.replay.value = false; ui.paused.value = false; ui.cam.value = 'free'; }); this.run++; this.queue = []; this.flying = 0; this.preview(); this.home(); this.onPhase?.('plan'); }
  toPlan() { ui.phase.value = 'plan'; this.home(); this.redraw = true; this.onPhase?.('plan'); }
  private ask(n: number) { this.flying += n; const back = this.back.splice(0); this.send({ t: 'run', ticks: n, run: this.run, back }, back.map(b => b.buffer)); }
  private take(run: number, list: Tick[]) { if (run !== this.run) return; this.flying -= list.length; for (const q of list) { this.queue.push(q); this.world.ahead(q.ev, (this.queue.length - this.acc) / HZ); } }
  // when nobody moves, shoots or falls for a while the clock runs faster, until something happens
  private still = 0;
  private get haste() { return this.overAt ? 1 : Math.max(1, Math.min(16, 1 + (this.still - 5) * 1.2)); }
  private busy(q: Tick) { if (q.ev.length) return true; for (let o = 0; o < q.units.length; o += USTATE) if ((q.units[o + 5] & 12) || q.units[o + 12] > 0.02 || q.units[o + 2] > 0) return true; return false; }
  private advance(dt: number) {
    this.acc += dt * HZ * this.haste; let last: Tick | null = null; while (this.acc >= 1) { const q = this.queue.shift(); if (!q) { this.acc = 0.999; break; } this.acc -= 1; const w = this.world; w.army.push(q.snap, q.tick); w.guns.set(q.guns, false); w.fx.now = w.time; w.events(q.ev); this.onEvents?.(q.ev, q); this.director.note(q.ev); for (let i = 0; i < q.ev.length; i += ESTRIDE) if (q.ev[i] === E.boom) this.rig.jolt(q.ev[i + 1], q.ev[i + 3], q.ev[i + 4]); this.tell(q); if (!this.busy(q)) this.still += 1 / HZ; else { if (this.still > 5) this.acc = 0; this.still = 0; } if (last) this.back.push(last.units); last = q; this.back.push(q.snap, q.guns); if (q.done && !this.overAt) this.finish(q); }
    const want = Math.ceil(ui.speed.value * this.haste * HZ * 0.22) + 5, have = this.queue.length + this.flying; if (have < want && !(this.overAt && this.queue.length > 60)) this.ask(Math.min(24, want - have + 2));
    if (last) { this.exited = last.exited; const now = performance.now(); if (now - this.uiT > 120) { this.uiT = now; batch(() => { this.views(last!.units); ui.time.value = (last!.done || last!.tick) / HZ; ui.progress.value = last!.progress; }); } this.back.push(last.units); }
  }
  private sideNow: number[] = [];
  // short news from the field, worded so that it fits any unit's name
  private tell(q: Tick) {
    if (this.overAt) return; const add: Line[] = []; for (let k = 0; k < q.ev.length; k += ESTRIDE) { if (q.ev[k] !== E.unit) continue; const u = this.specs[q.ev[k + 1]], w = q.ev[k + 2]; if (!u) continue; if (w === U.breaks || w === U.gone) this.broke[u.spec.id] ??= q.tick / HZ; else if (w === U.rallies) delete this.broke[u.spec.id]; const side = q.units[q.ev[k + 1] * USTATE + 5] >> 5, color = this.sides[side]?.color ?? '#888', n = u.spec.name + (/, (?!.* and )/.test(u.spec.name) ? ',' : ''); let text = ''; if (w === U.breaks) text = `${n} broke and ran`; else if (w === U.rallies) text = `${n} rallied`; else if (w === U.gone) text = `${n} wiped out`; else if (w === U.arrives) text = `${n} reached the field`; else if (w === U.leader) text = `${u.spec.leader?.name ?? 'The commander'} fell`; if (text) add.push({ id: ++this.lineId, t: q.tick / HZ, text, color, loud: w === U.breaks || w === U.leader }); }
    this.specs.forEach((u, i) => { const now = q.units[i * USTATE + 5] >> 5; if (now === (this.sideNow[i] ?? u.side)) return; this.sideNow[i] = now; add.push({ id: ++this.lineId, t: q.tick / HZ, text: `${u.spec.name} changed sides`, color: this.sides[now]?.color ?? '#888', loud: true }); });
    if (add.length) ui.feed.value = [...ui.feed.value, ...add].slice(-5);
  }
  private count(mine: boolean, st: Float32Array): Count { const o = { n: 0, dead: 0, fled: 0, stand: 0 }; this.specs.forEach((q, i) => { const foe = this.foe(q.side); if (foe === mine) return; const a = i * USTATE; o.n += q.n; o.dead += st[a + 14]; o.stand += (st[a + 5] & 1) ? 0 : st[a + 1]; }); o.fled = Math.max(0, o.n - o.dead - o.stand - (mine ? this.exited : 0)); return o; }
  // nobody would attack: all of ours stay where they are, and the enemy will not come or it would not help
  asleep(): boolean { const g = play().goal.kind, stays = (u: UnitSpec, waits: boolean) => (u.ai ?? [u.orders]).every(o => !o || ((o.do ?? 'hold') === 'hold' && !o.path?.length) || (waits && (o.when?.on === 'unit' || (o.when?.on === 'near' && o.when.d < 80)))); return g !== 'hold' && g !== 'last' && this.specs.every(q => (q.side ? g === 'take' || g === 'exit' || !this.foe(q.side) || stays(q.spec, true) : q.spec.fixed || stays(q.spec, false))); }
  private foe(side: number) { if (!side) return false; const b = ui.battle.value; if (b.hostile) { const o = [ui.me.value, ...b.sides.map((_, i) => i).filter(i => i !== ui.me.value)]; return b.hostile[o[0]][o[side]]; } const a = this.sides[0].ally; return !(a !== undefined && this.sides[side].ally === a); }
  private finish(q: Tick) {
    this.overAt = performance.now(); this.exited = q.exited; const won = q.reason[0] === '+', t: Try = { won, share: won ? 1 : Math.min(0.97, q.progress), mine: 0, theirs: 0, secs: Math.round(q.tick / HZ), why: q.reason.slice(1) }, mine = this.count(true, q.units), theirs = this.count(false, q.units); t.mine = mine.dead; t.theirs = theirs.dead; const p = { battle: ui.battle.value.id, side: ui.me.value }, rec = ui.replay.value ? recOf(ui.day.value, p) : record(ui.day.value, p, t, ui.plan.value, this.opened); this.views(q.units); ui.out.value = { won, why: t.why, secs: t.secs, mine, theirs, units: ui.units.value, broke: this.broke, rec, replay: ui.replay.value }; this.onPhase?.('over');
  }
  skip() { if (ui.phase.value === 'fight') ui.speed.value = ui.speed.value >= 4 ? 1 : ui.speed.value * 2; }

  // ---------- looking
  // the open part of the picture, between the panels
  lens(): Lens { const [w, h] = this.size, c = this.cover, t = Math.tan((this.world.frame.cam.fov * Math.PI) / 360); return { tx: (t * Math.max(80, w - c[0] - c[2])) / h, ty: (t * Math.max(80, h - c[1] - c[3])) / h }; }
  // stand behind our own line and step back until it all fits, with the ground that has to be held or taken
  // a tall screen has room to look down on it more steeply
  home(snap = false) {
    const all = ui.units.value.filter(u => !u.waiting), mine = all.filter(u => u.mine), foe = all.filter(u => !u.mine), mid = (l: UnitView[]) => { let x = 0, z = 0, n = 0; for (const u of l) { x += u.x * u.n; z += u.z * u.n; n += u.n; } return [x / Math.max(1, n), z / Math.max(1, n)]; }; const [ax, az] = mid(mine), [bx, bz] = foe.length ? mid(foe) : [ax, az + 60], yaw = Math.atan2(bx - ax, bz - az), H = this.world.height, L = this.lens(), s = Math.sin(yaw), c = Math.cos(yaw);
    let lo = 1e9, hi = -1e9; for (const u of mine) { const a = (u.z - az) * s - (u.x - ax) * c; lo = Math.min(lo, a - u.hw); hi = Math.max(hi, a + u.hw); } const m = (lo + hi) / 2, g = play().goal, ring = g.kind === 'hold' || g.kind === 'take' ? [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [g.zone[0] + a * g.zone[2], g.zone[1] + b * g.zone[2]]) : []; // m: the middle of the line, not of the crowd
    let best: View | null = null, most = -1; const tall = L.tx < 0.3; for (let d = 46; d <= (tall ? 330 : 300); d += 6) for (const back of [-0.35, -0.2, -0.1, 0, 0.12, 0.24, 0.36, 0.48]) for (const pitch of tall ? [1.1, 0.9, 0.7] : [0.6, 0.5]) { const go = Math.min(d * 0.26, 34) - back * d, v: View = { x: ax - c * m + s * go, z: az + s * m + c * go, yaw, pitch, dist: d, lift: 0 }, e = eye(v, H); let ok = 0, n = 0, low = 1, top = -1; const at = (x: number, z: number, w: number) => { const p = project(v, e, [x, H(x, z) + 1, z], L); n += w; if (p && Math.abs(p[0]) < 0.97 && Math.abs(p[1]) < 0.93) { ok += w; low = Math.min(low, p[1]); top = Math.max(top, p[1]); } }, see = (u: UnitView, w: number) => { for (const q of [-1, 0, 1]) at(u.x + q * u.hw * Math.cos(u.yaw), u.z - q * u.hw * Math.sin(u.yaw), w); }; for (const u of mine) see(u, 4); for (const u of foe) see(u, 1); for (const [x, z] of ring) at(x, z, mine.length); const q = ok / Math.max(1, n) - d * 0.0006 - Math.abs(back) * 0.03 - Math.abs(low + top) * 0.05 - (pitch < 0.6 ? 0.015 : tall ? (1.1 - pitch) * 0.06 : 0); if (q > most) { most = q; best = v; } } this.rig.stiff = 5; this.rig.set(best!, snap); this.stood = { ...this.rig.want };
  }
  focus(u: { x: number; z: number; yaw: number }, dist = 34, pitch = 0.42) { this.rig.stiff = 6; this.rig.set({ x: u.x, z: u.z, dist, pitch }); }

  // ---------- every frame
  private frame = (now: number) => {
    if (this.dead) return; this.raf = requestAnimationFrame(this.frame); const real = Math.min(0.1, (now - this.last) / 1000); this.last = now; if (document.hidden) return; const ph = ui.phase.value, live = ph === 'fight' || ph === 'over', dt = live && !ui.paused.value ? real * ui.speed.value : live ? 0 : real; const w = this.world; w.fight = live; let self = ph === 'brief' || (live && ui.cam.value === 'film'); // self: the camera moves on its own and has checked its way
    if (live && dt) this.advance(dt); if (ph === 'brief') this.director.brief(real); else if (live && ui.cam.value !== 'free') this.director.update(real); else if (ph === 'over' && this.hands < this.overAt - 2500) { this.director.end(real, ui.out.value?.won ?? false); self = true; }
    if (this.overAt && ph === 'fight' && now - this.overAt > 2600) { ui.phase.value = 'over'; ui.shown.value = true; }
    this.onFrame?.(real); this.centre(ph === 'brief' && this.director.snap ? 1 : real); this.rig.roof = self ? null : this.director.roof; if (!live || ui.cam.value !== 'follow') this.rig.raise = 0; this.rig.update(real); this.k = Math.max(0.75, Math.min(finger ? 4.4 : 3.2, this.rig.now.dist / 62)); if (this.redraw || Math.abs(this.k - this.kDrawn) > 0.06) this.draw(); w.haste = live ? this.haste : 1; w.update(live ? Math.min(1, this.acc) : 1, dt); w.draw(real); this.onTags?.(this); this.pace(real);
  };
  private centre(dt: number) { const c = this.cover, k = dt > 0.5 ? 1 : 1 - Math.exp(-dt * 7), x = (c[2] - c[0]) / 2, y = (c[3] - c[1]) / 2, a = this.aim; if (Math.abs(x - a[0]) + Math.abs(y - a[1]) < 0.4) { if (a[0] !== x || a[1] !== y) this.world.frame.aim((a[0] = x), (a[1] = y)); return; } a[0] += (x - a[0]) * k; a[1] += (y - a[1]) * k; this.world.frame.aim(a[0], a[1]); }
  // bring a unit into the part of the screen that isn't covered
  show(u: { x: number; z: number } | null) { if (!u) return; const p = this.screen(u.x, u.z, 1), [w, h] = this.size, c = this.cover, ax = (c[2] - c[0]) / 2 - this.aim[0], ay = (c[3] - c[1]) / 2 - this.aim[1]; if (p && p[0] - ax > c[0] + 40 && p[0] - ax < w - c[2] - 40 && p[1] - ay > c[1] + 50 && p[1] - ay < h - c[3] - 26) return; this.rig.stiff = 5; this.rig.set({ x: u.x, z: u.z }); }
  // trade a little sharpness for smooth motion. first aim for every refresh of the screen, and if that is out of reach settle for sixty a second
  private goal = 0; private wait = 0; private failed = 9;
  private pace(dt: number) {
    const f = this.world.frame, best = save.value.quality === 1; this.fast += (dt - this.fast) * 0.05; ui.fps.value = Math.round(1 / Math.max(0.001, this.fast)); if (!this.goal) this.goal = Math.max(1 / 125, Math.min(1 / 58, refresh())); const quick = this.goal < 1 / 80, floor = best ? 0.86 : quick ? 0.8 : 0.6;
    this.slow = this.fast > this.goal * 1.2 ? Math.max(0, this.slow) + dt : this.fast < this.goal * 1.05 ? Math.min(0, this.slow) - dt : this.slow * 0.98; let to = f.scale;
    if (this.slow > 1.2) { this.slow = 0; this.failed = f.scale; if (f.scale > floor + 0.01) to = Math.max(floor, f.scale * 0.9); else if (quick) { this.goal = 1 / 58; this.failed = 9; to = 1; } }
    else if (this.slow < -6 - this.wait && f.scale < 1) { this.slow = 0; const up = Math.min(1, f.scale * 1.08); if (up >= this.failed - 0.01) { this.wait += 25; this.failed = 9; } else to = up; }
    if (to !== f.scale) { f.scale = to; this.fit(); }
  }
  mark() { this.redraw = true; }
  private draw() {
    this.redraw = false; this.kDrawn = this.k; const ph = ui.phase.value, m: MarkSet = { blocks: [], routes: [], rings: [], zones: [], dots: [] }, P = play(), g = P.goal; if (g.kind === 'hold' || g.kind === 'take') m.rings.push({ x: g.zone[0], z: g.zone[1], r: g.zone[2], color: '#f4d35e' });
    if (ph === 'plan') {
      m.zones.push({ rects: P.zone, color: '#ffffff' }); for (const u of ui.units.value) { if (u.waiting) continue; const on = u.mine && u.id === ui.sel.value; m.blocks.push({ x: u.x, z: u.z, yaw: u.yaw, hw: u.hw, hd: u.hd, color: u.color, strong: on, bad: on && ui.bad.value, ghost: !u.mine }); if (!u.mine) continue; const o: Partial<Orders> = this.specOf(u.id).orders ?? {}, pts = o.path ?? [], c = Math.cos(u.yaw), s = Math.sin(u.yaw), st: Pt = [u.x + (u.hd + 2.4 * this.k) * s, u.z + (u.hd + 2.4 * this.k) * c]; if (pts.length) m.routes.push({ pts: [st, ...pts], color: u.color, kind: 'solid', strong: on }); else if (o.do === 'advance' || o.do === 'charge' || o.do === 'skirmish') { const L = (o.do === 'charge' ? 20 : 13) * this.k; m.routes.push({ pts: [st, [st[0] + s * L, st[1] + c * L]], color: u.color, kind: o.do === 'skirmish' ? 'dash' : 'solid', strong: on, w: o.do === 'charge' ? 1.9 : 1.1 }); }
        if (on && !u.fixed) { const h = this.handles(u); m.dots.push({ x: h.turn[0], z: h.turn[1], r: 1.05, color: u.color, turn: [s, c] }); if (canWiden(u, o.shape)) for (const p of [h.left, h.right]) m.dots.push({ x: p[0], z: p[1], r: 0.95, color: u.color, pull: [c, -s] }); } if (on) for (const q of pts) m.dots.push({ x: q[0], z: q[1], r: 1, color: u.color }); } }
    this.marks.set(m, this.k);
  }
}
export const canWiden = (u: UnitView, shape?: string) => u.kind !== 'crew' && !u.fixed && shape !== 'square' && shape !== 'wedge';
export { wrap, deg };
