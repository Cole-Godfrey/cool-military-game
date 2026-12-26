// war elephants and the people on their backs.
import * as THREE from 'three';
import { A, S } from '../sim/sim.ts';
import type { Army } from './army.ts';
import { AnimBank, Batch, loadModel, PoseSheet, STRIDE } from './crowd.ts';
import type { Frame } from './frame.ts';
import { Clips, V } from './motions.ts';
import { mul3, qmat, qmul } from './pose.ts';
import { asset } from '../shared/asset.ts';

type V3 = [number, number, number]; type Q4 = [number, number, number, number];
const SEATS: { bone: number; at: V3 }[] = [{ bone: 2, at: [0, 2.66, 1.0] }, { bone: 1, at: [0, 2.68, 0.3] }, { bone: 1, at: [0, 2.66, -0.45] }]; // driver on the neck, two on the back
export const CREW = SEATS.length;
interface Kind { name: string; lods: Batch[]; cast: Batch[]; count: number }
export class Beasts {
  bank!: AnimBank; C!: Clips; sheet!: PoseSheet; kinds: Kind[] = []; private kind: Uint8Array; private clip: Int16Array; private f: Float32Array; private pc: Int16Array; private pf: Float32Array; private k: Float32Array; private ph: Float32Array; private pit: Float32Array; private end: Float32Array; private gait: Uint8Array; private size: Float32Array; private fr = new THREE.Frustum(); private sp = new THREE.Sphere();
  constructor(private frame: Frame, private height: (x: number, z: number) => number, private army: Army, public who: number[], private rnd: (i: number, k: number) => number) {
    const n = who.length, F = () => new Float32Array(n); this.kind = new Uint8Array(n); this.clip = new Int16Array(n).fill(-1); this.f = F(); this.pc = new Int16Array(n).fill(-1); this.pf = F(); this.k = F().fill(1); this.ph = F(); this.pit = F(); this.end = F().fill(-1); this.gait = new Uint8Array(n); this.size = F();
    who.forEach((i, e) => { const name = army.units[army.unit[i]].T.horse!; let k = this.kinds.findIndex(q => q.name === name); if (k < 0) { k = this.kinds.length; this.kinds.push({ name, lods: [], cast: [], count: 0 }); } this.kinds[k].count++; this.kind[e] = k; this.ph[e] = rnd(i, 3); this.size[e] = 0.94 + rnd(i, 4) * 0.12; });
  }
  async load() {
    this.bank = await AnimBank.load(asset('elephant.bin')); this.C = new Clips(this.bank.clips); this.sheet = new PoseSheet(this.who.length, this.bank, 24); const sh = this.frame.shared;
    await Promise.all(this.kinds.map(async k => { const m = await loadModel(asset(`u/${k.name}.bin`), 8), near = m.lods.map((q, i) => new Batch(q, this.sheet, k.count, i ? 2 : 4, sh, false, true)); k.lods = [near[0], ...near]; k.cast = m.lods.map(q => new Batch(q, this.sheet, k.count, 2, sh, true, true)); for (const b of near) { b.mesh.renderOrder = -1; this.frame.scene.add(b.mesh); } for (const b of k.cast) this.frame.caster.add(b.mesh);
      this.army.close.push(async () => { const [q] = (await loadModel(asset(`u/${k.name}.near.bin`), 8)).lods, b = new Batch(q, this.sheet, k.count, 4, sh, false, true); b.mesh.renderOrder = -1; this.frame.later.push(() => this.frame.r.initTexture(q.map), () => this.frame.r.initTexture(q.nrm), () => { this.frame.scene.add(b.mesh); k.lods[0] = b; }); }); }));
    this.frame.pre.push(() => this.sheet.render(this.frame.r)); const old = this.frame.onCascade; this.frame.onCascade = (c, m) => { old?.(c, m); for (const k of this.kinds) for (const b of k.cast) b.mesh.visible = false; if (c < 0) return; this.fr.setFromProjectionMatrix(m); for (const k of this.kinds) k.cast[c].begin(); this.who.forEach((i, e) => { if (!this.on(i)) return; this.sp.center.set(this.army.x[i], this.army.y[i] + 1.4, this.army.z[i]); this.sp.radius = 3; if (this.fr.intersectsSphere(this.sp)) this.kinds[this.kind[e]].cast[c].add(e); }); for (const k of this.kinds) k.cast[c].end(); };
  }
  private on(i: number) { return this.army.shownAt[i] > 0 || this.army.st[i] === 9; }
  rider(i: number, s = 1) { return this.army.n + this.who.indexOf(i) * CREW + s; }
  reset() { this.clip.fill(-1); this.k.fill(1); this.end.fill(-1); }
  // it goes down, and throws its crew off
  die(i: number, dx: number, dz: number, t: number) { const e = this.who.indexOf(i), y = this.army; if (this.end[e] >= 0) return; this.end[e] = t; for (let s = 0; s < CREW; s++) { const r = this.rider(i, s); y.vx[r] = y.vx[i] + (this.rnd(r, 5) - 0.5) * 2.5; y.vz[r] = y.vz[i] + (this.rnd(r, 6) - 0.5) * 2.5; y.die(r, dx, dz, 1.5, 0, 0); } }
  private bone(e: number, b: number): { q: Q4; p: V3 } { // same sums as the pose shader
    const I = this.sheet.inst, o = e * STRIDE, d = this.bank.tex.image.data as unknown as Float32Array; const at = (base: number, frame: number): [Q4, V3] => { const f = Math.floor(frame), k = frame - f, a = (base + f * 24 + b) * 8, c = a + (k > 0.001 ? 192 : 0); let s = 0; for (let j = 0; j < 4; j++) s += d[a + j] * d[c + j]; s = s < 0 ? -1 : 1; const q = [0, 1, 2, 3].map(j => d[a + j] + (d[c + j] * s - d[a + j]) * k) as Q4; return [q, [4, 5, 6].map(j => d[a + j] + (d[c + j] - d[a + j]) * k) as V3]; };
    let [q, p] = at(I[o + 4], I[o + 5]); const w = I[o + 12]; if (w < 0.999) { const [q2, p2] = at(I[o + 6], I[o + 7]); const s = q[0] * q2[0] + q[1] * q2[1] + q[2] * q2[2] + q[3] * q2[3] < 0 ? -1 : 1; q = q.map((v, j) => q2[j] * s + (v - q2[j] * s) * w) as Q4; p = p.map((v, j) => p2[j] + (v - p2[j]) * w) as V3; } const l = Math.hypot(...q); return { q: q.map(v => v / l) as Q4, p };
  }
  update(now: number, time: number, dt: number) {
    const y = this.army, C = this.C, I = this.sheet.inst, R = y.sheet.inst, H = y.C, cam = this.frame.cam, px1 = this.frame.h / (2 * Math.tan((cam.fov * Math.PI) / 360)); this.fr.setFromProjectionMatrix(this.frame.vp); for (const k of this.kinds) for (const b of k.lods) b.begin(); this.sheet.count = this.who.length;
    this.who.forEach((i, e) => {
      const u = y.units[y.unit[i]], T = u.T, dead = y.st[i] === 9; for (let s = 0; s < CREW; s++) if (y.st[this.rider(i, s)] !== 9) y.shownAt[this.rider(i, s)] = 0; if (!this.on(i)) return; const X = y.x[i], Z = y.z[i], yaw = y.yaw[i], v = Math.hypot(y.vx[i], y.vz[i]), pk = y.cur[i * 7 + 3] | 0, st = pk & 7, act = (pk >> 3) & 31, t = now - y.cur[i * 7 + 4] / 30, once = (id: number, q: number) => Math.min(0.9999, Math.max(0, q / C.dur[id])) * (C.n[id] - 1), o = e * STRIDE;
      let id: number, f: number; if (dead) { id = C.id.e_fall; f = once(id, time - this.end[e]); } else if (act >= A.hit1 && act <= A.hit3 && t < 1.65) { id = act === A.hit2 ? C.id.e_toss2 : C.id.e_toss; f = once(id, t); } else if ((act === A.rear || act === A.cheer) && t < 2.35) { id = C.id.e_trumpet; f = once(id, t); }
      else { const g = this.gait[e], n = v < (g ? 0.18 : 0.3) ? 0 : v < (g > 1 ? 2.5 : 3) ? 1 : 2; this.gait[e] = n; id = n === 0 ? C.id.e_idle : n === 1 ? C.id.e_walk : C.id.e_run; if (n) { this.ph[e] += (v * dt) / (C.stride[id] * this.size[e]); this.ph[e] -= Math.floor(this.ph[e]); f = this.ph[e] * (C.n[id] - 1); } else { const q = (time + this.rnd(i, 7) * 9) / C.dur[id]; f = (q - Math.floor(q)) * (C.n[id] - 1); } }
      if (this.clip[e] !== id) { if (this.clip[e] >= 0) { this.pc[e] = this.clip[e]; this.pf[e] = this.f[e]; this.k[e] = 0; } this.clip[e] = id; } this.f[e] = f; this.k[e] = Math.min(1, this.k[e] + dt / 0.35); const pr = this.pc[e] < 0 ? id : this.pc[e];
      const sn = Math.sin(yaw), cs = Math.cos(yaw), a = this.height(X + sn * 1.1, Z + cs * 1.1), b = this.height(X - sn * 1.1, Z - cs * 1.1), kk = dt > 0 ? 1 - Math.exp(-dt * 6) : 1; this.pit[e] += (-Math.atan2(a - b, 2.2) - this.pit[e]) * kk; const gy = (a + b) / 2; y.y[i] = gy;
      I[o] = X; I[o + 1] = gy; I[o + 2] = Z; I[o + 3] = yaw; I[o + 4] = C.at[id]; I[o + 5] = f; I[o + 6] = C.at[pr]; I[o + 7] = this.pf[e]; I[o + 12] = this.k[e]; I[o + 13] = 1; I[o + 16] = this.pit[e]; I[o + 17] = 0; I[o + 18] = this.size[e]; I[o + 20] = -1; I[o + 24] = T.coat![Math.floor(this.rnd(i, 8) * T.coat!.length)]; I[o + 25] = 0xffff; I[o + 26] = e; I[o + 27] = 0x808080;
      const d = Math.hypot(X - cam.position.x, gy + 1.5 - cam.position.y, Z - cam.position.z), p = (3 * px1) / Math.max(d, 0.5); this.sp.center.set(X, gy + 1.5, Z); this.sp.radius = 3.6; const seen = this.fr.intersectsSphere(this.sp); if (seen) this.kinds[this.kind[e]].lods[p > 420 ? 0 : p > 130 ? 1 : p > 46 ? 2 : 3].add(e); if (dead) return;
      const crew = T.crew!, L = qmat([Math.sin(this.pit[e] / 2), 0, 0, Math.cos(this.pit[e] / 2)]), J = this.bank.joints; for (let s = 0; s < CREW; s++) {
        const r = this.rider(i, s), role = crew[s][1], g = this.bone(e, SEATS[s].bone), m = qmat(g.q), h = SEATS[s].at, j = SEATS[s].bone * 3, q: V3 = [h[0] - J[j], h[1] - J[j + 1], h[2] - J[j + 2]], w = [0, 1, 2].map(c => m[c * 3] * q[0] + m[c * 3 + 1] * q[1] + m[c * 3 + 2] * q[2] + g.p[c]) as V3, z = [0, 1, 2].map(c => (L[c * 3] * w[0] + L[c * 3 + 1] * w[1] + L[c * 3 + 2] * w[2]) * this.size[e]) as V3, rx = X + z[0] * cs + z[2] * sn, rz = Z + z[2] * cs - z[0] * sn, ry = gy + z[1]; y.x[r] = rx; y.y[r] = ry; y.z[r] = rz; y.yaw[r] = yaw; y.st[r] = 0; y.shownAt[r] = 2;
        const M = mul3(L, m), pitch = Math.asin(Math.max(-1, Math.min(1, -M[5]))), roll = Math.asin(Math.max(-1, Math.min(1, M[3]))), look = y.looks[y.look[r]], tt = time * (0.9 + this.rnd(r, 7) * 0.2) + this.rnd(r, 6) * 9, loop = (c: number) => { const k2 = tt / H.dur[c]; return (k2 - Math.floor(k2)) * (H.n[c] - 1); }; let hi: number, uf: number, mask: number = V.sheath, aim = 0;
        if (role === 'drive') { hi = H.id.cs_idle; uf = loop(hi); } else if (role === 'bow') { mask |= V.first; if (act === A.draw && t < 2.5) { hi = H.id.cb_shoot; uf = Math.min(0.9999, Math.max(0, t / H.dur[hi])) * (H.n[hi] - 1); aim = y.aim[i]; mask |= (t < 1.86 && t > 0.4 ? V.throw : 0) | (t > 0.7 && t < 1.88 ? V.drawn : V.slack); } else { hi = H.id.cb_idle; uf = loop(hi); mask |= V.slack; } }
        else { const go = st === S.fight || (act >= A.hit1 && act <= A.block); hi = go ? H.id.ss_thrust : H.id.ss_idle; uf = loop(hi); mask |= V.first | V.shield; }
        const c = r * STRIDE, lo = H.id.astride ?? H.id.ride; R[c] = rx; R[c + 1] = ry; R[c + 2] = rz; R[c + 3] = yaw; R[c + 4] = H.at[lo]; R[c + 5] = loop(lo); R[c + 6] = H.at[lo]; R[c + 7] = R[c + 5]; R[c + 8] = H.at[hi]; R[c + 9] = uf; R[c + 10] = H.at[hi]; R[c + 11] = uf; R[c + 12] = 1; R[c + 13] = 1; R[c + 14] = 0; R[c + 15] = aim; R[c + 16] = pitch; R[c + 17] = roll; R[c + 18] = y.size[r]; R[c + 19] = 0; R[c + 20] = -1; R[c + 24] = y.tint[r]; R[c + 25] = mask; R[c + 26] = r % 977; R[c + 27] = 0; y.hpv[r] = 1; if (seen) look.lods[p > 480 ? 0 : p > 170 ? 1 : p > 60 ? 2 : 3].add(r); }
    });
    for (const k of this.kinds) for (const b of k.lods) b.end();
  }
}
void qmul;
