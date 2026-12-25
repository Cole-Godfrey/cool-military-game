// moves the camera by itself: a slow look over the field before the battle, and film-like shots during it.
import type { Session, UnitView } from './session.ts';
import { ui } from './session.ts';

type Shot = { kind: 'side' | 'over' | 'chase' | 'high'; u: number; t: number; for: number; side: number };
export class Director {
  private t = 0; private shot: Shot | null = null; private seed = 7;
  constructor(private s: Session) {}
  private r() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
  reset() { this.shot = null; this.t = 0; }
  // drift along both lines while the player reads
  brief(dt: number) {
    this.t += dt; const l = ui.units.value.filter(u => !u.waiting), mine = l.filter(u => u.mine), c = (q: UnitView[]) => { let x = 0, z = 0, n = 0; for (const u of q) { x += u.x * u.n; z += u.z * u.n; n += u.n; } return [x / Math.max(1, n), z / Math.max(1, n)]; }, [ax, az] = c(mine), [bx, bz] = c(l.filter(u => !u.mine)), yaw = Math.atan2(bx - ax, bz - az), a = this.t * 0.045, off = 0.95 + Math.sin(a) * 0.5; const wide = this.s.size[0] > 900; this.s.rig.stiff = 2.2; this.s.rig.set({ x: ax + (wide ? Math.cos(yaw) * 9 : 0) + Math.sin(a * 0.7) * 16 * Math.cos(yaw), z: az - (wide ? Math.sin(yaw) * 9 : 0) - Math.sin(a * 0.7) * 16 * Math.sin(yaw), yaw: yaw + off, pitch: 0.17 + 0.05 * Math.sin(a * 1.3), dist: 27 + 7 * Math.sin(a * 0.9), lift: 0.6 }); }
  update(dt: number, sim: number) {
    const L = ui.units.value, live = L.filter(u => !u.gone && !u.waiting); if (!live.length) return; const rig = this.s.rig;
    if (ui.cam.value === 'follow') { const u = L.find(q => q.id === ui.sel.value) ?? live.find(q => q.mine)!; if (!u || u.gone) { ui.cam.value = 'free'; return; } rig.stiff = 3; rig.set({ x: u.x + Math.sin(u.yaw) * u.hd, z: u.z + Math.cos(u.yaw) * u.hd }); return; }
    void sim; const k = this.shot; if (!k || (k.t += dt) > k.for || L[k.u].gone) this.cut(live); const q = this.shot!, u = L[q.u], p = q.t / q.for; if (!u) return; rig.stiff = 3; const front = u.yaw;
    if (q.kind === 'side') rig.set({ x: u.x + Math.sin(front) * (u.hd + 1), z: u.z + Math.cos(front) * (u.hd + 1), yaw: front + q.side * (1.15 - p * 0.35), pitch: 0.11 + p * 0.05, dist: 11 + Math.min(14, u.hw * 0.4) + p * 4, lift: 0.35 });
    else if (q.kind === 'over') rig.set({ x: u.x + Math.sin(front) * u.hd, z: u.z + Math.cos(front) * u.hd, yaw: front + q.side * (0.35 - p * 0.3), pitch: 0.24, dist: 15 + u.hd + p * 3, lift: 0.8 });
    else if (q.kind === 'chase') rig.set({ x: u.x, z: u.z, yaw: front + q.side * 2.5, pitch: 0.12, dist: 14 + u.hd + 3 * p, lift: 0.7 });
    else rig.set({ x: u.x, z: u.z, yaw: front + q.side * (0.7 + p * 0.3), pitch: 0.5, dist: 62 + p * 14, lift: 0 });
  }
  private cut(l: UnitView[]) { // where is something happening
    const busy = l.filter(u => u.contact > 0.12 && !u.broken), pool = busy.length ? busy : l.filter(u => !u.broken), from = pool.length ? pool : l; let u = from[Math.floor(this.r() * from.length)]; if (this.shot && from.length > 1) for (let i = 0; i < 5 && u.i === this.shot.u; i++) u = from[Math.floor(this.r() * from.length)]; const x = this.r(), kind = this.t++ % 4 === 3 ? 'high' : busy.length ? (x < 0.55 ? 'side' : 'over') : u.kind === 'horse' && x < 0.6 ? 'chase' : x < 0.5 ? 'side' : 'over'; this.shot = { kind, u: u.i, t: 0, for: 6 + this.r() * 3, side: this.r() < 0.5 ? 1 : -1 }; const L = ui.units.value[u.i], d = { ...this.shot }; void L; void d; const s = this.shot; s.t = 0; const old = this.s.rig.stiff; this.snapTo(); this.s.rig.stiff = old; }
  private snapTo() { const q = this.shot!, u = ui.units.value[q.u], f = u.yaw; const rig = this.s.rig; if (q.kind === 'side') rig.set({ x: u.x + Math.sin(f) * (u.hd + 1), z: u.z + Math.cos(f) * (u.hd + 1), yaw: f + q.side * 1.15, pitch: 0.11, dist: 11 + Math.min(14, u.hw * 0.4), lift: 0.35 }, true); else if (q.kind === 'over') rig.set({ x: u.x + Math.sin(f) * u.hd, z: u.z + Math.cos(f) * u.hd, yaw: f + q.side * 0.35, pitch: 0.24, dist: 15 + u.hd, lift: 0.8 }, true); else if (q.kind === 'chase') rig.set({ x: u.x, z: u.z, yaw: f + q.side * 2.5, pitch: 0.12, dist: 14 + u.hd, lift: 0.7 }, true); else rig.set({ x: u.x, z: u.z, yaw: f + q.side * 0.7, pitch: 0.5, dist: 62, lift: 0 }, true); }
}
