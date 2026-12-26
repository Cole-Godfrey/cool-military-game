// moves the camera by itself: a slow look over the field before the battle, and film-like shots during it.
import { E, ESTRIDE, S, U } from '../sim/sim.ts';
import { eye, project, type View } from './camera.ts';
import type { Session, UnitView } from './session.ts';
import { play, ui } from './session.ts';

type Shot = { kind: 'side' | 'over' | 'face' | 'chase' | 'gun' | 'high'; u: number; t: number; for: number; side: 1 | -1; m: number; e: number }; // m: the one tank or elephant it stays with, or -1. e: the enemy a view from above has to show too, or -1
export class Director {
  private t = 0; private shot: Shot | null = null; private after = ""; private seed = 7;
  constructor(private s: Session) {}
  private r() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
  private heat: number[] = []; private seen = new Map<number, number>(); private cuts = 1; private away = 0;
  reset() { this.shot = null; this.last = null; this.heat = ui.units.value.map(() => 0); this.seen.clear(); this.cuts = 1; }
  // buildings push the camera up as it comes close, so it never ends up inside one
  roof = (x: number, z: number): number => { let top = -1e9; const H = this.s.world.height; for (const b of this.s.field.houses) { const dx = x - b.at[0], dz = z - b.at[1]; if (Math.abs(dx) + Math.abs(dz) > 40) continue; const a = ((b.rot ?? 0) * Math.PI) / 180, d = Math.hypot(Math.max(0, Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) - b.w / 2), Math.max(0, Math.abs(dx * Math.sin(a) + dz * Math.cos(a)) - b.l / 2)); top = Math.max(top, H(b.at[0], b.at[1]) + (b.h ?? 5) + Math.min(b.w, b.l) * 0.5 + 1.2 - Math.max(0, d - 1) * 2.2); } return top; };
  // how much further the camera has to tilt down to see over what stands in the way
  private look4 = 0; private over(v: View): number { for (const trees of [true, false]) for (let r = 0; r < 1.2; r += 0.1) { const p = v.pitch + r; if (p > 1.4) break; if (this.clear({ ...v, pitch: p }, trees)) return r; } return 0; }
  // nothing tall between the camera and what it looks at
  private clear(v: View, trees = true, m = -1): boolean {
    const f = this.s.field, H = this.s.world.height, [x, y, z, ty] = eye(v, H), n = Math.ceil(v.dist / 0.8);
    for (let i = 0; i <= n; i++) { const t = i / n, px = x + (v.x - x) * t, pz = z + (v.z - z) * t, py = y + (ty - y) * t; if (t < 0.92 && py < H(px, pz) + 0.35) return false;
      for (const b of f.houses) { const a = ((b.rot ?? 0) * Math.PI) / 180, dx = px - b.at[0], dz = pz - b.at[1]; const m = i < 6 ? 3.5 : i > n - 5 ? 0.2 : 1.2; if (Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) < b.w / 2 + m && Math.abs(dx * Math.sin(a) + dz * Math.cos(a)) < b.l / 2 + m && py < H(b.at[0], b.at[1]) + (b.h ?? 5) + b.w * 0.6 + 1) return false; } }
    for (const b of this.s.world.banners.list) { const dx = b.foot.x - x, dz = b.foot.z - z, d = Math.hypot(dx, dz); if (b.b >= 0 && d < 7 && (d < 1.5 || dx * (v.x - x) + dz * (v.z - z) > 0.5 * d * Math.hypot(v.x - x, v.z - z))) return false; } // no flag right in front of the lens
    const A = this.s.world.army, ex = v.x - x, ez = v.z - z, el = Math.hypot(ex, ez) || 1; for (const u of ui.units.value) if (!u.waiting && this.big(u)) for (let i = u.first; i < u.first + u.n; i++) { if (i === m || A.hpv[i] < 0) continue; const dx = A.x[i] - x, dz = A.z[i] - z, k = (dx * ex + dz * ez) / el; if (Math.hypot(dx, dz) < 6.5 || (k > 0 && k < el - 5 && Math.abs(dx * ez - dz * ex) / el < 3)) return false; } // nor another tank
    for (const [px, pz, r] of f.posts) { if (r < 0.7) continue; const k = Math.max(0, Math.min(0.8, ((px - x) * ex + (pz - z) * ez) / (el * el))); if (Math.hypot(x + ex * k - px, z + ez * k - pz) < r + 0.5 && y + (ty - y) * k < H(px, pz) + 2.8) return false; } // tents and wagons
    if (trees) for (const q of f.trees) { const dx = v.x - x, dz = v.z - z, k = Math.max(0, Math.min(0.85, ((q.x - x) * dx + (q.z - z) * dz) / (dx * dx + dz * dz))); const d = Math.hypot(x + dx * k - q.x, z + dz * k - q.z) / q.s; if (d > 4.4) continue; const h = (y + (ty - y) * k - H(q.x, q.z)) / q.s; if (/bush|hedge|scrub/.test(q.kind) ? h < 3 && d < 2 : h > 3.2 ? h < 13 : d < 1.3) return false; } return true; // a tree is a trunk with a wide crown from about three metres up
  }
  // how much of what a shot looks at shows over the ground and the grass on the way, from 0 to 1
  private shows(v: View): number {
    const w = this.s.world, H = w.height, [x, y, z] = eye(v, H), l = Math.hypot(v.x - x, v.z - z) || 1, ax = (v.z - z) / l, az = (x - v.x) / l, n = Math.ceil(l / 1.1); let ok = 0;
    for (const a of [-5, -2.5, 0, 2.5, 5]) { const tx = v.x + ax * a, tz = v.z + az * a, ty = H(tx, tz) + 1; let i = 1; for (; i < n - 1; i++) { const t = i / n, px = x + (tx - x) * t, pz = z + (tz - z) * t; if (y + (ty - y) * t < H(px, pz) + w.cover(px, pz) * 0.85) break; } if (i >= n - 1) ok += w.woods(tx, tz) ? 0.1 : 0.2; } return ok; // men among trees are hard to see
  }
  // somebody's back right in front of the lens
  private crowded(v: View): boolean {
    const A = this.s.world.army, H = this.s.world.height, [x, y, z] = eye(v, H), up = y - H(x, z), l = Math.hypot(v.x - x, v.z - z) || 1, fx = (v.x - x) / l, fz = (v.z - z) / l; if (up > 3.6) return false;
    for (let i = 0; i < A.n; i++) { if (A.st[i] >= S.down || A.hpv[i] < 0) continue; const dx = A.x[i] - x, dz = A.z[i] - z; if (dx * dx + dz * dz > 14) continue; const k = dx * fx + dz * fz, h = A.hx[i] >= 0; if (up < (h ? 3.6 : 2.5) && k > 0 && k < (h ? 3.7 : 3.1) && Math.abs(dx * fz - dz * fx) < (h ? 1.1 : 0.5) + k * 0.6) return true; } return false;
  }
  // look for the spot with the most soldiers in front of it, ours close by and theirs behind them
  private base: { u: UnitView; off: number } | null = null; private wide: View | null = null; private key = ''; snap = false; // snap: the panels have just appeared, so jump
  private scout() {
    const l = ui.units.value.filter(u => !u.waiting), mine = l.filter(u => u.mine), H = this.s.world.height, L = this.s.lens(); let best = -1e9, open = false; for (const u of mine) { if (u.kind === 'crew' && mine.length > 1) continue; for (const off of [-1.45, -1.1, -0.75, 0.75, 1.1, 1.45, 2.5, -2.5]) { const v = this.look(u, off, 0), e = eye(v, H); const shut = [0, 1.5, 3, 4.5, 6, 7.5].filter(a => !this.clear(this.look(u, off, a))).length; let q = (Math.abs(off) > 2 ? -6 : 0) - shut * 12; for (const o of l) for (let a = -1; a <= 1; a += 0.25) { const x = o.x + a * o.hw * Math.cos(o.yaw), z = o.z - a * o.hw * Math.sin(o.yaw), p = project(v, e, [x, H(x, z) + 1, z], L); if (p && Math.abs(p[0]) < 0.95 && Math.abs(p[1]) < 1 && p[2] > 7) q += ((o.n / 9) * (o.mine ? 1 : 1.3) * Math.min(1, 22 / p[2])) / 6; } if (u.boss) q += 2; if (q > best) { best = q; open = shut < 4; this.base = { u, off }; } } } this.wide = open ? null : this.above(l, mine);
  }
  // an army hidden among trees: look over the tops at the ground it has to win
  private above(l: UnitView[], mine: UnitView[]): View | null {
    const mid = (a: UnitView[]) => { let x = 0, z = 0, n = 0; for (const u of a) { x += u.x * u.n; z += u.z * u.n; n += u.n; } return [x / n, z / n]; }, g = play().goal, theirs = l.filter(u => !u.mine); if (!mine.length || !theirs.length) return null; const a = mid(mine), b = g.kind === 'take' || g.kind === 'hold' ? g.zone : mid(theirs), dx = b[0] - a[0], dz = b[1] - a[1], far = Math.hypot(dx, dz);
    for (const pitch of [0.26, 0.34, 0.44, 0.56, 0.7]) for (const off of [0.3, -0.3, 0]) { const v: View = { x: a[0] + dx * 0.8, z: a[1] + dz * 0.8, yaw: Math.atan2(dx, dz) + off, pitch, dist: Math.max(48, Math.min(110, far * 0.9)) }; if (this.clear(v)) return v; } return null;
  }
  private look(u: UnitView, off: number, a: number): View { const L = this.s.lens(), low = Math.min(0.17, Math.atan(L.ty) * 0.6), along = Math.sin(a * 0.7) * Math.min(11, u.hw * 0.7), x = u.x + along * Math.cos(u.yaw), z = u.z - along * Math.sin(u.yaw); return { x, z, yaw: u.yaw + off + Math.sin(a) * 0.16, pitch: low * (1 + 0.18 * Math.sin(a * 1.3)), dist: (23 + Math.min(9, u.hw * 0.3) + 3 * Math.sin(a * 0.9)) * (L.tx < 0.25 ? 1.2 : 1), lift: 0.6 }; } // low enough to see the sky, also in the narrow strip a phone has
  // drift along our line while the player reads
  brief(dt: number) {
    const key = this.s.cover.map(v => Math.round(v / 40)).join(); this.snap = key !== this.key && this.t < 0.8; if (key !== this.key || !this.base) { this.key = key; this.scout(); } this.t += dt; if (!this.base) return; this.s.rig.stiff = 2.2; this.s.rig.set(this.wide ? { ...this.wide, yaw: this.wide.yaw + Math.sin(this.t * 0.06) * 0.2 } : this.look(this.base.u, this.base.off, this.t * 0.06), this.snap);
  }

  // ---------- film: pick something worth watching, hold it for a few seconds, cut
  // events warm up the units they happen to, so the camera knows where the fighting is
  note(ev: Float32Array) {
    const specs = this.s.specs, of = (e: number) => { for (let i = specs.length - 1; i >= 0; i--) if (e >= specs[i].first) return i; return 0; }, add = (i: number, k: number) => (this.heat[i] = Math.min(12, (this.heat[i] ?? 0) + k));
    for (let k = 0; k < ev.length; k += ESTRIDE) { const e = ev[k]; if (e === E.death) { const i = of(ev[k + 1]); add(i, this.big(ui.units.value[i]) ? 4 : 0.5); } else if (e === E.tank) add(of(ev[k + 1]), 1.5); else if (e === E.shot) add(of(ev[k + 8]), 0.09); else if (e === E.unit && ev[k + 2] === U.breaks) add(ev[k + 1], 3); }
  }
  update(dt: number) {
    const L = ui.units.value, live = L.filter(u => !u.gone && !u.waiting), rig = this.s.rig; if (!live.length) return; const cool = Math.exp(-dt / 3); for (let i = 0; i < this.heat.length; i++) this.heat[i] *= cool;
    if (ui.cam.value === 'follow') { const u = L.find(q => q.id === ui.sel.value) ?? live.find(q => q.mine); if (!u || u.gone) { ui.cam.value = 'free'; return; } if (this.after !== u.id) { this.after = u.id; if (rig.want.dist > 62) rig.set({ dist: 30 + u.hw * 0.9 + u.hd, pitch: 0.34 }); } rig.stiff = 3; rig.set({ x: u.x + Math.sin(u.yaw) * u.hd, z: u.z + Math.cos(u.yaw) * u.hd, lift: 0 }); if ((this.look4 -= dt) < 0) { this.look4 = 0.2; rig.raise = this.over(rig.want); } return; } this.after = '';
    const q = this.shot; if (!q || (q.t += dt) > q.for || L[q.u].gone || (q.kind !== 'high' && L[q.u].broken && q.t > 3)) { this.cut(live); return; } if ((this.look4 -= dt) < 0) { this.look4 = 0.25; if (q.t > 2 && (this.crowded(rig.now) || (q.kind !== 'high' && this.shows(rig.now) < 0.3))) { this.cut(live); return; } } rig.stiff = 3; rig.set(this.frame(q, q.t / q.for));
  }
  // when it is over, come down to whoever is left standing
  end(dt: number, won: boolean) {
    if (!this.last) { this.last = { v: null, u: 0, t: 0 }; const l = ui.units.value.filter(u => !u.gone && !u.broken && !u.waiting && u.mine === won && u.ready > 4).sort((a, b) => b.ready + b.kills * 2 - a.ready - a.kills * 2); search: for (const u of l.slice(0, 5)) for (const off of [0.6, -0.6, 2.5, -2.5, 1.4, -1.4]) { const v: View = { x: u.x, z: u.z, yaw: u.yaw + off, pitch: 0.17, dist: 17 + Math.min(14, u.hw * 0.55), lift: 0.4 }; if (this.clear(v) && this.clear({ ...v, yaw: v.yaw + 0.25 }) && this.clear({ ...v, yaw: v.yaw - 0.25 })) { this.last.v = v; this.last.u = u.i; break search; } } }
    const q = this.last; if (!q.v) return; q.t += dt; this.s.rig.stiff = 1.3; const u = ui.units.value[q.u]; if (!u.gone) { q.v.x = u.x; q.v.z = u.z; } this.s.rig.set({ ...q.v, yaw: q.v.yaw + Math.sin(q.t * 0.07) * 0.25 });
  }
  private last: { v: View | null; u: number; t: number } | null = null;
  private big(u: UnitView) { return u.kind === 'tank' || u.kind === 'elephant'; }
  private frame(q: Pick<Shot, 'kind' | 'u' | 'side' | 'm'> & { e?: number }, p: number): View {
    const A = this.s.world.army, o = ui.units.value[q.u], u = q.m < 0 ? o : { ...o, x: A.x[q.m], z: A.z[q.m], yaw: A.yaw[q.m], hw: 5, hd: 3.2 }, f = u.yaw, s = Math.sin(f), c = Math.cos(f), edge = { x: u.x + s * (u.hd + 0.8), z: u.z + c * (u.hd + 0.8) }, k = q.side, big = u.kind === 'horse' || this.big(u) ? 4 : 0;
    if (q.kind === 'side') return { ...edge, yaw: f + k * (1.2 - p * 0.35), pitch: 0.1 + p * 0.05, dist: 10 + big + Math.min(9, u.hw * 0.3) + p * 3, lift: 0.3 };
    if (q.kind === 'over') return { ...edge, yaw: f + k * (0.42 - p * 0.3), pitch: 0.2, dist: 11 + big + u.hd * 1.6 + p * 3, lift: 0.7 };
    if (q.kind === 'face') return { x: u.x + s * u.hd - k * c * u.hw * 0.3, z: u.z + c * u.hd + k * s * u.hw * 0.3, yaw: f + Math.PI + k * (0.55 - p * 0.3), pitch: 0.1, dist: 13 + big + Math.min(6, u.hw * 0.2), lift: 0.3 };
    if (q.kind === 'chase') return { x: u.x + s * 3, z: u.z + c * 3, yaw: f + k * (1.75 - p * 0.5), pitch: 0.11, dist: 15 + u.hd, lift: 0.5 };
    if (q.kind === 'gun') return { x: u.x, z: u.z, yaw: f + k * (0.75 - p * 0.25), pitch: 0.2, dist: 14 + u.hw * 0.5, lift: 0.3 };
    let x = 0, z = 0, n = 0; ui.units.value.forEach((o, i) => { if (o.gone || o.waiting) return; const w = (0.2 + (this.heat[i] ?? 0) + (o.contact > 0.1 ? 3 : 0)) * Math.exp(-Math.hypot(o.x - u.x, o.z - u.z) / 26); x += o.x * w; z += o.z * w; n += w; }); x /= n; z /= n; const e = q.e !== undefined && q.e >= 0 ? ui.units.value[q.e] : null; let gap = 0; if (e) { const dx = e.x - x, dz = e.z - z; gap = Math.hypot(dx, dz); const to = Math.min(0.42, 30 / Math.max(1, gap)); x += dx * to; z += dz * to; }
    return { x, z, yaw: this.away + k * (0.5 - p * 0.35), pitch: 0.43, dist: Math.max(46, Math.min(96, 38 + u.hw * 0.8 + gap * 0.45)) + p * 8, lift: 0 };
  }
  // how many of a unit are close to what the camera looks at. the middle of a scattered one can be empty
  private near(u: UnitView, v: View): number { const A = this.s.world.army; let n = 0; for (let i = u.first; i < u.first + u.n; i++) if (A.st[i] !== S.dead && A.st[i] !== S.gone && Math.hypot(A.x[i] - v.x, A.z[i] - v.z) < 10) n++; return n; }
  private cut(live: UnitView[]) {
    this.away = this.homeYaw(live); let best = -1e9, got: Shot | null = null; const was = this.shot; for (const [k, v] of this.seen) this.seen.set(k, v * 0.62); const warm = (u: UnitView) => (this.heat[u.i] ?? 0) + u.contact * 4 - (u.kind === 'crew' ? 6 : 0), hot = live.reduce((a, b) => (warm(b) > warm(a) ? b : a));
    for (const u of live) for (const kind of ['side', 'over', 'face', 'chase', 'gun', 'high'] as const) {
      const busy = u.contact > 0.12, crew = u.kind === 'crew'; if ((kind === 'gun') !== crew && kind !== 'high') continue; if (kind === 'high' && u !== hot) continue; let q = Math.min(8, this.heat[u.i] ?? 0) * 1.3 + (busy ? 6 : 0) + (u.charging ? 5 : 0) + (u.moving ? 2 : 0) + (u.mine ? (was ? 1.5 : 6) : 0) - (u.mine === (this.turns > 0) ? Math.max(0, Math.abs(this.turns) - 1) * 3.5 : 0) + (u.boss ? 1 : 0) + (this.big(u) ? 2 : 0) - (u.broken ? 8 : 0) - (this.seen.get(u.i) ?? 0) * 5 - (was?.kind === kind ? 3 : 0);
      if (kind === 'side') q += busy ? 3 : -1; else if (kind === 'over') q += busy ? 1 : 1.5; else if (kind === 'face') q += u.moving && !busy ? 3 : -5; else if (kind === 'chase') q += (u.kind === 'horse' || u.kind === 'tank') && u.moving && !busy ? 4 : -7; else if (kind === 'high') q = 4 + (this.cuts % 5 === 0 ? 14 : -8);
      const e = kind === 'high' ? this.foe(u, live) : -1; if (kind === 'high') q -= ui.phase.value === 'over' ? 30 : e < 0 ? 12 : 0; let m = -1; if (this.big(u) && kind !== 'high') { const A = this.s.world.army; let k = 0; for (let i = u.first; i < u.first + u.n; i++) if (A.st[i] < S.flee && this.r() * ++k < 1) m = i; if (m < 0) continue; }
      else if (kind !== 'high' && !crew) { const n = this.near(u, this.frame({ kind, u: u.i, side: 1, m }, 0)); q += n < 4 ? -12 : Math.min(3, n / 8); }
      for (const side of [1, -1] as const) { const s = q + this.r() * 3; if (s <= best) continue; const a = this.frame({ kind, u: u.i, side, m, e }, 0), b = this.frame({ kind, u: u.i, side, m, e }, 1); if (!this.clear(a, true, m) || !this.clear(b, true, m) || this.crowded(a) || this.crowded(b)) continue; const seen = kind === 'high' ? 1 : Math.min(this.shows(a), this.shows(b)); if (seen < 0.35 || s - (1 - seen) * 8 <= best) continue; best = s - (1 - seen) * 8; got = { kind, u: u.i, side, m, e, t: 0, for: (kind === 'high' ? 6.5 : 5) + this.r() * 2.5 }; }
    }
    this.cuts++; this.shot = got ?? { kind: 'high', u: hot.i, side: 1, m: -1, e: this.foe(hot, live), t: 0, for: 5 }; const mine = ui.units.value[this.shot.u].mine; this.turns = mine === (this.turns > 0) ? this.turns + (mine ? 1 : -1) : mine ? 1 : -1; if (this.shot.kind !== 'high') this.seen.set(this.shot.u, (this.seen.get(this.shot.u) ?? 0) + 1); this.s.rig.set(this.frame(this.shot, 0), true);
  }
  private foe(u: UnitView, live: UnitView[]): number { let d = 130, e = -1; for (const o of live) if (o.mine !== u.mine && !o.broken) { const k = Math.hypot(o.x - u.x, o.z - u.z); if (k < d) { d = k; e = o.i; } } return e; }
  private turns = 0; // how many shots in a row were of our army (or, below zero, of theirs)
  private homeYaw(l: UnitView[]) { let x = 0, z = 0, a = 0, b = 0; for (const u of l) { if (u.mine) a += u.n; else b += u.n; } for (const u of l) { const w = u.mine ? -u.n / Math.max(1, a) : u.n / Math.max(1, b); x += u.x * w; z += u.z * w; } return Math.hypot(x, z) > 4 ? Math.atan2(x, z) : this.away; }
}
