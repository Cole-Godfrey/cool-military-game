import { Quaternion, Vector3 } from 'three';
import { HBONES } from '../../src/shared/rig.ts';
import { save } from '../squeeze.ts';
import { cycle, resetWorst, solveLeg, worst, type Frame, type Gait, type Leg, type Species } from './gaits.ts';
import { HB, HHX, HJ, HX } from './horse.ts';
import { mix, smooth } from './sdf.ts';

export const HORSE: Species = {
  J: HJ, pivot: new Vector3(0, 1.3, 0), body: [HB.body, HB.chest, HB.saddle], chain: [{ bone: HB.neck1, k: 0.5 }, { bone: HB.neck2, k: 0.35 }, { bone: HB.head, k: 0.4 }], tail: [HB.tail1, HB.tail2],
  legs: (['h', 'f'] as const).flatMap(e => ([['L', 1], ['R', -1]] as const).map(([s, x]): Leg => { const f = (b: string) => HB[(e + b + s) as keyof typeof HB]; const fr = e === 'f'; return { U: f('U'), L: f('L'), C: f('C'), H: f('H'), hoof: new Vector3(x * (fr ? HX : HHX), 0.0, fr ? 0.352 : -0.43), bend: fr ? 1 : -1, front: fr, left: x > 0, neutral: fr ? 0.05 : 0.02, swing: fr ? 0.74 : 0.8 }; })),
};
const base = { bobf: 2, bobp: 0, pitch: 0.012, pitchp: 0, neck: 0.03, neckp: 0, neck0: 0, tail: -0.05, crouch: 0.012 };
export const GAITS: Record<string, Gait> = { // phases: hind left, hind right, front left, front right
  h_walk: { ...base, dur: 1.04, stride: 1.62, phase: [0, 0.5, 0.25, 0.75], duty: 0.6, lift: 0.1, bob: 0.012, neck: 0.05, crouch: 0.028 },
  h_trot: { ...base, dur: 0.7, stride: 2.6, phase: [0, 0.5, 0.5, 0], duty: 0.37, lift: 0.17, bob: 0.032, bobp: 0.32, neck: 0.02, neck0: -0.06, crouch: 0.03, tail: -0.2 },
  h_canter: { ...base, dur: 0.62, stride: 3.5, phase: [0.28, 0, 0.6, 0.3], duty: 0.29, lift: 0.2, bob: 0.045, bobf: 1, bobp: 0.1, pitch: 0.06, pitchp: 0.2, neck: 0.1, neckp: 0.72, neck0: 0.02, crouch: 0.045, tail: -0.35 },
  h_gallop: { ...base, dur: 0.46, stride: 4.7, phase: [0.12, 0, 0.55, 0.42], duty: 0.2, lift: 0.26, lift2: 0.24, bob: 0.045, bobf: 1, bobp: 0.12, pitch: 0.075, pitchp: 0.16, neck: 0.13, neckp: 0.7, neck0: 0.32, crouch: 0.075, tail: -0.62 },
};
// stands, shifts its weight and looks about
function idle(n: number, dur: number): Frame[] {
  const out: Frame[] = [], ZERO: Gait = { ...base, dur, stride: 0, phase: [0, 0, 0, 0], duty: 1, lift: 0, bob: 0, neck: 0, crouch: 0.012 }; const b = cycle(HORSE, ZERO, 2)[0];
  for (let i = 0; i < n; i++) { const t = i / (n - 1), T = t * Math.PI * 2; const o = cycle(HORSE, { ...ZERO, neck0: 0.1 + 0.16 * Math.sin(T) * smooth(0, 1, Math.sin(T) + 0.4) + 0.03 * Math.sin(T * 3), tail: -0.03, crouch: 0.014 + 0.004 * Math.sin(T * 2) }, 2)[0]; const yaw = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), 0.16 * Math.sin(T * 1 + 1)); let pj = HB.neck1; const hold = o.p.map(v => v.clone()); [HB.neck1, HB.neck2, HB.head].forEach((c, k) => { const f = yaw.clone().slerp(new Quaternion(), 1 - (k + 1) / 3); if (k) o.p[c] = o.p[pj].clone().add(hold[c].clone().sub(hold[pj]).applyQuaternion(yaw.clone().slerp(new Quaternion(), 1 - k / 3))); o.q[c] = f.multiply(o.q[c]); pj = c; }); const sw = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), 0.28 * Math.sin(T * 3) * smooth(0.2, 0.9, Math.sin(T * 1.0 + 2))); o.q[HB.tail1] = sw.clone().slerp(new Quaternion(), 0.5).multiply(b.q[HB.tail1]); o.p[HB.tail2] = o.p[HB.tail1].clone().add(HJ[HB.tail2].clone().sub(HJ[HB.tail1]).applyQuaternion(o.q[HB.tail1])); o.q[HB.tail2] = sw.multiply(o.q[HB.tail1]); out.push(o); }
  return out;
}
// up on the hind legs and back down
function rear(n: number, dur: number, top: number): Frame[] {
  void dur; const s: Species = { ...HORSE, pivot: new Vector3(0, 1.0, -0.62) }, out: Frame[] = [];
  for (let i = 0; i < n; i++) { const t = i / (n - 1), k = smooth(0, 0.38, t) * smooth(1, 0.62, t), a = -top * k, bq = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), a), o: Frame = { q: HJ.map(() => new Quaternion()), p: HJ.map(v => v.clone()) }; const place = (v: Vector3) => v.clone().sub(s.pivot).applyQuaternion(bq).add(s.pivot).add(new Vector3(0, -0.1 * k, 0.05 * k));
    for (const b of [...s.body, HB.tail1, HB.tail2]) { o.q[b] = bq.clone(); o.p[b] = place(HJ[b]); } let pq = bq, pj = -1; for (const c of s.chain) { const q = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), (0.35 * k + 0.1 * Math.sin(t * 20) * k) * c.k * 2).multiply(pq); o.p[c.bone] = pj < 0 ? place(HJ[c.bone]) : o.p[pj].clone().add(HJ[c.bone].clone().sub(HJ[pj]).applyQuaternion(pq)); o.q[c.bone] = q; pq = q; pj = c.bone; }
    s.legs.forEach(l => { const U = place(HJ[l.U]); if (l.front) { const paw = Math.sin(t * 26 + (l.left ? 0 : 2.2)) * 0.13, h = l.hoof.clone().sub(HJ[l.U]).applyQuaternion(bq).add(U); h.y = mix(0, h.y + 0.34 + paw, k); h.z = mix(l.hoof.z, h.z + 0.12, k); solveLeg(s, l, o, U, bq, h, 1.5 * k, 0, -0.3 * k); } else solveLeg(s, l, o, U, bq, new Vector3(l.hoof.x, 0, l.hoof.z + 0.1 * k), 0, 0, 0.1 * k); }); out.push(o); }
  return out;
}
// over a fence. the ground sinks away below it by as much as it rises (see climb.ts)
function jump(n: number): Frame[] {
  const out: Frame[] = [], s = HORSE, keys = [[0, -0.05], [0.2, -0.44], [0.5, -0.05], [0.8, 0.32], [1, 0.03]];
  for (let i = 0; i < n; i++) { const t = i / (n - 1), rise = 4 * t * (1 - t) * 1.15; let k = 0; while (k < 3 && t > keys[k + 1][0]) k++; const e = (t - keys[k][0]) / (keys[k + 1][0] - keys[k][0]), a = mix(keys[k][1], keys[k + 1][1], e * e * (3 - 2 * e)), bq = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), a), o: Frame = { q: HJ.map(() => new Quaternion()), p: HJ.map(v => v.clone()) }; const place = (v: Vector3) => v.clone().sub(s.pivot).applyQuaternion(bq).add(s.pivot).add(new Vector3(0, -0.05, 0));
    for (const b of [...s.body, HB.tail1, HB.tail2]) { o.q[b] = bq.clone(); o.p[b] = place(HJ[b]); } const tail = bq.clone().multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -0.5)); o.q[HB.tail1] = tail; o.p[HB.tail2] = o.p[HB.tail1].clone().add(HJ[HB.tail2].clone().sub(HJ[HB.tail1]).applyQuaternion(tail)); o.q[HB.tail2] = tail.clone();
    let pq = bq, pj = -1; const nod = 0.3 * smooth(0.1, 0.4, t) * smooth(0.8, 0.5, t) - 0.22 * smooth(0.6, 0.85, t) * smooth(1, 0.9, t); for (const c of s.chain) { const q = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), nod * c.k * 1.6).multiply(pq); o.p[c.bone] = pj < 0 ? place(HJ[c.bone]) : o.p[pj].clone().add(HJ[c.bone].clone().sub(HJ[pj]).applyQuaternion(pq)); o.q[c.bone] = q; pq = q; pj = c.bone; }
    s.legs.forEach(l => { const U = place(HJ[l.U]), h = l.hoof.clone().sub(HJ[l.U]).applyQuaternion(bq).add(U), late = l.left ? 0 : 0.035;
      if (l.front) { const f = smooth(0, 0.2, t - late) * smooth(0.84, 0.62, t - late), d = smooth(0.74, 0.92, t - late); h.y = mix(h.y + 0.58 * f, -rise, Math.max(d, 1 - smooth(0, 0.1, t))); h.z += 0.2 * f + 0.34 * d * smooth(1, 0.9, t); solveLeg(s, l, o, U, bq, h, 1.7 * f, 0, -0.42 * f); }
      else { const g = 1 - smooth(0.2, 0.34, t - late), f = smooth(0.26, 0.5, t - late) * smooth(0.98, 0.84, t), d = smooth(0.88, 1, t); h.y = mix(h.y + 0.46 * f, -rise, Math.max(g, d)); h.z += mix(0.18, -0.52, smooth(0, 0.26, t)) * (1 - smooth(0.3, 0.6, t)) - 0.12 * f + 0.2 * d; solveLeg(s, l, o, U, bq, h, 0.9 * f + 0.5 * g * smooth(0.08, 0.24, t), 0, 0.3 * f); } });
    out.push(o); }
  return out;
}
// legs fold, the front goes down, then it rolls onto its side. ends lying still
function fall(n: number): Frame[] {
  const out: Frame[] = []; for (let i = 0; i < n; i++) {
    const t = i / (n - 1), k1 = smooth(0, 0.42, t), k2 = smooth(0.3, 0.92, t), pitch = 0.42 * k1 * (1 - k2), roll = 1.5 * k2, drop = mix(0.48 * k1, 1.02, k2); const bq = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), roll).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), pitch)), c = new Vector3(0, 1.3, 0), o: Frame = { q: HJ.map(() => new Quaternion()), p: HJ.map(v => v.clone()) }; const place = (v: Vector3) => v.clone().sub(c).applyQuaternion(bq).add(new Vector3(-0.35 * k2, 1.3 - drop, 0.35 * k1));
    for (const b of [HB.body, HB.chest, HB.saddle]) { o.q[b] = bq.clone(); o.p[b] = place(HJ[b]); } const hang = (list: number[], a: number[]) => { let pq = bq, pj = -1; list.forEach((b, j) => { const q = pq.clone().multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), a[j])); o.p[b] = pj < 0 ? place(HJ[b]) : o.p[pj].clone().add(HJ[b].clone().sub(HJ[pj]).applyQuaternion(pq)); o.q[b] = q; pq = q; pj = b; }); };
    hang([HB.neck1, HB.neck2, HB.head], [0.35 * k2 + 0.25 * k1, 0.2 * k2, -0.1 * k2]); hang([HB.tail1, HB.tail2], [0.3 * k2, 0.2 * k2]); for (const l of HORSE.legs) { const u = l.left ? 1 : 0.65; hang([l.U, l.L, l.C, l.H], l.front ? [-0.7 * k1 * u + 0.2 * k2, -0.6 * k1 * u, 1.7 * k1 * (1 - k2 * 0.55), 0.7 * k1] : [-0.5 * k1 * u + 0.2 * k2, 0.7 * k1 * (1 - k2 * 0.5), -0.7 * k1 * (1 - k2 * 0.5), 0.5 * k1]); }
    out.push(o);
  } return out;
}

const clips: Record<string, { at: number; n: number; dur: number; loop: number; up: number; stride: number }> = {}, Q: number[] = [], P: number[] = []; let at = 0; const NB = HBONES.length;
const add = (name: string, fr: Frame[], dur: number, loop: boolean, stride = 0) => { clips[name] = { at, n: fr.length, dur, loop: +loop, up: 0, stride }; for (const f of fr) { for (let b = 0; b < NB; b++) { const q = f.q[b].normalize(), s = q.w < 0 ? -1 : 1; Q.push(...[q.x, q.y, q.z, q.w].map(v => Math.round(v * s * 32767))); P.push(...f.p[b].toArray().map(v => Math.round(v * 8000))); } at += NB; } };
for (const [n, g] of Object.entries(GAITS)) { for (let i = 0; i < 20; i++, g.crouch += 0.005) { resetWorst(); cycle(HORSE, g, 25); if (worst < 1.004) break; } resetWorst(); add(n, cycle(HORSE, g, 25), g.dur, true, g.stride); console.log(n, (g.stride / g.dur).toFixed(1), 'm/s, reach', worst.toFixed(3), 'crouch', g.crouch.toFixed(3)); }
add('h_idle', idle(41, 7), 7, true); add('h_rear', rear(25, 1.7, 0.85), 1.7, false); add('h_fall', fall(21), 1.05, false); add('h_jump', jump(25), 0.8, false);
const joints = new Float32Array(NB * 3); HJ.forEach((j, i) => joints.set(j.toArray(), i * 3)); const size = save('public/assets/horse.bin', { clips }, { joints, q: new Int16Array(Q), p: new Int16Array(P) }, { q: NB * 4, p: NB * 3 }); console.log(Object.keys(clips).length, 'clips', (size / 1024) | 0, 'KB');
