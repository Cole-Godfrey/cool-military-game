// one battlefield on screen: land, sky, plants, soldiers.
import * as THREE from 'three';
import type { Battle } from '../game/battle.ts';
import { TROOPS } from '../game/troops.ts';
import { ESTRIDE, E, type Sim } from '../sim/sim.ts';
import type { SideSpec } from '../sim/types.ts';
import type { Field } from '../world/field.ts';
import { Army, type ArmyUnit } from './army.ts';
import { Frame } from './frame.ts';
import { CrowdShade, Fx } from './fx.ts';
import { biomeOf, groundTextures, groundUniforms, hillShade, lin, rgba8, Sky, Terrain, waterMeshes } from './land.ts';
import { Forest, Grass } from './plants.ts';

export class World {
  frame: Frame; army!: Army; terrain!: Terrain; sky!: Sky; grass!: Grass; forest!: Forest; fx!: Fx; guns: { set(g: Float32Array, reset: boolean): void } | null = null; time = 0; private dirty = false; private dirtyT = 0; private state!: Uint8Array;
  constructor(canvas: HTMLCanvasElement, public battle: Battle, public field: Field, public quality = 1) { this.frame = new Frame(canvas, quality); }
  height = (x: number, z: number): number => { const f = this.field, e = f.span / 2 - 0.01; if (x < e && x > -e && z < e && z > -e) { const s = (f.n - 1) / f.span, u = (x + f.span / 2) * s, v = (z + f.span / 2) * s, i = Math.min(f.n - 2, u | 0), j = Math.min(f.n - 2, v | 0), a = u - i, b = v - j, p = i + j * f.n, h = f.h; return (h[p] * (1 - a) + h[p + 1] * a) * (1 - b) + (h[p + f.n] * (1 - a) + h[p + f.n + 1] * a) * b; } const N = f.farN, u = Math.max(0, Math.min(N - 1.01, (x / f.farSpan + 0.5) * (N - 1))), v = Math.max(0, Math.min(N - 1.01, (z / f.farSpan + 0.5) * (N - 1))), i = u | 0, j = v | 0, p = i + j * N, k = f.far; return (k[p] * (1 - u + i) + k[p + 1] * (u - i)) * (1 - v + j) + (k[p + N] * (1 - u + i) + k[p + N + 1] * (u - i)) * (v - j); };
  async load(sides: SideSpec[], tick: (f: number) => void = () => {}) {
    const { frame: f, field, battle: b } = this, bio = biomeOf(b.field.biome), sh = f.shared, parts = [0, 0, 0], up = (i: number, v: number) => { parts[i] = v; tick(parts[0] * 0.15 + parts[1] * 0.15 + parts[2] * 0.7); };
    this.sky = new Sky(sh); await this.sky.load(b.field.sky, f.r, sh, lin(bio.bounce), b.field.sun, b.field.haze ?? 1); f.wb = this.sky.info.wb; Object.assign(sh, groundUniforms(field, bio)); const hs = hillShade(field, sh.uSunDir.value); sh.uHill.value = hs.uHill.value; sh.uHillK.value = hs.uHillK.value; this.state = new Uint8Array(512 * 512 * 4); sh.uState.value = rgba8(this.state, 512); const dirt = lin(bio.dirt[0]); sh.uDirt.value.set(dirt.r, dirt.g, dirt.b, bio.dirt[1]); const w = b.field.wind ?? 0.45; sh.uWind.value.set(0.8, 0.6, w); up(0, 1);
    const units: ArmyUnit[] = []; let first = 0; sides.forEach((s, si) => { for (const u of s.units) { const n = u.men + (u.leader ? 1 : 0); units.push({ T: TROOPS[u.troop], first, n, side: si, leader: u.leader }); first += n; } }); this.army = new Army(f, this.height, units);
    this.forest = new Forest(f, this.height, bio.snow ? 0.8 : 0); const land = (async () => { const tex = await groundTextures(bio, 8); up(1, 0.6); this.terrain = new Terrain(field, bio, sh, tex, 1, b.field.forest ?? 0); f.scene.add(this.terrain.mesh); f.caster.add(this.terrain.shadow); for (const m of waterMeshes(field, sh, bio)) f.clear.add(m); await this.forest.build(field.trees, this.quality); this.grass = new Grass(field, bio, sh, this.quality); f.scene.add(...this.grass.meshes, this.sky.mesh); up(1, 1); })();
    await Promise.all([land, this.army.load((d, n) => up(2, d / n))]);
    const wet = b.field.weather === 'rain' || b.field.weather === 'snow' || !!bio.snow; this.fx = new Fx(f, this.army, this.height, { dust: bio.dust, dusty: wet ? 0.25 : /desert|sand|india|africa|steppe$|prairie|greece/.test(b.field.biome) ? 1.5 : 0.8, snow: !!bio.snow, quality: this.quality }); new CrowdShade(f, this.army, this.army.n);
    f.pre.unshift(() => { this.terrain.update(f.cam, f.vp, this.quality); this.sky.update(f.inv); this.grass.update(f.cam, f.vp); this.forest.update(f.cam, f.vp); });
  }
  // everything that happened in one step of the battle
  events(ev: ArrayLike<number>) {
    const x = this.fx, y = this.army; for (let k = 0; k < ev.length; k += ESTRIDE) { const t = ev[k], a = ev[k + 1], b = ev[k + 2], c = ev[k + 3], d = ev[k + 4], e = ev[k + 5], f = ev[k + 6], g = ev[k + 7], h = ev[k + 8];
      if (t === E.death) { y.die(a, b, c, d, e, f); if (y.st[a] === 9) x.fall(a); if (e === 1 || e === 5) x.walkDust(y.x[a], y.y[a], y.z[a], b, c, true); }
      else if (t === E.arrow) x.launch(a, b, c, d, e, f, g, h); else if (t === E.stick) x.stick(a, b, c, d, e, f); else if (t === E.bounce) x.bounce(a, b, c, d, e, f, g, h);
      else if (t === E.shot) { if (g < 2) x.musket(a, b, c, d, e, g === 0); const X = a + Math.sin(d) * f, Z = c + Math.cos(d) * f; if (x.r() < 0.35) { const Y = this.height(X, Z); if (b + e * f < Y + 0.5) x.kick(X, Y, Z, 0.25); } }
      else if (t === E.blood) x.blood(a, this.height(a, b) + c, b, d, e, f);
      else if (t === E.crash) x.walkDust(a, this.height(a, b), b, 0, 0, true);
      else if (t === E.boom) { x.boom(a, b, c, d); this.stain(a, c, d * 0.45, 2, 200); } } }
  // marks on the ground: 0 trampled, 1 blood, 2 scorched
  stain(x: number, z: number, r: number, ch: number, v: number) { const S = 512, s = S / this.field.size, u = (x / this.field.size + 0.5) * S, w = (z / this.field.size + 0.5) * S, R = Math.max(1, Math.ceil(r * s)); for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const a = Math.floor(u) + i, b = Math.floor(w) + j; if (a < 0 || b < 0 || a >= S || b >= S) continue; const d = Math.hypot(a + 0.5 - u, b + 0.5 - w) / (r * s + 0.5); if (d > 1) continue; const o = (a + b * S) * 4 + ch; this.state[o] = Math.min(255, this.state[o] + v * (1 - d)); } this.dirty = true; }
  private wear(dt: number) { // feet churn up the grass, and dry ground smokes
    const y = this.army, n = y.n, f = this.fx; const K = Math.max(1, Math.round(n * dt * 3)); for (let q = 0; q < K; q++) { const i = Math.floor(f.r() * n); if (!y.shownAt[i]) continue; const v = Math.hypot(y.vx[i], y.vz[i]), h = y.hx[i] >= 0; if (v < 0.4) continue; this.stain(y.x[i] + (f.r() - 0.5), y.z[i] + (f.r() - 0.5), 0.6, 0, (h ? 26 : 9) * Math.min(1.6, 0.6 + v * 0.2)); if (v > 1.2 && f.r() < Math.min(1, (h ? 0.55 : 0.2) * f.dustK * Math.min(1.5, v * 0.25))) f.walkDust(y.x[i], y.y[i], y.z[i], y.vx[i], y.vz[i], h); }
    for (const d of y.fallen.down) { f.pool(d.x, d.z, 0.3 + f.r() * 0.45); this.stain(d.x, d.z, 0.9, 1, 60); } y.fallen.down.length = 0; this.dirtyT += dt; if (this.dirty && this.dirtyT > 0.25) { this.dirty = false; this.dirtyT = 0; this.frame.shared.uState.value.needsUpdate = true; } }
  reset(snap: Float32Array) { this.army.reset(snap); this.fx.clear(); this.state.fill(0); this.frame.shared.uState.value.needsUpdate = true; }
  update(alpha: number, dt: number) { this.time += dt; this.army.update(alpha, this.time, dt); if (dt > 0.001) this.wear(dt); this.fx.update(this.time); }
  clock = 0;
  draw(dt: number) { this.clock += dt; this.frame.height = Math.max(2, this.frame.cam.position.y - this.height(this.frame.cam.position.x, this.frame.cam.position.z)); this.frame.render(this.clock, dt); }
}
export type { Sim };
export const look = (cam: THREE.PerspectiveCamera, x: number, y: number, z: number, yaw: number, pitch: number) => { cam.position.set(x, y, z); cam.lookAt(x + Math.sin(yaw) * Math.cos(pitch), y + Math.sin(pitch), z + Math.cos(yaw) * Math.cos(pitch)); };
