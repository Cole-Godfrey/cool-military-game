// the noise of a battle. recorded blows and shots are placed around the camera, steady sounds underneath stand in for
// what too many men do at once, and each army has its own tune.
import { save } from '../game/daily.ts';
import { GUNS } from '../game/guns.ts';
import { type Phase, type Session, ui } from '../game/session.ts';
import { TROOPS } from '../game/troops.ts';
import { E, ESTRIDE, U, USTATE } from '../sim/sim.ts';
import type { Tick } from '../sim/worker.ts';
import INDEX from './index.json';
import MUSIC from './music.json';
import { asset } from '../shared/asset.ts';

type Span = [number, number];
type Bank = 'field' | 'powder';
const HITS = new Map<string, { bank: Bank; at: Span[] }>(), LOOPS = new Map<string, { bank: Bank; at: Span }>();
for (const [bank, g] of Object.entries(INDEX) as unknown as [Bank, { hits: Record<string, Span[]>; loops: Record<string, Span> }][]) { for (const [k, at] of Object.entries(g.hits)) HITS.set(k, { bank, at }); for (const [k, at] of Object.entries(g.loops)) LOOPS.set(k, { bank, at }); }
const THEMES = MUSIC as unknown as Record<string, Record<'tune' | 'call' | 'win' | 'lose', Span>>, url = (n: string) => asset(`snd/${n}.m4a`);

// ---------- one audio output for the whole page. browsers only allow it after a click or a key
let ctx: AudioContext | null = null, sfx: GainNode, beds: GainNode, tunes: GainNode, onWake: (() => void) | null = null;
const files = new Map<string, Promise<ArrayBuffer>>(), ready = new Map<string, AudioBuffer>();
const fetchFile = (n: string) => { let f = files.get(n); if (!f) { f = fetch(url(n)).then(r => { if (!r.ok) throw new Error(n); return r.arrayBuffer(); }); f.catch(() => files.delete(n)); files.set(n, f); } return f; };
async function decode(n: string) { if (!ctx || ready.has(n)) return ready.get(n); try { const b = await ctx.decodeAudioData((await fetchFile(n)).slice(0)); ready.set(n, b); return b; } catch { return undefined; } }
function wake() {
  if (!ctx) {
    const C = window.AudioContext ?? (window as any).webkitAudioContext; if (!C) return; ctx = new C({ latencyHint: 'interactive' }); const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -13; lim.knee.value = 10; lim.ratio.value = 7; lim.attack.value = 0.004; lim.release.value = 0.22; const out = ctx.createGain(); out.gain.value = 0.9; lim.connect(out).connect(ctx.destination); sfx = ctx.createGain(); beds = ctx.createGain(); tunes = ctx.createGain(); sfx.connect(lim); beds.connect(lim); tunes.connect(lim); if (import.meta.env.DEV) Object.assign(window, { __audio: { ctx, out } });
    volumes(); onWake?.();
  } else if (ctx.state !== 'running') ctx.resume().catch(() => {});
}
const curve = (v: number) => v * v * 1.25;
function volumes() { if (!ctx) return; const s = save.value, t = ctx.currentTime, k = s.mute ? 0 : 1; sfx.gain.setTargetAtTime(curve(s.sound) * k, t, 0.05); beds.gain.setTargetAtTime(curve(s.sound) * k, t, 0.05); tunes.gain.setTargetAtTime(curve(s.music) * k, t, 0.05); }
if (typeof window !== 'undefined') { for (const e of ['pointerdown', 'keydown', 'touchend'] as const) window.addEventListener(e, wake, { capture: true, passive: true }); document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend().catch(() => {}); else ctx.resume().catch(() => {}); }); save.subscribe(volumes); }

// how loud each sound is, how far it carries in metres, and how many a second are worth hearing
const LOUD: Record<string, [gain: number, carry: number, rate: number]> = {
  clash: [1.1, 18, 15], shield: [1.1, 17, 12], hit: [0.8, 11, 7], fall: [0.7, 11, 5], cry: [0.85, 24, 4], crash: [1.3, 30, 6], bow: [0.7, 17, 9], volley: [1.2, 40, 4], whoosh: [0.5, 11, 5], thunk: [0.6, 11, 9], thunks: [1, 24, 4], neigh: [0.9, 30, 0.6], elephant: [1.2, 60, 0.5], shout: [1.2, 60, 1.2], rout: [1, 55, 1], cheer: [0.8, 90, 1],
  musket: [0.7, 48, 14], salvo: [1, 80, 4], rifle: [0.6, 55, 12], smg: [0.55, 45, 6], mg: [0.7, 70, 5], mg42: [0.7, 70, 5], cannon: [1, 150, 7], tankgun: [1, 150, 6], boom: [1, 120, 6],
};
const BED: Record<string, number> = { march: 2.3, tramp: 2.1, trot: 2.2, gallop: 2.7, melee: 2.7, roar: 1.7, host: 1.5, fusillade: 1.3, rifles: 1.2, engine: 1.6, wind: 0.5, birds: 0.5, crickets: 0.5, rain: 0.6, fire: 0.9 };
interface Loop { src: AudioBufferSourceNode; g: GainNode; f: BiquadFilterNode; p: StereoPannerNode; v: number }
interface Spot { x: number; y: number; z: number; w: number }
const gunpowder = (s: Session) => s.sides.some(q => q.units.some(u => { const T = TROOPS[u.troop], k = T.shot?.kind; return k === 'ball' || k === 'bullet' || k === 'auto' || T.kind === 'tank' || (T.gun && !GUNS[T.gun].bolt); }));

export class Sound {
  private loops = new Map<string, Loop>(); private active = 0; private left = new Map<string, number>(); private heat = { ball: 0, bullet: 0 }; private bag: Record<string, Spot[]> = {}; private ticks = 0; private last = new Map<number, [number, number]>(); private want = new Map<string, { a: number; x: number; far: number; rate: number }>(); private piece: { src: AudioBufferSourceNode; g: GainNode } | null = null; private heard = false; private theme: string; private powder = false; private calm = 0; private dead = false; private next = 0; private wind = 0.4; private birds = false; private crickets = false; private rain = false; private fires: [x: number, z: number, from: number, carry: number][] = []; private at = { x: 0, y: 0, z: 0 };
  constructor(private s: Session) { this.theme = ''; onWake = () => this.loadAll(); }
  // once the battle is known
  open() {
    const s = this.s, b = ui.battle.value; this.theme = b.sides[ui.me.value].music ?? ''; this.powder = gunpowder(s); const f = b.field as { wind?: number; weather?: string; biome: string; sky: string }; this.wind = f.wind ?? 0.4; this.rain = f.weather === 'rain'; this.birds = !f.weather && !/desert|snow|mire/.test(f.biome) && !/storm|winter|frost|fog|ember/.test(f.sky); this.crickets = !f.weather && !/desert|snow|mire|city/.test(f.biome) && !/frost|winter/.test(f.sky); this.fires = s.field.props.filter(p => /^(fire|campfire|blaze)$/.test(p.kind)).map(p => [p.x, p.z, p.from ?? -100, p.kind === 'campfire' ? 8 : p.kind === 'fire' ? 15 : 26]);
    void fetchFile('field').catch(() => {}); if (this.powder) void fetchFile('powder').catch(() => {}); if (THEMES[this.theme]) void fetchFile('m-' + this.theme).catch(() => {}); s.onEvents = (ev, t) => this.events(ev, t); const was = s.onFrame; s.onFrame = dt => { was?.(dt); this.frame(dt); }; s.onPhase = p => this.phase(p); s.onTap = k => this.tap(k); if (ctx) this.loadAll();
  }
  private async loadAll() { if (!this.theme || this.dead) return; const m = decode('m-' + this.theme).then(() => { const p = ui.phase.value; if (!this.heard && !this.dead && (p === 'brief' || p === 'plan')) { this.heard = true; this.play('tune', 0.75, 0.4); } }); await decode('field'); if (this.powder) await decode('powder'); await m; }
  close() { this.dead = true; if (onWake) onWake = null; this.stop(0.3); for (const l of this.loops.values()) { try { l.g.gain.setTargetAtTime(0, ctx!.currentTime, 0.1); l.src.stop(ctx!.currentTime + 0.5); } catch { /* already stopped */ } } this.loops.clear(); }

  // ---------- music
  play(k: 'tune' | 'call' | 'win' | 'lose', g = 1, delay = 0) { const b = ready.get('m-' + this.theme), at = THEMES[this.theme]?.[k]; if (!ctx || !b || !at) return; this.stop(0.35); const src = ctx.createBufferSource(), v = ctx.createGain(), t = ctx.currentTime + 0.03 + delay; src.buffer = b; v.gain.value = g; src.connect(v).connect(tunes); src.start(t, at[0], at[1]); this.piece = { src, g: v }; }
  stop(over = 0.8) { const p = this.piece; if (!p || !ctx) return; this.piece = null; p.g.gain.setTargetAtTime(0, ctx.currentTime, over / 3); try { p.src.stop(ctx.currentTime + over * 2); } catch { /* not started */ } }
  private phase(p: Phase) {
    if (p === 'fight') { this.heard = true; this.heat.ball = this.heat.bullet = 0; this.last.clear(); this.want.clear(); this.bag = {}; this.play('call', 1); }
    else if (p === 'over') { const won = !!ui.out.value?.won; this.play(won ? 'win' : 'lose', won ? 1 : 0.9, won ? 0.5 : 0.8); if (won) { const u = ui.units.value.filter(q => q.mine && !q.gone && !q.broken).sort((a, b) => b.ready - a.ready)[0]; if (u) this.hit('cheer', u.x, 2, u.z, 1, 0.3); } }
    else if (p === 'plan' || p === 'brief') { if (this.heard && ctx) this.stop(1.2); this.want.clear(); if (p === 'plan' && !this.heard) void this.loadAll(); }
  }
  // a soft knock for the screens
  tap(k = 1) { const c = this.s.rig?.now; if (c) this.one('thunk', 0.16 * k, 0, 0, 20000, 0.75); }

  // ---------- single sounds
  private one(name: string, g: number, pan: number, wait: number, lp: number, rate: number) {
    const h = HITS.get(name)!, b = ready.get(h.bank); if (!ctx || !b || ctx.state !== 'running') return; const [at, len] = h.at[Math.floor(Math.random() * h.at.length)], t = ctx.currentTime + wait, src = ctx.createBufferSource(), v = ctx.createGain(), p = ctx.createStereoPanner(); src.buffer = b; src.playbackRate.value = rate; v.gain.value = g; p.pan.value = pan; let n: AudioNode = src; if (lp < 15000) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; f.Q.value = 0.4; n = n.connect(f); } n.connect(v).connect(p).connect(sfx); this.active++; src.onended = () => { this.active--; p.disconnect(); }; src.start(t, at, len);
  }
  // the listener stands between the camera and what it looks at, or a wide view of the field would be silent
  private listen() { const r = this.s.rig.now, c = this.s.world.frame.cam.position, k = Math.min(1, (8 + r.dist * 0.24) / Math.max(1, r.dist)), h = this.s.world.height(r.x, r.z) + 1; this.at.x = r.x + (c.x - r.x) * k; this.at.y = h + (c.y - h) * k; this.at.z = r.z + (c.z - r.z) * k; }
  // how loud something would be from there, and on which side
  private ear(x: number, y: number, z: number, carry: number): [g: number, pan: number, d: number] { const c = this.at, e = this.s.world.frame.cam.matrixWorld.elements, dx = x - c.x, dy = y - c.y, dz = z - c.z, d = Math.hypot(dx, dy, dz) + 0.01; return [carry / (carry + Math.max(0, d * 0.72 - carry * 0.25)), Math.max(-1, Math.min(1, ((dx * e[0] + dy * e[1] + dz * e[2]) / Math.max(d, 7)) * 0.8)), d]; }
  hit(name: string, x: number, y: number, z: number, k = 1, wait = 0, rate = 1) {
    const [g, carry, per] = LOUD[name], have = this.left.get(name) ?? per * 0.4 + 1; if (have < 1) return false; const [a, pan, d] = this.ear(x, y, z, carry), v = g * k * a * a * (0.75 + Math.random() * 0.35); if (v < 0.006 || this.active > 64 || (this.active > 36 && v < 0.05)) return false; this.left.set(name, have - 1);
    const slow = ui.speed.value < 1 ? 0.78 : 1, air = d < 22 ? 20000 : Math.max(700, 17000 * Math.exp(-(d - 22) / (60 + carry * 0.7))); this.one(name, v, pan, wait + Math.random() * 0.03 + Math.min(0.8, d / 343), air, rate * slow * (0.92 + Math.random() * 0.16)); return true;
  }
  private toss(name: string, x: number, y: number, z: number, w = 1) { (this.bag[name] ??= []).push({ x, y, z, w }); }
  // nearest few of many. tells how many were left over
  private few(name: string, l: Spot[] | undefined, max: number): number { if (!l?.length) return 0; const c = this.at; if (l.length > max) l.sort((a, b) => (a.x - c.x) ** 2 + (a.z - c.z) ** 2 - (b.x - c.x) ** 2 - (b.z - c.z) ** 2); let n = 0; for (let i = 0; i < l.length && i < max; i++) if (this.hit(name, l[i].x, l[i].y, l[i].z, l[i].w, Math.random() * 0.09)) n++; const rest = l.length - n; l.length = 0; return rest; }
  private crowd(l: Spot[]): Spot { let x = 0, y = 0, z = 0; for (const p of l) { x += p.x; y += p.y; z += p.z; } return { x: x / l.length, y: y / l.length, z: z / l.length, w: 1 }; }

  // ---------- what happened this tick
  events(ev: Float32Array, t: Tick) {
    if (!ctx || ctx.state !== 'running' || this.dead) return; const h = this.s.world.height, A = this.s.world.army; let shooter = -1, burst = 0; const auto = () => { if (burst > 2) { const p = this.bag.rifle!.splice(-burst, burst)[0]; this.toss('smg', p.x, p.y, p.z); } burst = 0; };
    for (let k = 0; k < ev.length; k += ESTRIDE) {
      const e = ev[k], a = ev[k + 1], b = ev[k + 2], c = ev[k + 3], d = ev[k + 4], f = ev[k + 5], g = ev[k + 7], i = ev[k + 8]; if (e !== E.shot && burst) { auto(); shooter = -1; }
      if (e === E.clang) this.toss(c ? 'shield' : 'clash', a, h(a, b) + 1.2, b, 0.7 + Math.min(0.5, d / 160)); else if (e === E.blood) this.toss('hit', a, h(a, b) + 1, b);
      else if (e === E.death) { const x = A.x[a], z = A.z[a], y = h(x, z) + 1, big = A.big[a]; if (big === 2) this.hit('elephant', x, y, z, 1.1); else if (big !== 1) { if (Math.random() < 0.4) this.toss('cry', x, y, z); if (Math.random() < 0.7) this.hit('fall', x, y, z, 1, 0.45); if (f === 1 && Math.random() < 0.3) this.hit('neigh', x, y, z); } }
      else if (e === E.arrow) { if (i < 1.5) this.toss('bow', b, c, d); else if (i < 3.5) this.toss('whoosh', b, c, d); } else if (e === E.stick) { if (f === 3) this.toss('shield', b, c, d, 0.5); else this.toss('thunk', b, c, d); }
      else if (e === E.shot) { const ball = g === 0; if (!ball) { if (i !== shooter) { auto(); shooter = i; } burst++; } this.toss(ball ? 'musket' : 'rifle', a, b, c); }
      else if (e === E.crash) this.hit('crash', a, h(a, b) + 1, b, Math.min(1, 0.45 + c * 0.07));
      else if (e === E.gun) { const G = this.s.world.guns, T = GUNS[G.list[a].type], [x, y, z] = G.muzzle(a); if (T.rapid) this.hit(T.rapid > 11 ? 'mg42' : 'mg', x, y, z); else if (T.bolt || T.quiet) { this.hit('bow', x, y, z, 1.6, 0, 0.55); this.hit('thunk', x, y, z, 1.4, 0, 0.6); } else if (T.lob) this.hit('thunk', x, y, z, 1.8, 0, 0.8); else this.hit(T.ball > 400 ? 'tankgun' : 'cannon', x, y, z, T.ball < 160 ? 0.8 : 1, 0, T.ball > 250 ? 0.92 : 1.05); }
      else if (e === E.tank) { const [x, y, z] = this.s.world.tanks.muzzle(a); this.hit('tankgun', x, y, z, 1); } else if (e === E.boom) this.hit('boom', a, b, c, Math.min(1.1, 0.5 + d * 0.13), 0, d > 4 ? 0.9 : 1.05);
      else if (e === E.unit) { const o = a * USTATE, x = t.units[o + 6], z = t.units[o + 7], n = t.units[o], y = h(x, z) + 1.5, k = Math.min(1, 0.35 + n / 120); if (b === U.fights) this.hit('shout', x, y, z, k); else if (b === U.breaks) this.hit('rout', x, y, z, k, 0.2); else if (b === U.rallies) this.hit('shout', x, y, z, k * 0.7, 0, 1.05); else if (b === U.arrives) this.hit('shout', x, y, z, k); }
    } auto();
    const B = this.bag; this.few('clash', B.clash, 3); this.few('shield', B.shield, 2); this.few('hit', B.hit, 1); this.few('cry', B.cry, 1);
    if (++this.ticks % 4 === 0) { // shots and arrows come in flurries, so gather a few ticks first
      for (const [one, many, n, w] of [['musket', 'salvo', 12, 1], ['bow', 'volley', 9, 1], ['thunk', 'thunks', 9, 1]] as const) { const l = B[one]; if (!l?.length) continue; if (l.length >= n) { const p = this.crowd(l); this.hit(many, p.x, p.y, p.z, w * Math.min(1, 0.55 + l.length / 60)); } const rest = this.few(one, l, l.length >= n ? 2 : 4); if (one === 'musket') this.heat.ball += rest; }
      this.heat.bullet += this.few('rifle', B.rifle, 4); this.few('smg', B.smg, 2); this.few('whoosh', B.whoosh, 2); this.beds(t);
    }
  }
  // steady sounds, from what every unit is doing
  private beds(t: Tick) {
    const c = this.at, e = this.s.world.frame.cam.matrixWorld.elements, h = this.s.world.height, U2 = t.units, sum: Record<string, { p: number; x: number; far: number; r: number }> = {}, put = (k: string, n: number, carry: number, d: number, pan: number, rate: number) => { const a = carry / (carry + d * 0.72), p = n * a * a * a, o = (sum[k] ??= { p: 0, x: 0, far: 0, r: 0 }); o.p += p; o.x += p * pan; o.far += p * d; o.r += p * rate; };
    for (let i = 0; i * USTATE < U2.length; i++) {
      const o = i * USTATE, n = U2[o]; if (n < 1 || (U2[o + 5] & 2)) continue; const x = U2[o + 6], z = U2[o + 7], yaw = U2[o + 8], was = this.last.get(i), v = was ? Math.hypot(x - was[0], z - was[1]) * 7.5 : 0; this.last.set(i, [x, z]); const T = TROOPS[this.s.specs[i].spec.troop], dx = c.x - x, dz = c.z - z, C = Math.cos(yaw), S = Math.sin(yaw), a = Math.max(0, Math.abs(dx * C - dz * S) - U2[o + 9]), b = Math.max(0, Math.abs(dx * S + dz * C) - U2[o + 10]), d = Math.hypot(a, b, c.y - h(x, z) - 1), pan = Math.max(-1, Math.min(1, ((-dx * e[0] - dz * e[2]) / Math.max(12, Math.hypot(dx, dz))) * 0.7));
      this.idle(put, T.kind, n, d, pan, v);
      if (T.kind === 'tank') { put('engine', n * (v > 0.4 ? 1.4 : 0.7), 34, d, pan, v > 0.4 ? 1.12 : 0.86); continue; } if (T.kind === 'crew') continue; const flee = U2[o + 5] & 1, fight = Math.min(1, U2[o + 12]) * U2[o + 1];
      if (v > 0.35 && v < 15) { if (T.kind === 'foot') put(v > 2.1 || flee ? 'tramp' : 'march', n / 110, 20, d, pan, v > 2.1 ? 1.18 : Math.min(1.15, 0.75 + v * 0.2)); else put(v > 4 ? 'gallop' : 'trot', (n * (T.kind === 'elephant' ? 6 : 1)) / 60, 28, d, pan, T.kind === 'elephant' ? 0.6 : v > 4 ? Math.min(1.2, 0.72 + v * 0.045) : 0.95); }
      if (fight > 1) { put('melee', fight / 60, 26, d, pan, 1); put('roar', fight / 60, 48, d, pan, 1); } if ((U2[o + 5] & 8) && !flee && v > 2.6) put('roar', n / 170, 48, d, pan, 1.04);
    }
    this.want.clear(); for (const k in sum) { const q = sum[k]; if (q.p > 1e-6) this.want.set(k, { a: Math.min(1.25, Math.sqrt(q.p)), x: q.x / q.p, far: q.far / q.p, rate: q.r / q.p }); }
    const cx = this.s.rig.now.dist; this.heat.ball *= 0.9; this.heat.bullet *= 0.9; for (const [k, n, base] of [['fusillade', this.heat.ball, 60], ['rifles', this.heat.bullet, 45]] as const) if (n > 1) this.want.set(k, { a: Math.min(1, Math.sqrt(n / base)) * (60 / (60 + cx * 0.3)), x: 0, far: 60 + cx * 0.5, rate: 1 });
  }
  private idle(put: (k: string, n: number, carry: number, d: number, pan: number, rate: number) => void, kind: string, n: number, d: number, pan: number, v: number) { if (kind !== 'tank' && v < 2) put('host', n / 150, 26, d, pan, 1); }
  // before the battle everyone just stands there
  private wait() { const c = this.at, e = this.s.world.frame.cam.matrixWorld.elements; let p = 0, x = 0, f = 0; for (const u of ui.units.value) { if (u.waiting) continue; const dx = u.x - c.x, dz = u.z - c.z, C = Math.cos(u.yaw), S = Math.sin(u.yaw), d = Math.hypot(Math.max(0, Math.abs(dx * C - dz * S) - u.hw), Math.max(0, Math.abs(dx * S + dz * C) - u.hd), c.y - this.s.world.height(u.x, u.z) - 1); const a = 26 / (26 + d * 0.72), q = (u.kind === 'tank' ? 0 : u.n / 150) * a * a * a; p += q; x += q * Math.max(-0.7, Math.min(0.7, (dx * e[0] + dz * e[2]) / Math.max(12, Math.hypot(dx, dz)))); f += q * d; } if (p > 1e-6) this.want.set('host', { a: Math.min(1.1, Math.sqrt(p)), x: x / p, far: f / p, rate: 1 }); else this.want.delete('host'); }
  private bed(name: string, a: number, pan: number, far: number, rate: number, ease = 0.18) {
    let l = this.loops.get(name); if (!l) { if (a < 0.004 || !ctx) return; const q = LOOPS.get(name)!, b = ready.get(q.bank); if (!b) return; const src = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter(), p = ctx.createStereoPanner(); src.buffer = b; src.loop = true; src.loopStart = q.at[0]; src.loopEnd = q.at[0] + q.at[1]; f.type = 'lowpass'; f.Q.value = 0.4; g.gain.value = 0; src.connect(f).connect(g).connect(p).connect(beds); src.start(0, q.at[0] + Math.random() * q.at[1]); l = { src, g, f, p, v: 0 }; this.loops.set(name, l); }
    const t = ctx!.currentTime; if (a < 0.002 && l.v < 0.002) { l.src.stop(); l.p.disconnect(); this.loops.delete(name); return; } l.v += (a - l.v) * 0.35; l.g.gain.setTargetAtTime(a * BED[name], t, ease); l.p.pan.setTargetAtTime(pan, t, 0.2); l.f.frequency.setTargetAtTime(far < 18 ? 16000 : Math.max(600, 15000 * Math.exp(-(far - 18) / 85)), t, 0.2); l.src.playbackRate.setTargetAtTime(rate, t, 0.2);
  }
  private frame(dt: number) {
    if (!ctx || ctx.state !== 'running' || this.dead) return; this.listen(); for (const [k, v] of Object.entries(LOUD)) { const c = v[2] * 0.4 + 1, h = this.left.get(k) ?? c; if (h < c) this.left.set(k, Math.min(c, h + v[2] * dt)); } this.next -= dt; if (this.next > 0) return; this.next = 0.1;
    const ph = ui.phase.value, live = (ph === 'fight' || ph === 'over') && !ui.paused.value, slow = ui.speed.value < 1 ? 0.78 : 1, c = this.s.world.frame.cam.position, up = Math.min(1, this.s.world.frame.height / 90); this.calm += ((ph === 'fight' || ph === 'over' ? 0 : 1) - this.calm) * 0.05;
    if (ph === 'brief' || ph === 'plan') this.wait(); for (const k of ['march', 'tramp', 'trot', 'gallop', 'melee', 'roar', 'fusillade', 'rifles', 'engine', 'host']) { const w = this.want.get(k); this.bed(k, w && (live || (k === 'host' && ph !== 'fight' && ph !== 'over')) ? w.a : 0, w?.x ?? 0, w?.far ?? 40, (w?.rate ?? 1) * slow, live ? 0.18 : 0.12); }
    this.bed('wind', (0.14 + 0.32 * Math.min(1.4, this.wind)) * (0.75 + 0.5 * up), 0, 0, 0.9 + up * 0.12, 0.6); const dark = Math.min(1, this.s.world.sky.night * 1.6); if (this.birds) this.bed('birds', 0.5 * (1 - dark) * this.calm * (1 - up * 0.5), 0, 0, 1, 0.6); if (this.crickets) this.bed('crickets', 0.45 * dark * (0.35 + 0.65 * this.calm) * (1 - up * 0.6), 0, 0, 1, 0.6); if (this.rain) this.bed('rain', 0.8 - 0.3 * up, 0, 0, 1, 0.6);
    if (this.fires.length) { let d = 1e9, bx = 0, bz = 0, far = 9; for (const [x, z, from, carry] of this.fires) { const q = this.s.world.hour < from ? 1e9 : Math.hypot(x - c.x, z - c.z) / carry; if (q < d) { d = q; bx = x; bz = z; far = carry; } } const [a, p, r] = d < 1e9 ? this.ear(bx, this.s.world.height(bx, bz) + 1, bz, far) : [0, 0, 40]; this.bed('fire', a * a, p, r, 1, 0.3); }
  }
}
