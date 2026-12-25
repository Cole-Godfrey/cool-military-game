// four-legged motion. hooves are placed first and the legs are solved from them, so nothing skates.
import { Quaternion, Vector3 } from 'three';
import { clamp, mix, smooth } from './sdf.ts';

export interface Leg { U: number; L: number; C: number; H: number; hoof: Vector3; bend: 1 | -1; front: boolean; left: boolean; neutral: number; swing: number } // bend: which way the middle joint folds
export interface Species { J: Vector3[]; legs: Leg[]; body: number[]; chain: { bone: number; k: number }[]; tail: number[]; extra?: (t: number, g: Gait, o: Frame) => void; pivot: Vector3 }
export interface Gait { dur: number; stride: number; phase: [number, number, number, number]; duty: number; lift: number; lift2?: number; bob: number; bobf: number; bobp: number; pitch: number; pitchp: number; crouch: number; neck: number; neckp: number; neck0: number; tail: number; roll?: number; loop?: boolean }
export interface Frame { q: Quaternion[]; p: Vector3[] }
const X = new Vector3(1, 0, 0), rx = (a: number) => new Quaternion().setFromAxisAngle(X, a), TAU = Math.PI * 2;
// angle about x that turns rest direction a into b (y,z plane)
const turn = (a: Vector3, b: Vector3) => Math.atan2(a.y * b.z - a.z * b.y, a.y * b.y + a.z * b.z);
export let worst = 0; export const resetWorst = () => (worst = 0);

export function solveLeg(s: Species, l: Leg, o: Frame, U: Vector3, bodyQ: Quaternion, hoof: Vector3, hoofA: number, past: number, sw: number, lock = false) {
  const { J } = s, eL = J[l.L].clone().sub(J[l.U]), a = J[l.C].clone().sub(J[l.L]), b = J[l.H].clone().sub(J[l.C]), pv = l.hoof.clone().sub(J[l.H]); const la = Math.hypot(a.y, a.z), lb = Math.hypot(b.y, b.z);
  const qH = rx(hoofA + past), fet = hoof.clone().sub(pv.clone().applyQuaternion(qH)); let su = sw, el = new Vector3(), d = new Vector3(), D = 0; // give the shoulder a little more swing if the foot is out of reach
  for (let i = 0; i < 5; i++) { el = U.clone().add(eL.clone().applyQuaternion(rx(su)).applyQuaternion(bodyQ)); d = fet.clone().sub(el); D = Math.hypot(d.y, d.z); if (D <= (la + lb) * 0.998) break; su -= Math.sign(d.z) * 0.06; }
  // a loaded foreleg stays straight at the knee: the shoulder gives instead
  if (lock) { const R = (la + lb) * 0.985; if (D < R && Math.abs(d.z) < R) { const up = Math.min(0.15, Math.sqrt(R * R - d.z * d.z) - Math.abs(d.y)); U.y += up; el.y += up; d.y -= up; D = Math.hypot(d.y, d.z); } }
  worst = Math.max(worst, D / (la + lb)); const r = Math.min(D, (la + lb) * 0.998), ca = clamp((la * la + r * r - lb * lb) / (2 * la * r), -1, 1), ang = Math.acos(ca) * l.bend; const dir = new Vector3(0, d.y / D, d.z / D), k = dir.clone().applyQuaternion(rx(-ang)).multiplyScalar(la).add(el); k.x = mix(el.x, fet.x, la / (la + lb)); el.x = mix(U.x, hoof.x, 0.7);
  const f2 = new Vector3(fet.x, el.y + dir.y * r, el.z + dir.z * r); o.p[l.U] = U.clone(); o.q[l.U] = rx(turn(eL, el.clone().sub(U))); o.p[l.L] = el; o.q[l.L] = rx(turn(a, k.clone().sub(el))); o.p[l.C] = k; o.q[l.C] = rx(turn(b, f2.clone().sub(k))); o.p[l.H] = f2; o.q[l.H] = qH;
}
// hoof path over one cycle: planted, then swung forward
function path(g: Gait, l: Leg, p: number) {
  const S = g.duty * g.stride, lift = l.front ? g.lift : g.lift2 ?? g.lift * 0.8; if (p < g.duty) { const t = p / g.duty; return { z: S * (0.5 - t), y: 0, a: smooth(0.72, 1, t) * 0.62, past: Math.sin(t * Math.PI) * 0.34 * Math.min(1, g.lift * 7), t, stance: true }; }
  const t = (p - g.duty) / (1 - g.duty), e = t * t * (3 - 2 * t), v = Math.sin(Math.PI * Math.pow(t, 0.8)); const curl = Math.sin(Math.PI * clamp(t * 1.25)) ; return { z: mix(-S / 2, S / 2, mix(t, e, 0.75)) + Math.sin(t * Math.PI * 2) * -0.0, y: lift * v, a: mix(0.62, -0.12, smooth(0, 0.9, t)) + curl * Math.min(1.5, lift * 6.2), past: 0, t, stance: false };
}

export function cycle(s: Species, g: Gait, n = 25, lead = 0): Frame[] {
  const out: Frame[] = [], ph = [g.phase[0], g.phase[1], g.phase[2], g.phase[3]];
  for (let f = 0; f < n; f++) {
    const t = f / (n - 1), o: Frame = { q: s.J.map(() => new Quaternion()), p: s.J.map(v => v.clone()) }; const bob = Math.cos((t * g.bobf + g.bobp) * TAU) * g.bob - g.crouch, pitch = Math.sin((t + g.pitchp) * TAU) * g.pitch, roll = Math.sin(t * TAU) * (g.roll ?? 0.012); const bq = rx(pitch).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), roll)); const place = (v: Vector3, q = bq) => v.clone().sub(s.pivot).applyQuaternion(q).add(s.pivot).add(new Vector3(0, bob, 0));
    for (const b of s.body) { o.q[b] = bq.clone(); o.p[b] = place(s.J[b]); }
    // neck and head: each link adds a share of the nod
    const nod = g.neck0 + Math.sin((t * (g.bobf > 1.5 && g.pitch < 0.02 ? 2 : 1) + g.neckp) * TAU) * g.neck; let pq = bq, pj = -1; for (const c of s.chain) { const q = rx(nod * c.k).multiply(pj < 0 ? bq : pq); o.p[c.bone] = pj < 0 ? place(s.J[c.bone]) : o.p[pj].clone().add(s.J[c.bone].clone().sub(s.J[pj]).applyQuaternion(pq)); o.q[c.bone] = q; pq = q; pj = c.bone; }
    pq = bq; pj = -1; s.tail.forEach((b, i) => { const q = bq.clone().multiply(rx(g.tail * (1 + i * 0.4) + Math.sin(t * TAU * g.bobf - i * 0.9) * 0.05 * (1 + g.pitch * 14))).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), Math.sin(t * TAU - i) * 0.07)); o.p[b] = pj < 0 ? place(s.J[b]) : o.p[pj].clone().add(s.J[b].clone().sub(s.J[pj]).applyQuaternion(pq)); o.q[b] = q; pq = q; pj = b; });
    // the shoulder blade slides over the ribs as the leg swings
    s.legs.forEach((l, i) => { const p = (((t - ph[i] + lead) % 1) + 1) % 1, w = path(g, l, p), U = place(s.J[l.U]); U.z += (w.z + l.neutral) * (l.front ? 0.16 : 0.06); if (l.front && !w.stance) U.y += 0.02 * Math.sin(w.t * Math.PI); const hoof = new Vector3(l.hoof.x * 0.94, l.hoof.y + w.y, l.hoof.z + l.neutral + w.z); const sw = -(w.z + l.neutral) * l.swing - (w.stance ? 0 : Math.sin(w.t * Math.PI) * (l.front ? 0.1 : 0.16) * Math.min(1, g.lift * 5)); solveLeg(s, l, o, U, bq, hoof, w.a, w.past * (w.stance ? -1.4 : 1), sw, l.front && w.stance); });
    s.extra?.(t, g, o); out.push(o);
  }
  return out;
}
