// builds poses for the 22-bone rig: torso angles, two-bone limbs, and hands that close around whatever they hold.
import { Matrix4, Quaternion, Vector3 } from 'three';
import { B, NBONES, PARENT } from '../../src/shared/rig.ts';
import type { Human } from './human.ts';
import { clamp } from './sdf.ts';

export type P3 = [number, number, number];
export interface Pose { q: Quaternion[]; p: Vector3[] } // global rotation from rest and global position per bone
const R = Math.PI / 180, Y = new Vector3(0, 1, 0);
export const vec = (a: P3) => new Vector3(a[0], a[1], a[2]);
export const euler = (yaw: number, pitch: number, roll: number) => new Quaternion().setFromAxisAngle(Y, yaw * R).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), pitch * R)).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), roll * R));
// rotation taking +y to d and +z as close as possible to e
export function frame(d: Vector3, e: Vector3): Quaternion {
  const y = d.clone().normalize(), z = e.clone().addScaledVector(y, -e.dot(y)); if (z.lengthSq() < 1e-6) z.set(1, 0, 0).addScaledVector(y, -y.x); z.normalize(); const x = new Vector3().crossVectors(y, z); return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, z));
}

export interface Hold { p: Vector3; axis: Vector3 | null; pole: Vector3; along?: Vector3 } // where the fist goes, the bar inside it (thumb end), where the elbow points, and which way the knuckles should lie

export class Rigger {
  J: Vector3[]; last: Record<string, Vector3 | undefined> = {};
  constructor(public h: Human) { this.J = h.joints; }
  blank(): Pose { return { q: Array.from({ length: NBONES }, () => new Quaternion()), p: this.J.map(j => j.clone()) }; }
  from(q: Quaternion[], pel: Vector3): Pose { const o: Pose = { q: q.map(a => a.clone()), p: [] }; o.p[0] = pel.clone(); this.fk(o); return o; }
  joint(o: Pose, i: number) { o.p[i] = this.J[i].clone().sub(this.J[PARENT[i]]).applyQuaternion(o.q[PARENT[i]]).add(o.p[PARENT[i]]); }
  fk(o: Pose, from = 1) { for (let i = from; i < NBONES; i++) this.joint(o, i); }

  torso(o: Pose, chest: P3, head: P3) {
    const c = euler(...chest); o.q[B.chest] = c; o.q[B.spine] = o.q[B.pelvis].clone().slerp(c, 0.55); o.q[B.head] = euler(...head); o.q[B.neck] = c.clone().slerp(o.q[B.head], 0.5); o.q[B.clavL] = c.clone(); o.q[B.clavR] = c.clone(); o.q[B.extra] = c.clone();
    for (const b of [B.spine, B.chest, B.neck, B.head, B.clavL, B.clavR, B.extra, B.uarmL, B.uarmR]) this.joint(o, b);
  }

  // two-bone chain from root bone a (rest a->b->c) reaching target
  private chain(o: Pose, a: number, b: number, c: number, target: Vector3, pole: Vector3) {
    const J = this.J, l1 = J[a].distanceTo(J[b]), l2 = J[b].distanceTo(J[c]), s = o.p[a], d = target.clone().sub(s); let L = d.length(); const mx = (l1 + l2) * 0.9985, mn = Math.abs(l1 - l2) + 0.02; const n = d.clone().normalize(); L = clamp(L, mn, mx);
    const ca = clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1), pp = pole.clone().addScaledVector(n, -pole.dot(n)).normalize(); const mid = s.clone().addScaledVector(n, l1 * ca).addScaledVector(pp, l1 * Math.sqrt(1 - ca * ca)), end = s.clone().addScaledVector(n, L);
    // keep the hinge axis consistent so the limb never twists
    const r1 = J[b].clone().sub(J[a]).normalize(), r2 = J[c].clone().sub(J[b]).normalize(), rx = new Vector3().crossVectors(r1, r2).normalize(); const w1 = mid.clone().sub(s).normalize(), w2 = end.clone().sub(mid).normalize(); let wx = new Vector3().crossVectors(w1, w2); if (wx.lengthSq() < 1e-5) wx = new Vector3().crossVectors(w1, pp).negate(); wx.normalize();
    const basis = (y: Vector3, x: Vector3) => new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, new Vector3().crossVectors(x, y))); o.q[a] = basis(w1, wx).multiply(basis(r1, rx).invert()); o.q[b] = basis(w2, wx).multiply(basis(r2, rx).invert()); o.p[b] = mid; o.p[c] = end; return end;
  }

  arm(o: Pose, s: 'L' | 'R', hold: Hold, wide = 1) {
    const cl = s === 'L' ? B.clavL : B.clavR, ua = s === 'L' ? B.uarmL : B.uarmR, fa = s === 'L' ? B.farmL : B.farmR, ha = s === 'L' ? B.handL : B.handR, wb = s === 'L' ? B.off : B.weapon, g = this.h.grip[s], J = this.J;
    // the collarbone follows the hand a little
    const cq = o.q[B.chest], v = hold.p.clone().sub(o.p[cl]).applyQuaternion(cq.clone().invert()).normalize(), v0 = J[ha].clone().sub(J[cl]).normalize(), full = new Quaternion().setFromUnitVectors(v0, v); o.q[cl] = cq.clone().multiply(new Quaternion().slerp(full, 0.22 * wide)); this.joint(o, ua);
    const off = J[wb].clone().sub(J[ha]);
    if (!hold.axis) { const t = hold.p.clone(); for (let i = 0; i < 3; i++) { this.chain(o, ua, fa, ha, t, hold.pole); o.q[ha] = o.q[fa].clone(); t.copy(hold.p).sub(off.clone().applyQuaternion(o.q[ha])); } this.chain(o, ua, fa, ha, t, hold.pole); o.q[ha] = o.q[fa].clone(); return; }
    // spin the fist around the bar and keep the least bent wrist
    const ax = hold.axis.clone().normalize(), rest = new Matrix4().makeBasis(g.axis, g.along, new Vector3().crossVectors(g.axis, g.along)), ri = new Quaternion().setFromRotationMatrix(rest).invert(); const u = new Vector3().crossVectors(ax, Math.abs(ax.y) < 0.9 ? Y : new Vector3(1, 0, 0)).normalize(), w = new Vector3().crossVectors(ax, u); let best = 1e9, bq = new Quaternion(), bt = new Vector3(), ba = new Vector3(); const prev = this.last[s];
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2, al = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a)); const q = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(ax, al, new Vector3().crossVectors(ax, al))).multiply(ri), t = hold.p.clone().sub(off.clone().applyQuaternion(q));
      this.chain(o, ua, fa, ha, t, hold.pole); const f = o.p[ha].clone().sub(o.p[fa]).normalize(); const bend = 1 - f.dot(g.along.clone().applyQuaternion(q)), reach = o.p[ha].distanceTo(t), roll = 1 - J[ha].clone().sub(J[fa]).normalize().applyQuaternion(o.q[fa]).dot(f); void roll;
      const twist = o.q[fa].clone().invert().multiply(q), tw = 2 * Math.acos(clamp(Math.abs(twist.w))); const c = bend * 2 + reach * 30 + tw * 0.25 + (prev ? (1 - prev.dot(al)) * 0.5 : 0) + (hold.along ? (1 - hold.along.dot(al)) * 2.4 : 0); if (c < best) { best = c; bq = q; bt = t; ba = al; }
    }
    this.last[s] = ba; this.chain(o, ua, fa, ha, bt, hold.pole); o.q[ha] = bq;
  }

  leg(o: Pose, s: 'L' | 'R', ankle: Vector3, yaw: number, pitch = 0, knee?: Vector3) {
    const th = s === 'L' ? B.thighL : B.thighR, sh = s === 'L' ? B.shinL : B.shinR, ft = s === 'L' ? B.footL : B.footR; this.joint(o, th); const pole = knee ?? new Vector3(Math.sin(yaw * R) * 0.9 + (s === 'L' ? 0.12 : -0.12), 0.1, Math.cos(yaw * R)); this.chain(o, th, sh, ft, ankle, pole); o.q[ft] = euler(yaw + (s === 'L' ? -6 : 6), pitch, 0);
  }
}
