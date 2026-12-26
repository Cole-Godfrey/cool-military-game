// one battlefield on screen: land, sky, plants, soldiers.
import * as THREE from 'three';
import type { Battle } from '../game/battle.ts';
import { GUNS } from '../game/guns.ts';
import { TROOPS } from '../game/troops.ts';
import { ESTRIDE, E, type Sim } from '../sim/sim.ts';
import type { SideSpec } from '../sim/types.ts';
import { onDeck, type Field } from '../world/field.ts';
import { Air } from './air.ts';
import { coverTall } from './biomes.ts';
import { Army, type ArmyUnit } from './army.ts';
import { Walls } from './walls.ts';
import { Bars } from './climb.ts';
import { Banners } from './banners.ts';
import { Tools } from './tools.ts';
import { Frame } from './frame.ts';
import { CrowdShade, Fx } from './fx.ts';
import { biomeOf, groundTextures, groundUniforms, lin, rgba8, Terrain, waterMeshes } from './land.ts';
import { HillShade, Sky } from './sky.ts';
import { dayOfYear } from '../world/sun.ts';
import { Guns } from './guns.ts';
import { Forest, Grass } from './plants.ts';
import { Mats, Props } from './props.ts';
import { Flares } from './flares.ts';
import { Tanks } from './tanks.ts';

export class World {
  frame: Frame; army!: Army; terrain!: Terrain; sky!: Sky; grass!: Grass; forest!: Forest; fx!: Fx; props!: Props; mats!: Mats; guns!: Guns; tanks!: Tanks; banners!: Banners; tools!: Tools; air!: Air; flares: Flares | null = null; hills!: HillShade; fight = false; private since = 0; private hours: [number, number] = [12, 12]; private lasts = 240; hour = 12; // the hours of the day the battle covers, in how many seconds, and the hour it is now
  time = 0; private dirty = false; private dirtyT = 0; private state!: Uint8Array;
  constructor(canvas: HTMLCanvasElement, public battle: Battle, public field: Field, public quality = 1) { this.frame = new Frame(canvas, quality); }
  private hts: number[] | null = null;
  // how high the grass or crop stands at a place
  cover = (x: number, z: number): number => { const f = this.field, i = Math.floor((x / f.span + 0.5) * f.sn), j = Math.floor((z / f.span + 0.5) * f.sn); if (i < 0 || j < 0 || i >= f.sn || j >= f.sn) return 0; const o = (i + j * f.sn) * 4; return (f.grass[o] / 255) * (this.hts ??= coverTall(biomeOf(this.battle.field.biome)))[f.grass[o + 1]]; };
  woods = (x: number, z: number): boolean => { const f = this.field, i = Math.floor((x / f.size + 0.5) * f.kn), j = Math.floor((z / f.size + 0.5) * f.kn); return i >= 0 && j >= 0 && i < f.kn && j < f.kn && f.kind[i + j * f.kn] === 1; };
  height = (x: number, z: number): number => { const y = this.land(x, z), b = this.field.bridges; return b.length ? Math.max(y, onDeck(b, x, z)) : y; };
  land = (x: number, z: number): number => { const f = this.field, e = f.span / 2 - 0.01; if (x < e && x > -e && z < e && z > -e) { const s = (f.n - 1) / f.span, u = (x + f.span / 2) * s, v = (z + f.span / 2) * s, i = Math.min(f.n - 2, u | 0), j = Math.min(f.n - 2, v | 0), a = u - i, b = v - j, p = i + j * f.n, h = f.h; return (h[p] * (1 - a) + h[p + 1] * a) * (1 - b) + (h[p + f.n] * (1 - a) + h[p + f.n + 1] * a) * b; } const N = f.farN, u = Math.max(0, Math.min(N - 1.01, (x / f.farSpan + 0.5) * (N - 1))), v = Math.max(0, Math.min(N - 1.01, (z / f.farSpan + 0.5) * (N - 1))), i = u | 0, j = v | 0, p = i + j * N, k = f.far; return (k[p] * (1 - u + i) + k[p + 1] * (u - i)) * (1 - v + j) + (k[p + N] * (1 - u + i) + k[p + N + 1] * (u - i)) * (v - j); };
  async load(sides: SideSpec[], tick: (f: number) => void = () => {}) {
    const { frame: f, field, battle: b } = this, bio = b.field.earthy ? { ...biomeOf(b.field.biome), rockAt: 0.6 } : biomeOf(b.field.biome), sh = f.shared, parts = [0, 0, 0], up = (i: number, v: number) => { parts[i] = v; tick(parts[0] * 0.15 + parts[1] * 0.15 + parts[2] * 0.7); };
    this.sky = new Sky(sh); const F = b.field; const [from, to] = (this.hours = F.hours ?? [12, 12]), more = F.skies ?? []; await this.sky.load(f.r, lin(bio.bounce).toArray(), F.haze ?? 1, [...(more[0]?.h <= from ? [] : [{ h: from, sky: F.sky }]), ...more, ...(more.at(-1)?.h! >= to ? [] : [{ ...more.at(-1), h: to, sky: more.at(-1)?.sky ?? F.sky }])], { lat: F.geo[0], bearing: F.geo[2], day: dayOfYear(b.date, b.year, b.day) }); this.lasts = Math.max(...b.sides.map(s => s.play?.time ?? 0)) || 240; f.wb = this.sky.wb; if (bio.snow) Object.assign(f.grade, { exposure: 1.16, edge: 0.2 }); Object.assign(sh, groundUniforms(field, bio)); this.hills = new HillShade(f.r, sh); this.state = new Uint8Array(512 * 512 * 4); sh.uState.value = rgba8(this.state, 512); const dirt = lin(bio.dirt[0]); sh.uDirt.value.set(dirt.r, dirt.g, dirt.b, bio.dirt[1]); const w = b.field.wind ?? 0.45; sh.uWind.value.set(0.8, 0.6, w); up(0, 1);
    const units: ArmyUnit[] = []; let first = 0; sides.forEach((s, si) => { for (const u of s.units) { const n = u.men + (u.leader ? 1 : 0); units.push({ T: TROOPS[u.troop], first, n, side: si, leader: u.leader, flag: (s as { banners?: Record<string, string> }).banners?.[u.id] }); first += n; } }); this.army = new Army(f, this.height, units); this.army.walls = new Walls(field); if (field.walls.length) this.army.bars = new Bars(field);
    this.forest = new Forest(f, this.height, bio.snow ? 0.8 : 0); const land = (async () => { const tex = await groundTextures(bio, 8); up(1, 0.6); this.terrain = new Terrain(field, bio, sh, tex, 1, b.field.forest ?? 0); f.scene.add(this.terrain.mesh); f.caster.add(this.terrain.shadow); for (const m of waterMeshes(field, sh, bio)) f.clear.add(m); await this.forest.build(field.trees, this.quality); this.grass = new Grass(field, bio, sh, this.quality); f.scene.add(...this.grass.meshes, this.sky.mesh); up(1, 1); })();
    this.mats = new Mats(sh); this.mats.wet.set(b.field.weather === 'rain' ? 1 : 0, bio.snow ? 1 : 0, 0, 0); this.props = new Props(f, field, this.land, bio, sides.map(s => s.color)); this.guns = new Guns(f, this.height, this.army, units, this.mats); this.tanks = new Tanks(f, this.height, this.army, this.mats); this.banners = new Banners(f, this.army, this.height, sides.map(s => (s as { flag?: string }).flag ?? ''), this.mats, this.quality); this.tools = new Tools(f, this.army, this.mats); const solid = this.mats.load([...new Set([...this.props.used, ...this.guns.used, ...this.tanks.used, ...this.banners.used, ...this.tools.used])]).then(() => { this.props.build(this.mats); this.guns.build(this.mats); this.tanks.build(this.mats); this.banners.build(this.mats); this.tools.build(this.mats); });
    await Promise.all([land, solid, this.army.load((d, n) => up(2, d / n))]);
    this.army.tear = (x, z, yaw, r) => { this.props.topple(x, z, yaw, r); if (this.fx) this.fx.kick(x, this.height(x, z), z, 0.5); }; const wet = b.field.weather === 'rain' || b.field.weather === 'snow' || !!bio.snow; this.fx = new Fx(f, this.army, { dust: bio.dust, dusty: wet ? 0.25 : /desert|sand|india|africa|steppe$|levant|prairie|greece/.test(b.field.biome) ? 1.5 : 0.8, snow: !!bio.snow, quality: this.quality }); new CrowdShade(f, this.army, this.army.n); this.air = new Air(f, this.fx, field, this.height, { weather: b.field.weather, sky: b.field.sky, snow: !!bio.snow, quality: this.quality }); if (b.field.flares) this.flares = new Flares(f, this.fx, this.height(0, 0), b.field.flares);
    f.pre.unshift(() => { this.terrain.update(f.cam, f.vp, this.quality); this.sky.update(f.inv); this.grass.update(f.cam, f.vp); this.forest.update(f.cam, f.vp); });
  }
  private from: [number, number, number, number] | null = null; // where the next thing in flight is seen to start: high throws leave from the pouch or the tube
  // shots that are about to be fired, so many seconds from now
  ahead(ev: ArrayLike<number>, secs: number) { for (let k = 0; k < ev.length; k += ESTRIDE) if (ev[k] === E.gun && ev[k + 2] < 2) this.guns.soon(ev[k + 1], this.time + secs); }
  // everything that happened in one step of the battle
  events(ev: ArrayLike<number>) {
    const x = this.fx, y = this.army; for (let k = 0; k < ev.length; k += ESTRIDE) { const t = ev[k], a = ev[k + 1], b = ev[k + 2], c = ev[k + 3], d = ev[k + 4], e = ev[k + 5], f = ev[k + 6], g = ev[k + 7], h = ev[k + 8];
      if (t === E.death) { if (y.big[a] === 1) { this.tanks.kill(a, this.time); x.boom(y.x[a], y.y[a] + 1.2, y.z[a], 3.4); this.stain(y.x[a], y.z[a], 3.4, 2, 190); } y.die(a, b, c, d, e, f); if (y.big[a] === 2) { for (let s = 0; s < 3; s++) x.leave(y.beasts!.rider(a, s)); x.boom2(y.x[a], y.y[a], y.z[a]); } else if (y.st[a] === 9) x.fall(a); if (e === 1 || e === 5) x.walkDust(y.x[a], y.y[a], y.z[a], b, c, true); }
      else if (t === E.arrow) { const m = this.from; this.from = null; if (m) { const T = (2 * f) / 9.81; x.launch(a, m[0], m[1], m[2], e + (b - m[0]) / T, f + (c - m[1]) / T, g + (d - m[2]) / T, h, m[3]); } else x.launch(a, b, c, d, e, f, g, h); } else if (t === E.stick) x.stick(a, b, c, d, e, f); else if (t === E.bounce) x.bounce(a, b, c, d, e, f, g, h);
      else if (t === E.shot) { if (y.sword[h] || y.bear[h]) continue; /* officers with swords and men with flags have no gun to fire */ if (g < 2) x.musket(a, b, c, d, e, g === 0); const X = a + Math.sin(d) * f, Z = c + Math.cos(d) * f; if (x.r() < 0.35) { const Y = this.height(X, Z); if (b + e * f < Y + 0.5) x.kick(X, Y, Z, 0.25); } }
      else if (t === E.blood) x.blood(a, this.height(a, b) + c, b, d, e, f);
      else if (t === E.crash) x.walkDust(a, this.height(a, b), b, 0, 0, true);
      else if (t === E.gun) { this.guns.fire(a, this.time, b === 2 ? c : 0); if (b < 2) { const [X, Y, Z, q] = this.guns.muzzle(a), T = GUNS[this.guns.list[a].type]; if (T.quiet || T.lob) this.from = [X, Y, Z, T.quiet ? 0.9 : 0.4]; if (T.lob && !T.quiet) x.thump(X, Y, Z, q); else if (!T.bolt && !T.quiet) { x.cannon(X, Y, Z, q, b === 1, T.ball > 400 ? 0.7 : 1); this.stain(X + Math.sin(q), Z + Math.cos(q), 1.6, 2, 40); } } }
      else if (t === E.tank) { this.tanks.fire(a, this.time); const [X, Y, Z] = this.tanks.muzzle(a); x.cannon(X, Y, Z, b, false, 0.6); }
      else if (t === E.flat) this.props.topple(a, b, c, 2.3);
      else if (t === E.boom) { x.boom(a, b, c, d); this.stain(a, c, d * 0.45, 2, 200); } } }
  // marks on the ground: 0 trampled, 1 blood, 2 scorched
  stain(x: number, z: number, r: number, ch: number, v: number) { const S = 512, s = S / this.field.size, u = (x / this.field.size + 0.5) * S, w = (z / this.field.size + 0.5) * S, R = Math.max(1, Math.ceil(r * s)); for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const a = Math.floor(u) + i, b = Math.floor(w) + j; if (a < 0 || b < 0 || a >= S || b >= S) continue; const d = Math.hypot(a + 0.5 - u, b + 0.5 - w) / (r * s + 0.5); if (d > 1) continue; const o = (a + b * S) * 4 + ch; this.state[o] = Math.min(255, this.state[o] + v * (1 - d)); } this.dirty = true; }
  private wear(dt: number) { // feet churn up the grass, and dry ground smokes
    const y = this.army, n = y.n, f = this.fx; const K = Math.max(1, Math.round(n * dt * 3)); for (let q = 0; q < K; q++) { const i = Math.floor(f.r() * n); if (!y.shownAt[i] || y.big[i] === 1) continue; const v = Math.hypot(y.vx[i], y.vz[i]), h = y.hx[i] >= 0; if (v < 0.4) continue; this.stain(y.x[i] + (f.r() - 0.5), y.z[i] + (f.r() - 0.5), 0.6, 0, (h ? 13 : 4.5) * Math.min(1.6, 0.6 + v * 0.2)); if (v > 1.2 && f.r() < Math.min(1, (h ? 0.55 : 0.2) * f.dustK * Math.min(1.5, v * 0.25))) f.walkDust(y.x[i], y.y[i], y.z[i], y.vx[i], y.vz[i], h); }
    for (const d of y.fallen.down) { f.pool(d.x, d.z, 0.3 + f.r() * 0.45); this.stain(d.x, d.z, 0.9, 1, 60); } y.fallen.down.length = 0; this.dirtyT += dt; if (this.dirty && this.dirtyT > 0.25) { this.dirty = false; this.dirtyT = 0; this.frame.shared.uState.value.needsUpdate = true; } }
  private rattle(dt: number) { for (let i = 0; i < this.guns.list.length; i++) if (this.guns.busy(i, this.time) && this.fx.r() < dt * 11) { const [X, Y, Z, q] = this.guns.muzzle(i); this.fx.musket(X - Math.sin(q) * 1.2, Y, Z - Math.cos(q) * 1.2, q, 0, false); } }
  reset(snap: Float32Array) { this.army.reset(snap); this.tanks.reset(); this.banners.reset(); this.props.mend(); this.fx.clear(); this.since = 0; this.state.fill(0); this.frame.shared.uState.value.needsUpdate = true; }
  haste = 1; // how much faster the clock runs than the men
  update(alpha: number, dt: number) { this.time += dt; this.army.update(alpha, this.time, dt); this.props.update(dt); this.guns.update(this.time); this.tanks.update(this.time, dt, this.fx); this.banners.update(this.time, dt); this.tools.update(); if (dt > 0.001) { this.wear(dt); this.rattle(dt); } this.fx.update(this.time); if (this.fight) this.since += dt * this.haste; this.hour = this.hours[0] + (this.hours[1] - this.hours[0]) * Math.min(1, this.since / this.lasts); if (this.flares) this.flares.update(this.since, dt); else { this.sky.turn(this.hour); this.hills.update(); } }
  clock = 0;
  // what can wait until the battle is on screen: close-up models, except on small screens where nobody gets that big
  async finish(stop: () => boolean) { if (this.frame.quality < 0.7) return; const jobs = this.army.close.splice(0); await Promise.all([0, 1, 2].map(async () => { while (jobs.length && !stop()) await jobs.shift()!().catch(() => {}); })); }
  draw(dt: number) { this.clock += dt; this.air.update(this.clock, this.hour, this.tanks.burning(this.time)); const ck = this.frame.shared.uCloudK.value as THREE.Vector4, wd = this.frame.shared.uWind.value as THREE.Vector3; ck.x -= wd.x * dt * 0.013; ck.y -= wd.y * dt * 0.013; this.frame.height = Math.max(2, this.frame.cam.position.y - this.height(this.frame.cam.position.x, this.frame.cam.position.z)); this.frame.render(this.clock, dt); this.frame.later.shift()?.(); }
}
export type { Sim };
export const look = (cam: THREE.PerspectiveCamera, x: number, y: number, z: number, yaw: number, pitch: number) => { cam.position.set(x, y, z); cam.lookAt(x + Math.sin(yaw) * Math.cos(pitch), y + Math.sin(pitch), z + Math.cos(yaw) * Math.cos(pitch)); };
