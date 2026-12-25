// every human motion in the game. weapons are keyed in space and the solver puts the hands on them.
import { Quaternion, Vector3 } from 'three';
import { B, BONES } from '../../src/shared/rig.ts';
import { bvhClip, glbClip, loopOf, retarget, UAL2_FILE, type Clip } from './mocap.ts';
import { euler, frame, Rigger, vec, type P3, type Pose } from './posing.ts';
import { clamp } from './sdf.ts';
import type { Human } from './human.ts';

export const LOWER = [B.pelvis, B.thighL, B.shinL, B.footL, B.thighR, B.shinR, B.footR];
export const UPPERB = BONES.map((_, i) => i).filter(i => !LOWER.includes(i));

interface W { p: P3; d: P3; e?: P3 }        // grip position, direction of the tip, direction of the edge (or underside for guns)
interface S { p: P3; n: P3; u?: P3 }        // shield grip position, facing, up
interface Key { t: number; c?: P3; h?: P3; w?: W; r?: P3; g?: number; s?: S; l?: P3; er?: P3; el?: P3; x?: number }
interface Spec {
  dur: number; loop?: boolean; keys: Key[];
  rev?: boolean;                            // thumb towards the butt, as in an overarm spear grip
  left?: 'weapon' | 'shield' | 'free' | 'swing'; right?: 'weapon' | 'free' | 'swing';
  hold?: 'x' | 'y';                         // shield handle runs across or upright
  legs?: string;                            // lower clip the pose is built on
  base?: string;                            // locomotion clip whose torso motion is kept
  sway?: number;
}
export interface Baked { name: string; upper: boolean; fps: number; loop: boolean; dur: number; stride: number; q: Quaternion[][]; p: Vector3[][] }

// ---------- key interpolation without overshoot
function curve(ts: number[], vs: number[], t: number, loop: boolean): number {
  const n = ts.length; if (n === 1) return vs[0]; const T = [...ts], V = [...vs];
  if (loop) { T.push(ts[0] + 1); V.push(vs[0]); T.push(ts[1 % n] + 1 + (n === 1 ? 1 : 0)); V.push(vs[1 % n]); T.unshift(ts[n - 1] - 1); V.unshift(vs[n - 1]); if (t < ts[0]) t += 0; } else { if (t <= T[0]) return V[0]; if (t >= T[n - 1]) return V[n - 1]; }
  let i = 0; while (i < T.length - 2 && t > T[i + 1]) i++; const m = T.length, h = (k: number) => T[k + 1] - T[k] || 1e-6, d = (k: number) => (V[k + 1] - V[k]) / h(k); const sl = (k: number) => { if (k <= 0 || k >= m - 1) return 0; const a = d(k - 1), b = d(k); if (a * b <= 0) return 0; const w1 = 2 * h(k) + h(k - 1), w2 = h(k) + 2 * h(k - 1); return (w1 + w2) / (w1 / a + w2 / b); };
  const H = h(i), s = clamp((t - T[i]) / H), a = V[i], b = V[i + 1], ma = sl(i) * H, mb = sl(i + 1) * H, s2 = s * s, s3 = s2 * s; return a * (2 * s3 - 3 * s2 + 1) + ma * (s3 - 2 * s2 + s) + b * (3 * s2 - 2 * s3) + mb * (s3 - s2);
}
function channel(keys: Key[], pick: (k: Key) => P3 | undefined, t: number, loop: boolean): P3 | null { const l = keys.filter(k => pick(k)); if (!l.length) return null; const ts = l.map(k => k.t); return [0, 1, 2].map(a => curve(ts, l.map(k => pick(k)![a]), t, loop)) as P3; }

export async function library(h: Human): Promise<Baked[]> {
  const rig = new Rigger(h), J = h.joints, out: Baked[] = []; const lower = new Map<string, Baked>(), torso = new Map<string, Clip>(); const PY = J[B.pelvis].y;
  const cap = async (id: string, a: number, b: number) => loopOf(retarget(await bvhClip(id, 60), J), J, a, b), g2 = (n: string) => retarget(glbClip(UAL2_FILE, n), J);

  // ---------- legs
  const addLower = (name: string, dur: number, loop: boolean, poses: Pose[], stride = 0) => { const b: Baked = { name, upper: false, fps: 30, loop, dur, stride, q: poses.map(p => p.q), p: poses.map(p => p.p) }; lower.set(name, b); out.push(b); };
  const cyc = (name: string, c: Clip & { speed: number }) => {
    const n = c.n, mx = c.p.reduce((a, v) => a + v.x, 0) / n, mz = c.p.reduce((a, v) => a + v.z, 0) / n, poses = c.q.map((q, f) => { const p = c.p[f].clone(); p.x -= mx; p.z -= mz; return rig.from(q, p); });
    const low = Math.min(...poses.map(p => Math.min(p.p[B.footL].y, p.p[B.footR].y))); for (const p of poses) for (const v of p.p) v.y += J[B.footL].y - low;
    torso.set(name, c); addLower(name, (n - 1) / c.fps, true, poses, (c.speed * (n - 1)) / c.fps);
  };
  cyc('walk', await cap('35_01', 0.9, 1.4)); cyc('jog', await cap('16_35', 0.6, 1)); cyc('run', await cap('16_45', 0.55, 0.9)); cyc('stroll', await cap('104_02', 0.9, 1.5)); cyc('creep', await cap('136_09', 0.9, 1.6));
  interface Stand { pel: P3; rot: P3; L: P3; R: P3; ly: number; ry: number; lp?: number; rp?: number; kl?: P3; kr?: P3 }
  const stand = (s: Stand) => { const o = rig.blank(); o.q[B.pelvis] = euler(...s.rot); o.p[B.pelvis] = vec(s.pel); rig.torso(o, s.rot, [0, 0, 0]); const fy = J[B.footL].y; rig.leg(o, 'L', new Vector3(s.L[0], fy + s.L[1], s.L[2]), s.ly, s.lp ?? 0, s.kl && vec(s.kl)); rig.leg(o, 'R', new Vector3(s.R[0], fy + s.R[1], s.R[2]), s.ry, s.rp ?? 0, s.kr && vec(s.kr)); return o; };
  const legs = (name: string, dur: number, loop: boolean, keys: [number, Stand][]) => { const n = Math.max(2, Math.round(dur * 30) + 1), ts = keys.map(k => k[0]); const at = (t: number): Stand => { const f = (g: (s: Stand) => P3): P3 => [0, 1, 2].map(a => curve(ts, keys.map(k => g(k[1])[a]), t, loop)) as P3, u = (g: (s: Stand) => number) => curve(ts, keys.map(k => g(k[1])), t, loop); return { pel: f(s => s.pel), rot: f(s => s.rot), L: f(s => s.L), R: f(s => s.R), ly: u(s => s.ly), ry: u(s => s.ry), lp: u(s => s.lp ?? 0), rp: u(s => s.rp ?? 0), kl: keys[0][1].kl && f(s => s.kl!), kr: keys[0][1].kr && f(s => s.kr!) }; }; addLower(name, dur, loop, Array.from({ length: n }, (_, i) => stand(at(i / (n - 1))))); };
  const rest: Stand = { pel: [0.01, PY - 0.012, -0.01], rot: [-4, 1, 0], L: [0.125, 0, 0.05], R: [-0.13, 0, -0.04], ly: 9, ry: -16 };
  legs('stand', 4, true, [[0, rest], [0.5, { ...rest, pel: [-0.018, PY - 0.015, -0.008], rot: [-2, 1, -1] }]]);
  const attn: Stand = { pel: [0, PY - 0.004, 0], rot: [0, 0, 0], L: [0.075, 0, 0], R: [-0.075, 0, 0], ly: 16, ry: -16 }; legs('attention', 4, true, [[0, attn], [0.5, { ...attn, pel: [0.004, PY - 0.004, 0] }]]);
  const grd: Stand = { pel: [-0.01, PY - 0.075, 0.0], rot: [-24, 4, 0], L: [0.15, 0, 0.27], R: [-0.17, 0, -0.24], ly: 4, ry: -48 };
  legs('guard', 2.4, true, [[0, grd], [0.25, { ...grd, pel: [0.012, PY - 0.083, 0.03] }], [0.5, { ...grd, pel: [0.0, PY - 0.07, 0.01] }], [0.75, { ...grd, pel: [-0.02, PY - 0.085, -0.025] }]]);
  legs('lunge', 1, false, [[0, grd], [0.22, { ...grd, pel: [-0.02, PY - 0.07, -0.07], rot: [-34, 0, 0] }], [0.36, { ...grd, pel: [0, PY - 0.085, 0.1], rot: [-14, 6, 0], L: [0.14, 0.07, 0.42], lp: -12 }], [0.46, { ...grd, pel: [0.01, PY - 0.13, 0.24], rot: [4, 9, 0], L: [0.14, 0, 0.55], rp: 24, R: [-0.16, 0.035, -0.2] }], [0.58, { ...grd, pel: [0.01, PY - 0.13, 0.24], rot: [6, 9, 0], L: [0.14, 0, 0.55], rp: 24, R: [-0.16, 0.035, -0.2] }], [0.8, { ...grd, pel: [0, PY - 0.09, 0.06], L: [0.15, 0.05, 0.36], lp: -8 }], [1, grd]]);
  const side: Stand = { pel: [0, PY - 0.03, -0.02], rot: [-52, 0, 0], L: [0.1, 0, 0.2], R: [-0.1, 0, -0.24], ly: -8, ry: -70 }; legs('sideon', 3, true, [[0, side], [0.5, { ...side, pel: [0.0, PY - 0.032, 0.005] }]]);
  legs('brace', 2, true, [[0, { pel: [0, PY - 0.15, 0.05], rot: [-30, 14, 0], L: [0.15, 0, 0.45], R: [-0.17, 0.02, -0.36], ly: 2, ry: -45, rp: 14 }], [0.5, { pel: [0, PY - 0.155, 0.075], rot: [-30, 15, 0], L: [0.15, 0, 0.45], R: [-0.17, 0.02, -0.36], ly: 2, ry: -45, rp: 14 }]]);
  const kn: Stand = { pel: [-0.03, 0.5, -0.02], rot: [-22, 4, 0], L: [0.13, 0, 0.3], R: [-0.17, 0.04, -0.42], ly: 0, ry: -18, rp: 62, kl: [0.15, 1, 1], kr: [-0.25, -0.75, 1] }; legs('kneel', 3, true, [[0, kn], [0.5, { ...kn, pel: [-0.03, 0.495, -0.01] }]]);
  const lie: Stand = { pel: [0.02, 0.17, -0.18], rot: [-10, 84, 0], L: [0.26, 0.045, -1.03], R: [-0.24, 0.045, -1.05], ly: 38, ry: -34, lp: 74, rp: 74, kl: [0.35, -1, 0.1], kr: [-0.35, -1, 0.1] }; legs('prone', 3, true, [[0, lie], [0.5, { ...lie, pel: [0.02, 0.173, -0.178] }]]);
  { // seated on a horse: the pelvis is the origin and the feet hang by its flanks
    const f = (k: number): Pose => { const o = rig.blank(); o.q[0] = euler(0, -4 + k * 3, 0); o.p[0] = new Vector3(0, 0.055, 0); rig.torso(o, [0, 0, 0], [0, 0, 0]); rig.leg(o, 'L', new Vector3(0.305, -0.62, 0.04 - k * 0.03), 14, -14, new Vector3(0.75, 0.05, 1)); rig.leg(o, 'R', new Vector3(-0.305, -0.62, 0.04 - k * 0.03), -14, -14, new Vector3(-0.75, 0.05, 1)); return o; }; addLower('ride', 1, true, Array.from({ length: 31 }, (_, i) => f(0.5 - 0.5 * Math.cos((i / 30) * Math.PI * 2))));
    const e = (k: number): Pose => { const o = rig.blank(); o.q[0] = euler(0, -3 + k * 3, 0); o.p[0] = new Vector3(0, 0.06, 0); rig.torso(o, [0, 0, 0], [0, 0, 0]); for (const [s, x] of [['L', 1], ['R', -1]] as const) rig.leg(o, s, new Vector3(x * 0.56, -0.4, 0.16 - k * 0.02), x * 16, 6, new Vector3(x * 0.6, 0.5, 1)); return o; }; addLower('astride', 2.4, true, Array.from({ length: 31 }, (_, i) => e(0.5 - 0.5 * Math.cos((i / 30) * Math.PI * 2)))); // on an elephant
  }
  const full = (name: string, c: Clip, loop: boolean, from = 0, to = c.n - 1) => { const po: Pose[] = []; for (let f = from; f <= to; f++) { const p = c.p[f].clone(); p.x -= c.p[from].x; p.z -= c.p[from].z; const o = rig.from(c.q[f], p); for (const [b, hd] of [[B.weapon, 'R'], [B.off, 'L']] as const) { const g = h.grip[hd]; o.q[b] = o.q[hd === 'R' ? B.handR : B.handL].clone().multiply(frame(g.axis, g.along)); } o.q[B.extra] = o.q[B.chest].clone(); po.push(o); } addLower(name, (to - from) / c.fps, loop, po); upperFrom('u_' + name, po, (to - from) / c.fps, loop); };
  const upperFrom = (name: string, po: Pose[], dur: number, loop: boolean) => out.push({ name, upper: true, fps: 30, loop, dur, stride: 0, q: po.map(o => o.q), p: po.map(o => o.p.map(v => v.clone().sub(o.p[0]))) });
  full('getup', g2('LayToIdle'), false); full('knock', g2('Hit_Knockback'), false);

  // ---------- arms
  const NEUTRAL = J[B.chest].clone();
  const upper = (name: string, s: Spec) => {
    rig.last = {}; if (s.base) s.dur = lower.get(s.base)!.dur * (name === 'un_flee' ? 2 : 1); const reps = name === 'un_flee' ? 2 : 1, n = Math.max(2, Math.round(s.dur * 30) + 1), po: Pose[] = [], loop = !!s.loop, K = s.keys, calm = !!s.base || s.legs === 'stand' || s.legs === 'attention'; const bs = s.base ? torso.get(s.base)! : null, lb = lower.get(s.base ?? s.legs ?? 'guard')!; const mean = bs ? bs.q.reduce((a, q) => a.add(new Vector3(0, 0, 1).applyQuaternion(q[B.chest])), new Vector3()).divideScalar(bs.n) : null; void mean;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), lf = Math.min(lb.q.length - 1, Math.round((s.base ? (t * reps) % 1.0000001 : s.legs === 'lunge' || lb.name === 'lunge' ? t : 0) * (lb.q.length - 1))); const o = rig.blank(); o.q[0] = lb.q[lf][0].clone(); o.p[0] = lb.p[lf][0].clone(); const br = s.sway ?? (loop ? 1 : 0), ph = t * Math.PI * 2;
      const ch = channel(K, k => k.c, t, loop) ?? [0, 0, 0], hd = channel(K, k => k.h, t, loop) ?? [0, 4, 0]; let M = new Quaternion(), O = new Vector3();
      if (bs) {
        const f = Math.min(bs.n - 1, Math.round(((t * reps) % 1.0000001) * (bs.n - 1))), q = bs.q[f]; const cq = euler(ch[0], ch[1], ch[2]).multiply(q[B.chest]); rig.torso(o, [0, 0, 0], [0, 0, 0]); o.q[B.spine] = o.q[0].clone().slerp(cq, 0.55); o.q[B.chest] = cq; o.q[B.head] = new Quaternion().slerp(q[B.head], 0.35).premultiply(euler(hd[0], hd[1], hd[2])); o.q[B.neck] = cq.clone().slerp(o.q[B.head], 0.5); o.q[B.clavL] = cq.clone().multiply(q[B.chest].clone().invert().multiply(q[B.clavL])); o.q[B.clavR] = cq.clone().multiply(q[B.chest].clone().invert().multiply(q[B.clavR])); o.q[B.extra] = cq.clone();
        for (const b of [B.spine, B.chest, B.neck, B.head, B.clavL, B.clavR, B.extra, B.uarmL, B.uarmR]) rig.joint(o, b); M = new Quaternion().slerp(cq, 0.85); O = o.p[B.chest].clone();
        for (const sd of ['L', 'R'] as const) if ((sd === 'L' ? s.left : s.right) === 'swing') { const ids = sd === 'L' ? [B.uarmL, B.farmL, B.handL] : [B.uarmR, B.farmR, B.handR]; for (const b of ids) { o.q[b] = cq.clone().multiply(q[B.chest].clone().invert().multiply(q[b])); rig.joint(o, b); } const g = h.grip[sd], wb = sd === 'L' ? B.off : B.weapon; o.q[wb] = o.q[ids[2]].clone().multiply(frame(g.axis, g.along)); rig.joint(o, wb); }
      } else rig.torso(o, [ch[0], ch[1] + Math.sin(ph) * 0.8 * br, ch[2]], [hd[0] + Math.sin(ph + 1) * 1.5 * br, hd[1], hd[2]]);
      const dp = o.p[0].clone().sub(new Vector3(0, PY, 0)); const spot = (p: P3) => (bs ? vec(p).sub(NEUTRAL).applyQuaternion(M).add(O) : vec(p).add(dp)).add(new Vector3(0, Math.sin(ph) * 0.004 * br, 0)), dir = (d: P3) => vec(d).normalize().applyQuaternion(M);
      const wp = channel(K, k => k.w?.p, t, loop), er = vec(channel(K, k => k.er, t, loop) ?? (s.rev ? [-1, -0.1, -0.35] : calm ? [-0.28, -0.75, -0.65] : [-0.55, -0.75, -0.5])).applyQuaternion(M), el = vec(channel(K, k => k.el, t, loop) ?? (calm ? [0.28, -0.75, -0.65] : [0.6, -0.8, -0.35])).applyQuaternion(M); let wd: Vector3 | null = null, wq = new Quaternion(), wpos = new Vector3();
      if (wp) { wpos = spot(wp); wd = dir(channel(K, k => k.w?.d, t, loop)!); wq = frame(wd, dir(channel(K, k => k.w && (k.w.e ?? [0, 0.0, 1]), t, loop)!)); }
      const right = s.right ?? 'weapon', left = s.left ?? 'shield';
      if (right === 'weapon') { rig.arm(o, 'R', { p: wpos, axis: s.rev ? wd!.clone().negate() : wd!, pole: er }); } else if (right === 'free') rig.arm(o, 'R', { p: spot(channel(K, k => k.r, t, loop)!), axis: null, pole: er });
      if (wp) { o.q[B.weapon] = wq; o.p[B.weapon] = wpos; }
      if (left === 'weapon') { const gg = K.filter(k => k.g !== undefined), off = curve(gg.map(k => k.t), gg.map(k => k.g!), t, loop); rig.arm(o, 'L', { p: wpos.clone().addScaledVector(wd!, off), axis: wd!, pole: el }); o.q[B.off] = o.q[B.handL].clone(); rig.joint(o, B.off); }
      else if (left === 'shield') { const sp = spot(channel(K, k => k.s?.p, t, loop)!), sn = dir(channel(K, k => k.s?.n, t, loop)!), su = dir(channel(K, k => k.s && (k.s.u ?? [0, 1, 0]), t, loop)!); const q = frame(su, sn); o.q[B.off] = q; const ax = (s.hold ?? 'x') === 'y' ? new Vector3(0, 1, 0) : new Vector3(-1, 0, 0); rig.arm(o, 'L', { p: sp, axis: ax.applyQuaternion(q), pole: el }); o.p[B.off] = sp; }
      else if (left === 'free') { rig.arm(o, 'L', { p: spot(channel(K, k => k.l, t, loop)!), axis: null, pole: el }); o.q[B.off] = o.q[B.handL].clone().multiply(frame(h.grip.L.axis, h.grip.L.along)); rig.joint(o, B.off); }
      const xk = K.filter(k => k.x !== undefined), xv = (xk.length ? curve(xk.map(k => k.t), xk.map(k => k.x!), t, loop) : 0) + (s.base === 'run' ? 30 : s.base === 'jog' ? 24 : s.base ? 9 : 1.5) + Math.sin(ph * (s.base ? 2 : 1)) * (s.base ? 3.5 : 1); const cy = new Vector3(0, 0, 1).applyQuaternion(o.q[B.chest]), yaw = Math.atan2(cy.x, cy.z); o.q[B.extra] = euler((yaw * 180) / Math.PI, xv, 0); rig.joint(o, B.extra);
      po.push(o);
    }
    upperFrom(name, po, s.dur, loop);
  };
  specs(upper); return out;
}

// ---------- the motions themselves. x+ is the figure's left, y up, z forward, in metres for a man standing at the origin
const SH = { front: { p: [0.13, 1.16, 0.37] as P3, n: [0.05, 0.02, 1] as P3 }, side: { p: [0.36, 0.98, 0.15] as P3, n: [0.72, 0.05, 0.7] as P3 }, high: { p: [0.08, 1.33, 0.42] as P3, n: [0, 0.18, 1] as P3 }, run: { p: [0.2, 1.12, 0.32] as P3, n: [0.35, 0.05, 1] as P3 }, open: { p: [0.36, 1.1, 0.16] as P3, n: [0.7, 0, 0.7] as P3 } };
type Up = (name: string, s: Spec) => void;
function moves(up: Up, c: string, held: Partial<Spec>, w: { walk: W; jog: W; run: W; s?: [S, S, S]; g?: number; pitch?: number }) {
  const k = (i: number, x: W): Key[] => [{ t: 0, c: [0, (w.pitch ?? 0) + [0, 2, 4][i], 0], h: [0, 3, 0], w: x, g: w.g, s: w.s?.[i] }];
  up(c + '_walk', { dur: 1.3333, loop: true, base: 'walk', ...held, keys: k(0, w.walk) }); up(c + '_jog', { dur: 0.9333, loop: true, base: 'jog', ...held, keys: k(1, w.jog) }); up(c + '_run', { dur: 0.6667, loop: true, base: 'run', ...held, keys: k(2, w.run) });
}
function specs(up: Up) {
  const G = 'guard', L = 'lunge';
  // ----- one-handed spear and shield
  const upright: W = { p: [-0.33, 1.1, 0.17], d: [-0.03, 1, 0.03] }, level: W = { p: [-0.29, 1.09, 0.02], d: [0.08, 0.1, 1], e: [0, 1, 0] };
  up('ss_idle', { dur: 4, loop: true, legs: 'stand', keys: [{ t: 0, c: [-3, 0, 0], h: [4, 2, 0], w: upright, s: SH.side }, { t: 0.5, h: [-9, 3, 0] }] });
  moves(up, 'ss', {}, { walk: { p: [-0.3, 1.16, 0.2], d: [-0.02, 1, 0.12] }, jog: { p: [-0.3, 1.1, 0.12], d: [0.02, 0.62, 0.78] }, run: { p: [-0.3, 1.1, 0.06], d: [0.04, 0.3, 1] }, s: [{ p: [0.29, 1.08, 0.24], n: [0.5, 0, 0.86] }, SH.run, SH.run] });
  up('ss_ready', { dur: 2.4, loop: true, legs: G, keys: [{ t: 0, c: [-30, 6, 0], h: [0, 5, 0], w: level, s: SH.front }, { t: 0.5, c: [-26, 7, 0], w: { ...level, p: [-0.28, 1.1, 0.05] }, s: { ...SH.front, p: [0.12, 1.18, 0.385] } }] });
  up('ss_thrust', { dur: 1, legs: L, keys: [{ t: 0, c: [-30, 6, 0], h: [0, 5, 0], w: level, s: SH.front }, { t: 0.24, c: [-46, 2, 0], w: { ...level, p: [-0.31, 1.14, -0.2] }, s: { ...SH.front, p: [0.14, 1.2, 0.4] } }, { t: 0.46, c: [16, 13, 0], h: [0, 8, 0], w: { p: [-0.12, 1.27, 0.52], d: [0.04, 0.0, 1], e: [0, 1, 0] }, s: { p: [0.27, 1.16, 0.26], n: [0.4, 0, 0.9] } }, { t: 0.56, c: [18, 13, 0], w: { p: [-0.11, 1.27, 0.54], d: [0.04, 0.0, 1], e: [0, 1, 0] } }, { t: 1, c: [-30, 6, 0], h: [0, 5, 0], w: level, s: SH.front }] });
  const over: W = { p: [-0.3, 1.66, 0.02], d: [0.1, -0.1, 1], e: [0, 1, 0] };
  up('so_ready', { dur: 2.4, loop: true, rev: true, legs: G, keys: [{ t: 0, c: [-30, 4, 0], h: [0, 6, 0], w: over, s: SH.front }, { t: 0.5, c: [-26, 5, 0], w: { ...over, p: [-0.29, 1.67, 0.04] }, s: { ...SH.front, p: [0.12, 1.19, 0.39] } }] });
  up('so_thrust', { dur: 0.95, rev: true, legs: L, keys: [{ t: 0, c: [-30, 4, 0], h: [0, 6, 0], w: over, s: SH.front }, { t: 0.24, c: [-44, -3, 0], w: { p: [-0.31, 1.7, -0.17], d: [0.1, -0.04, 1], e: [0, 1, 0] }, s: SH.high }, { t: 0.46, c: [20, 15, 0], h: [0, 12, 0], w: { p: [-0.15, 1.54, 0.55], d: [0.03, -0.3, 1], e: [0, 1, 0] }, s: { p: [0.25, 1.18, 0.27], n: [0.35, 0, 0.9] } }, { t: 0.56, c: [21, 15, 0], w: { p: [-0.14, 1.52, 0.57], d: [0.03, -0.3, 1], e: [0, 1, 0] } }, { t: 1, c: [-30, 4, 0], h: [0, 6, 0], w: over, s: SH.front }] });
  const cast = (n: string, held: Partial<Spec>, a: Partial<Key>) => up(n, { dur: 1.35, rev: true, legs: L, ...held, keys: [{ t: 0, c: [-30, 4, 0], h: [0, 0, 0], w: { p: [-0.3, 1.5, 0.05], d: [0.1, 0.15, 1], e: [0, 1, 0] }, ...a }, { t: 0.3, c: [-62, -9, 4], h: [0, -6, 0], w: { p: [-0.42, 1.67, -0.36], d: [0.08, 0.28, 1], e: [0, 1, 0] }, s: { p: [0.2, 1.36, 0.42], n: [0.2, 0.1, 1] }, l: [0.2, 1.4, 0.45] }, { t: 0.45, c: [24, 13, 0], h: [0, 4, 0], w: { p: [-0.18, 1.83, 0.34], d: [0, 0.16, 1], e: [0, 1, 0] }, s: { p: [0.34, 1.12, 0.1], n: [0.8, 0, 0.6] }, l: [0.34, 1.1, 0.1] }, { t: 0.62, c: [36, 24, 0], w: { p: [0.04, 1.12, 0.46], d: [0.2, -0.5, 0.8], e: [0, 1, 0] } }, { t: 1, c: [-24, 6, 0], h: [0, 4, 0], w: { p: [-0.28, 1.1, 0.1], d: [0.05, 0.4, 1], e: [0, 1, 0] }, ...a }] });
  cast('throw', {}, { s: SH.front }); cast('throwf', { left: 'free' }, { l: [0.24, 1.1, 0.3] });
  // ----- sword and shield
  const low: W = { p: [-0.36, 0.86, 0.12], d: [-0.06, -0.5, 0.86] }, en: W = { p: [-0.29, 1.12, 0.12], d: [0.1, 0.72, 0.66] };
  up('sw_idle', { dur: 4, loop: true, legs: 'stand', keys: [{ t: 0, c: [-3, 0, 0], h: [5, 2, 0], w: low, s: SH.side }, { t: 0.5, h: [-8, 3, 0] }] });
  moves(up, 'sw', { right: 'swing' }, { walk: low, jog: low, run: low, s: [{ p: [0.29, 1.08, 0.24], n: [0.5, 0, 0.86] }, SH.run, SH.run] });
  up('sw_ready', { dur: 2.2, loop: true, legs: G, keys: [{ t: 0, c: [-28, 7, 0], h: [0, 6, 0], w: en, s: SH.front }, { t: 0.5, c: [-24, 8, 0], w: { p: [-0.28, 1.14, 0.15], d: [0.12, 0.66, 0.72] }, s: { ...SH.front, p: [0.11, 1.18, 0.39] } }] });
  const sl = (n: string, held: Partial<Spec>, s0: Partial<Key>, s1: Partial<Key>) => {
    up(n + '_slash', { dur: 0.95, legs: L, ...held, keys: [{ t: 0, c: [-28, 7, 0], h: [0, 6, 0], w: en, ...s0 }, { t: 0.24, c: [-44, -3, 3], w: { p: [-0.29, 1.67, -0.06], d: [-0.15, 0.62, -0.78], e: [0.2, 0.85, 0.5] }, ...s1 }, { t: 0.4, c: [2, 9, 0], w: { p: [-0.12, 1.42, 0.5], d: [0.12, 0.55, 0.85], e: [0.35, -0.85, 0.5] } }, { t: 0.5, c: [24, 17, 0], h: [0, 11, 0], w: { p: [0.1, 1.12, 0.48], d: [0.62, -0.18, 0.76], e: [0.5, -0.8, -0.3] } }, { t: 0.6, c: [32, 17, 0], w: { p: [0.2, 0.98, 0.36], d: [0.86, -0.4, 0.3], e: [0.2, -0.8, -0.5] } }, { t: 1, c: [-28, 7, 0], h: [0, 6, 0], w: en, ...s0 }] });
    up(n + '_stab', { dur: 0.85, legs: L, ...held, keys: [{ t: 0, c: [-28, 7, 0], h: [0, 6, 0], w: en, ...s0 }, { t: 0.24, c: [-44, 5, 0], w: { p: [-0.35, 1.1, -0.18], d: [0.12, 0.1, 1], e: [0, 1, 0] } }, { t: 0.46, c: [18, 14, 0], h: [0, 9, 0], w: { p: [-0.08, 1.19, 0.56], d: [0.05, 0.08, 1], e: [0, 1, 0] }, ...s1 }, { t: 0.56, w: { p: [-0.07, 1.19, 0.57], d: [0.05, 0.08, 1], e: [0, 1, 0] } }, { t: 1, c: [-28, 7, 0], h: [0, 6, 0], w: en, ...s0 }] });
    up(n + '_back', { dur: 0.95, legs: L, ...held, keys: [{ t: 0, c: [-28, 7, 0], h: [0, 6, 0], w: en, ...s0 }, { t: 0.26, c: [22, 4, 0], w: { p: [0.18, 1.45, 0.24], d: [0.8, 0.5, -0.25], e: [0.4, 0.2, 0.9] }, ...s1 }, { t: 0.42, c: [-8, 11, 0], w: { p: [-0.1, 1.33, 0.56], d: [0.1, 0.35, 0.93], e: [-0.9, 0, 0.3] } }, { t: 0.54, c: [-40, 9, 0], w: { p: [-0.46, 1.18, 0.3], d: [-0.85, 0.05, 0.5], e: [-0.5, 0, -0.85] } }, { t: 1, c: [-28, 7, 0], h: [0, 6, 0], w: en, ...s0 }] });
  };
  sl('sw', {}, { s: SH.front }, { s: { p: [0.27, 1.16, 0.26], n: [0.4, 0, 0.9] } });
  up('sw_block', { dur: 0.6, legs: G, keys: [{ t: 0, c: [-28, 7, 0], h: [0, 6, 0], w: en, s: SH.front }, { t: 0.3, c: [-18, 14, 0], h: [0, 13, 0], w: { p: [-0.3, 1.06, -0.02], d: [0.1, 0.8, 0.4] }, s: { p: [0.04, 1.38, 0.4], n: [0, 0.25, 1] } }, { t: 0.55, c: [-20, 12, 0], s: { p: [0.05, 1.34, 0.36], n: [0, 0.2, 1] } }, { t: 1, c: [-28, 7, 0], h: [0, 6, 0], w: en, s: SH.front }] });
  up('sw_cheer', { dur: 1.1, loop: true, legs: 'stand', keys: [{ t: 0, c: [-10, -5, 0], h: [0, -10, 0], w: { p: [-0.33, 1.78, 0.12], d: [-0.05, 0.95, 0.25] }, s: SH.open, er: [-1, -0.2, 0] }, { t: 0.45, c: [-6, -8, 0], w: { p: [-0.29, 1.95, 0.1], d: [0.0, 1, 0.15] }, s: { ...SH.open, p: [0.4, 1.2, 0.12] } }] });
  // ----- sword alone, other hand free
  up('s1_idle', { dur: 4, loop: true, left: 'free', legs: 'stand', keys: [{ t: 0, c: [-3, 0, 0], h: [6, 2, 0], w: low, l: [0.245, 0.8, 0.08] }, { t: 0.5, h: [-8, 3, 0] }] });
  moves(up, 's1', { left: 'swing', right: 'swing' }, { walk: low, jog: low, run: low });
  up('s1_ready', { dur: 2.2, loop: true, left: 'free', legs: G, keys: [{ t: 0, c: [-26, 6, 0], h: [0, 6, 0], w: en, l: [0.26, 1.08, 0.3] }, { t: 0.5, c: [-22, 7, 0], w: { p: [-0.28, 1.14, 0.15], d: [0.12, 0.66, 0.72] }, l: [0.24, 1.12, 0.32] }] });
  sl('s1', { left: 'free' }, { l: [0.26, 1.08, 0.3] }, { l: [0.33, 1.05, 0.05] });
  up('s1_cheer', { dur: 1.1, loop: true, left: 'free', legs: 'stand', keys: [{ t: 0, c: [-10, -5, 0], h: [0, -10, 0], w: { p: [-0.33, 1.78, 0.12], d: [-0.05, 0.95, 0.25] }, l: [0.3, 1.1, 0.25], er: [-1, -0.2, 0] }, { t: 0.45, c: [-6, -8, 0], w: { p: [-0.29, 1.95, 0.1], d: [0.0, 1, 0.15] }, l: [0.33, 1.25, 0.22] }] });
  up('s1_point', { dur: 3, loop: true, left: 'free', legs: G, keys: [{ t: 0, c: [-8, 0, 0], h: [0, -2, 0], w: { p: [-0.16, 1.5, 0.54], d: [0, 0.12, 1] }, l: [0.27, 0.95, 0.1] }, { t: 0.5, c: [-4, 2, 0], h: [14, 0, 0], w: { p: [-0.13, 1.54, 0.55], d: [0.05, 0.18, 1] } }] });
  // ----- two-handed axes and long swords
  const T = { left: 'weapon' as const }; const shd: W = { p: [-0.13, 1.1, 0.24], d: [-0.2, 0.74, -0.64], e: [0, 0.6, 0.8] };
  const two = (n: string, g: number, gr: number) => {
    up(n + '_idle', { dur: 4, loop: true, ...T, legs: 'stand', keys: [{ t: 0, c: [-4, 0, 0], h: [5, 2, 0], w: shd, g: gr * 0.6 }, { t: 0.5, h: [-8, 3, 0] }] });
    moves(up, n, T, { walk: shd, jog: { p: [-0.18, 1.06, 0.22], d: [0.5, 0.78, 0.35] }, run: { p: [-0.18, 1.06, 0.22], d: [0.5, 0.78, 0.35] }, g: gr });
    const rd: W = { p: [-0.18, 1.13, 0.2], d: [0.12, 0.78, 0.62], e: [0.1, -0.6, 0.8] };
    up(n + '_ready', { dur: 2.2, loop: true, ...T, legs: G, keys: [{ t: 0, c: [-26, 7, 0], h: [0, 6, 0], w: rd, g }, { t: 0.5, c: [-22, 8, 0], w: { ...rd, p: [-0.17, 1.15, 0.23] } }] });
    up(n + '_chop', { dur: 1.2, ...T, legs: L, keys: [{ t: 0, c: [-26, 7, 0], h: [0, 6, 0], w: rd, g }, { t: 0.28, c: [-34, -9, 2], h: [0, 2, 0], w: { p: [-0.18, 1.73, 0.0], d: [-0.15, 0.42, -0.9], e: [0, 0.9, 0.42] }, er: [-1, 0.1, 0], el: [1, 0, 0.2] }, { t: 0.42, c: [-4, 12, 0], w: { p: [-0.08, 1.55, 0.44], d: [0.05, 0.62, 0.78], e: [0, -0.78, 0.62] }, er: [-0.8, -0.5, 0] }, { t: 0.52, c: [10, 26, 0], h: [0, 14, 0], w: { p: [-0.02, 1.1, 0.5], d: [0.1, -0.12, 1], e: [0, -1, -0.1] }, er: [-0.55, -0.75, -0.5], el: [0.6, -0.8, -0.35] }, { t: 0.62, c: [12, 28, 0], w: { p: [0, 1.02, 0.46], d: [0.12, -0.3, 0.95], e: [0, -1, -0.3] } }, { t: 1, c: [-26, 7, 0], h: [0, 6, 0], w: rd, g }] });
    up(n + '_sweep', { dur: 1.2, ...T, legs: L, keys: [{ t: 0, c: [-26, 7, 0], h: [0, 6, 0], w: rd, g }, { t: 0.28, c: [-66, 2, 0], h: [0, 5, 0], w: { p: [-0.36, 1.32, -0.04], d: [-0.7, 0.45, -0.55], e: [-0.6, 0.1, 0.8] } }, { t: 0.44, c: [-6, 12, 0], w: { p: [-0.1, 1.24, 0.5], d: [-0.25, 0.12, 0.95], e: [0.95, 0, 0.25] } }, { t: 0.55, c: [36, 14, 0], h: [0, 9, 0], w: { p: [0.18, 1.15, 0.38], d: [0.88, 0.0, 0.45], e: [0.4, 0, -0.9] } }, { t: 0.64, c: [44, 12, 0], w: { p: [0.22, 1.15, 0.3], d: [0.95, 0.05, 0.1], e: [0.1, 0, -1] } }, { t: 1, c: [-26, 7, 0], h: [0, 6, 0], w: rd, g }] });
  };
  two('th', -0.2, -0.2); two('ax', 0.32, 0.3);
  up('th_cheer', { dur: 1.1, loop: true, ...T, legs: 'stand', keys: [{ t: 0, c: [0, -6, 0], h: [0, -10, 0], w: { p: [-0.16, 1.7, 0.2], d: [0.5, 0.86, 0.1] }, g: 0.3, er: [-1, 0, 0], el: [1, 0, 0] }, { t: 0.45, c: [0, -9, 0], w: { p: [-0.16, 1.88, 0.16], d: [0.6, 0.8, 0.05] } }] });
  // ----- polearm thrusts with both hands
  const pl: W = { p: [-0.31, 1.13, -0.16], d: [0.13, 0.06, 1], e: [0, 1, 0] };
  up('pa_idle', { dur: 4, loop: true, left: 'free', legs: 'stand', keys: [{ t: 0, c: [-3, 0, 0], h: [5, 2, 0], w: upright, l: [0.245, 0.8, 0.06] }, { t: 0.5, h: [-9, 3, 0] }] });
  moves(up, 'pa', T, { walk: { p: [-0.24, 1.02, 0.2], d: [0.02, 1, 0.06] }, jog: { p: [-0.29, 1.04, -0.02], d: [0.3, 0.55, 0.78] }, run: { p: [-0.3, 1.06, -0.1], d: [0.16, 0.2, 1] }, g: 0.4 });
  up('pa_ready', { dur: 2.4, loop: true, ...T, legs: G, keys: [{ t: 0, c: [-42, 6, 0], h: [0, 5, 0], w: pl, g: 0.55 }, { t: 0.5, c: [-38, 7, 0], w: { ...pl, p: [-0.3, 1.14, -0.12] } }] });
  up('pa_thrust', { dur: 1, ...T, legs: L, keys: [{ t: 0, c: [-42, 6, 0], h: [0, 5, 0], w: pl, g: 0.55 }, { t: 0.24, c: [-54, 3, 0], w: { p: [-0.33, 1.17, -0.34], d: [0.14, 0.08, 1], e: [0, 1, 0] }, g: 0.62 }, { t: 0.46, c: [0, 12, 0], h: [0, 8, 0], w: { p: [-0.17, 1.27, 0.26], d: [0.07, 0.0, 1], e: [0, 1, 0] }, g: 0.33 }, { t: 0.56, w: { p: [-0.16, 1.27, 0.28], d: [0.07, 0.0, 1], e: [0, 1, 0] } }, { t: 1, c: [-42, 6, 0], h: [0, 5, 0], w: pl, g: 0.55 }] });
  up('pa_high', { dur: 1, ...T, legs: L, keys: [{ t: 0, c: [-42, 6, 0], h: [0, 5, 0], w: pl, g: 0.55 }, { t: 0.26, c: [-50, -2, 0], w: { p: [-0.32, 1.55, -0.26], d: [0.12, 0.0, 1], e: [0, 1, 0] }, g: 0.6, er: [-1, 0.1, -0.3] }, { t: 0.47, c: [-2, 14, 0], h: [0, 10, 0], w: { p: [-0.18, 1.52, 0.24], d: [0.06, -0.2, 1], e: [0, 1, 0] }, g: 0.36 }, { t: 0.57, w: { p: [-0.18, 1.5, 0.26], d: [0.06, -0.2, 1], e: [0, 1, 0] } }, { t: 1, c: [-42, 6, 0], h: [0, 5, 0], w: pl, g: 0.55, er: [-0.55, -0.75, -0.5] }] });
  // ----- pikes: upright on the march, level at the chest, or angled against horse
  const pike: W = { p: [-0.3, 1.24, -0.3], d: [0.12, 0.025, 1], e: [0, 1, 0] };
  up('pk_idle', { dur: 4, loop: true, ...T, legs: 'stand', keys: [{ t: 0, c: [-4, 0, 0], h: [5, 1, 0], w: { p: [-0.22, 0.98, 0.19], d: [0.01, 1, 0.015] }, g: 0.36 }, { t: 0.5, h: [-8, 2, 0] }] });
  moves(up, 'pk', T, { walk: { p: [-0.2, 1.0, 0.2], d: [0.01, 1, 0.05] }, jog: { p: [-0.2, 1.02, 0.18], d: [0.02, 0.9, 0.42] }, run: { p: [-0.26, 1.12, -0.12], d: [0.1, 0.3, 1] }, g: 0.36 });
  up('pk_ready', { dur: 2.4, loop: true, ...T, legs: 'sideon', keys: [{ t: 0, c: [-54, 3, 0], h: [0, 4, 0], w: pike, g: 0.68 }, { t: 0.5, c: [-51, 4, 0], w: { ...pike, p: [-0.29, 1.25, -0.24] } }] });
  up('pk_advance', { dur: 1.3333, loop: true, base: 'walk', ...T, keys: [{ t: 0, c: [-40, 4, 0], h: [0, 4, 0], w: { p: [-0.3, 1.2, -0.12], d: [0.12, 0.02, 1], e: [0, 1, 0] }, g: 0.62 }] });
  up('pk_thrust', { dur: 1.1, ...T, legs: 'sideon', keys: [{ t: 0, c: [-54, 3, 0], h: [0, 4, 0], w: pike, g: 0.68 }, { t: 0.28, c: [-60, 0, 0], w: { ...pike, p: [-0.31, 1.25, -0.46] }, g: 0.78 }, { t: 0.5, c: [-24, 9, 0], w: { p: [-0.2, 1.28, 0.12], d: [0.08, -0.01, 1], e: [0, 1, 0] }, g: 0.42 }, { t: 1, c: [-54, 3, 0], h: [0, 4, 0], w: pike, g: 0.68 }] });
  up('pk_brace', { dur: 2, loop: true, ...T, legs: 'brace', keys: [{ t: 0, c: [-34, 22, 0], h: [0, -2, 0], w: { p: [-0.17, 0.96, -0.12], d: [0.08, 0.34, 1], e: [0, 1, 0] }, g: 0.62 }] });
  // ----- bow. the arrow rides in the right hand and the bow in the left
  const bowS = (p: P3, n: P3, u: P3 = [0, 1, 0]): S => ({ p, n, u });
  up('bw_idle', { dur: 4, loop: true, hold: 'y', right: 'free', legs: 'stand', keys: [{ t: 0, c: [-4, 0, 0], h: [5, 1, 0], r: [-0.25, 0.8, 0.06], s: bowS([0.33, 0.92, 0.14], [0.3, 0.1, 1]) }, { t: 0.5, h: [-9, 2, 0] }] });
  up('bw_walk', { dur: 1.3333, loop: true, base: 'walk', hold: 'y', right: 'swing', keys: [{ t: 0, s: bowS([0.3, 0.98, 0.2], [0.2, 0.1, 1], [0, 0.95, 0.3]) }] }); up('bw_jog', { dur: 0.9333, loop: true, base: 'jog', hold: 'y', right: 'swing', keys: [{ t: 0, c: [0, 2, 0], s: bowS([0.3, 1.02, 0.24], [0.2, 0.2, 1], [0.1, 0.85, -0.5]) }] }); up('bw_run', { dur: 0.6667, loop: true, base: 'run', hold: 'y', right: 'swing', keys: [{ t: 0, c: [0, 4, 0], s: bowS([0.3, 1.02, 0.24], [0.2, 0.2, 1], [0.1, 0.85, -0.5]) }] });
  const aimB = bowS([0.06, 1.47, 0.66], [0, 0, 1], [0.12, 1, 0]);
  up('bw_shoot', { dur: 4, hold: 'y', legs: 'sideon', keys: [
    { t: 0, c: [-34, 2, 0], h: [0, 4, 0], w: { p: [-0.27, 0.95, -0.06], d: [0.1, 0.8, 0.5] }, s: bowS([0.14, 1.12, 0.42], [-0.25, -0.1, 1], [0.35, 0.9, 0]) }, { t: 0.1, w: { p: [-0.23, 1.0, -0.1], d: [0.1, 0.8, 0.5] }, h: [0, 12, 0] }, { t: 0.26, c: [-38, 4, 0], h: [0, 12, 0], w: { p: [0.1, 1.13, 0.27], d: [0.0, 0.02, 1], e: [0, 1, 0] }, s: bowS([0.12, 1.13, 0.46], [-0.02, 0, 1], [0.35, 0.94, 0]) }, { t: 0.34, w: { p: [0.1, 1.16, 0.28], d: [0.0, 0.02, 1], e: [0, 1, 0] }, h: [0, 5, 0], s: bowS([0.12, 1.16, 0.47], [0, 0, 1], [0.35, 0.94, 0]) },
    { t: 0.56, c: [-64, 0, 0], h: [0, 0, 0], w: { p: [-0.13, 1.5, 0.03], d: [0.27, -0.03, 1], e: [0, 1, 0] }, s: aimB, er: [-1, 0.25, -0.4], el: [0.7, -0.6, 0] }, { t: 0.7, c: [-65, 0, 0], w: { p: [-0.135, 1.5, 0.015], d: [0.27, -0.03, 1], e: [0, 1, 0] }, s: aimB }, { t: 0.725, c: [-66, 0, 0], w: { p: [-0.25, 1.5, -0.08], d: [0.3, 0, 1], e: [0, 1, 0] }, s: bowS([0.06, 1.47, 0.68], [0, 0, 1], [0.12, 1, 0.12]) }, { t: 0.8, w: { p: [-0.27, 1.46, -0.08], d: [0.3, 0.1, 1], e: [0, 1, 0] }, s: aimB, h: [0, 0, 0] }, { t: 1, c: [-34, 2, 0], h: [0, 4, 0], w: { p: [-0.27, 0.95, -0.06], d: [0.1, 0.8, 0.5] }, s: bowS([0.14, 1.12, 0.42], [-0.25, -0.1, 1], [0.35, 0.9, 0]), er: [-0.55, -0.75, -0.5] }] });
  // ----- long guns. e points to the underside
  const D: P3 = [0, -1, 0]; const aim: W = { p: [-0.1, 1.525, 0.32], d: [0.015, 0.0, 1], e: D }, chg: W = { p: [-0.27, 1.05, -0.02], d: [0.15, 0.16, 1], e: D }, port: W = { p: [-0.2, 1.04, 0.2], d: [0.5, 0.84, 0.16], e: [0.8, -0.5, 0.2] }, arms: W = { p: [-0.225, 1.04, 0.16], d: [0.03, 1, -0.14], e: [0, 0.14, 1] };
  up('mk_idle', { dur: 4, loop: true, left: 'free', legs: 'attention', sway: 0.4, keys: [{ t: 0, c: [0, -1, 0], h: [0, 0, 0], w: arms, l: [0.245, 0.8, 0.03] }] });
  up('mk_walk', { dur: 1.3333, loop: true, base: 'stroll', left: 'swing', keys: [{ t: 0, w: arms, h: [0, 0, 0] }] });
  up('mk_jog', { dur: 0.9333, loop: true, base: 'jog', ...T, keys: [{ t: 0, c: [0, 2, 0], w: port, g: 0.36 }] }); up('mk_run', { dur: 0.6667, loop: true, base: 'run', ...T, keys: [{ t: 0, c: [-10, 4, 0], w: { ...chg, p: [-0.27, 1.06, 0.04] }, g: 0.42 }] });
  up('mk_charge', { dur: 1.3333, loop: true, base: 'walk', ...T, keys: [{ t: 0, c: [-22, 3, 0], w: chg, g: 0.42 }] });
  up('mk_ready', { dur: 2.4, loop: true, ...T, legs: G, keys: [{ t: 0, c: [-34, 5, 0], h: [0, 5, 0], w: chg, g: 0.42 }, { t: 0.5, c: [-31, 6, 0], w: { ...chg, p: [-0.265, 1.06, 0.0] } }] });
  up('mk_aim', { dur: 2.4, loop: true, ...T, legs: 'sideon', sway: 0.35, keys: [{ t: 0, c: [-42, 3, 0], h: [-6, 9, -11], w: aim, g: 0.4, er: [-1, -0.35, -0.2], el: [0.35, -1, 0.1] }] });
  up('mk_fire', { dur: 0.7, ...T, legs: 'sideon', keys: [{ t: 0, c: [-42, 3, 0], h: [-6, 9, -11], w: aim, g: 0.4, er: [-1, -0.35, -0.2], el: [0.35, -1, 0.1] }, { t: 0.09, c: [-48, -4, 0], h: [-6, 5, -9], w: { p: [-0.115, 1.545, 0.245], d: [0.015, 0.1, 1], e: D } }, { t: 0.4, c: [-43, 2, 0], h: [-6, 8, -11], w: { p: [-0.1, 1.53, 0.31], d: [0.015, 0.02, 1], e: D } }, { t: 1, c: [-42, 3, 0], h: [-6, 9, -11], w: aim }] });
  const ram: W = { p: [0.03, 0.4, 0.27], d: [-0.05, 1, 0.12], e: [0, 0.12, -1] };
  up('mk_load', { dur: 6, left: 'weapon', right: 'free', legs: 'stand', keys: [{ t: 0, c: [-14, 6, 0], h: [0, 16, 0], w: { ...chg, p: [-0.12, 1.02, 0.16], d: [0.35, 0.4, 0.85] }, g: 0.3, r: [-0.16, 1.05, 0.12] }, { t: 0.07, r: [-0.24, 0.9, -0.08] }, { t: 0.13, r: [0.0, 1.5, 0.22], h: [0, 8, 0] }, { t: 0.2, c: [-8, 10, 0], h: [0, 24, 0], w: ram, g: 0.72, r: [-0.05, 1.42, 0.36] }, { t: 0.32, r: [-0.03, 1.44, 0.37] }, { t: 0.38, r: [-0.05, 1.2, 0.34] }, { t: 0.45, r: [-0.06, 1.86, 0.36], h: [0, 12, 0] }, { t: 0.52, r: [-0.03, 1.46, 0.36], h: [0, 24, 0] }, { t: 0.57, r: [-0.05, 1.82, 0.36] }, { t: 0.63, r: [-0.03, 1.45, 0.36] }, { t: 0.69, r: [-0.05, 1.8, 0.36], h: [0, 14, 0] }, { t: 0.76, r: [-0.05, 1.25, 0.34], w: ram, g: 0.72 }, { t: 0.87, c: [-20, 5, 0], h: [0, 16, 0], w: { p: [-0.2, 1.1, 0.12], d: [0.25, 0.3, 0.92], e: D }, g: 0.36, r: [-0.2, 1.13, 0.17] }, { t: 1, c: [-34, 5, 0], h: [0, 5, 0], w: chg, g: 0.42, r: [-0.27, 1.05, -0.02] }] });
  up('mk_thrust', { dur: 0.95, ...T, legs: L, keys: [{ t: 0, c: [-34, 5, 0], h: [0, 5, 0], w: chg, g: 0.42 }, { t: 0.24, c: [-48, 2, 0], w: { p: [-0.3, 1.1, -0.2], d: [0.16, 0.14, 1], e: D } }, { t: 0.46, c: [2, 13, 0], h: [0, 8, 0], w: { p: [-0.12, 1.3, 0.33], d: [0.06, 0.03, 1], e: D }, g: 0.34 }, { t: 0.56, w: { p: [-0.11, 1.3, 0.35], d: [0.06, 0.03, 1], e: D } }, { t: 1, c: [-34, 5, 0], h: [0, 5, 0], w: chg, g: 0.42 }] });
  up('mk_cheer', { dur: 1.1, loop: true, ...T, legs: 'stand', keys: [{ t: 0, c: [0, -6, 0], h: [0, -10, 0], w: { p: [-0.18, 1.62, 0.22], d: [0.62, 0.78, 0.1], e: [0, 0, 1] }, g: 0.42, er: [-1, 0, 0], el: [1, 0, 0] }, { t: 0.45, c: [0, -9, 0], w: { p: [-0.18, 1.8, 0.18], d: [0.7, 0.7, 0.05], e: [0, 0, 1] } }] });
  // ----- modern rifles share the aim, but are carried low and reloaded fast
  up('rf_idle', { dur: 4, loop: true, ...T, legs: 'stand', keys: [{ t: 0, c: [-8, 2, 0], h: [6, 3, 0], w: { p: [-0.18, 1.06, 0.2], d: [0.66, -0.42, 0.6], e: [0.2, -0.8, -0.5] }, g: 0.34 }, { t: 0.5, h: [-14, 2, 0] }] });
  moves(up, 'rf', T, { walk: { p: [-0.18, 1.08, 0.2], d: [0.62, -0.2, 0.75], e: D }, jog: { ...port, p: [-0.19, 1.06, 0.22] }, run: { p: [-0.19, 1.05, 0.22], d: [0.6, 0.66, 0.4], e: [0.6, -0.7, 0.2] }, g: 0.34 });
  up('rf_bolt', { dur: 1.1, left: 'weapon', right: 'free', legs: 'sideon', keys: [{ t: 0, c: [-42, 3, 0], h: [-6, 9, -9], w: aim, g: 0.4, r: [-0.13, 1.5, 0.31], el: [0.35, -1, 0.1], er: [-1, -0.35, -0.2] }, { t: 0.2, r: [-0.17, 1.56, 0.33] }, { t: 0.42, r: [-0.17, 1.57, 0.2], w: { ...aim, p: [-0.1, 1.51, 0.31], d: [0.03, 0.04, 1] } }, { t: 0.65, r: [-0.17, 1.56, 0.33] }, { t: 1, r: [-0.13, 1.5, 0.31], w: aim }] });
  up('rf_reload', { dur: 2.6, left: 'free', legs: 'stand', keys: [{ t: 0, c: [-20, 5, 0], h: [0, 14, 0], w: { p: [-0.2, 1.16, 0.18], d: [0.25, 0.35, 0.9], e: D }, l: [0.0, 1.22, 0.42] }, { t: 0.25, l: [0.2, 0.94, 0.12] }, { t: 0.5, l: [-0.06, 1.12, 0.38] }, { t: 0.62, l: [-0.06, 1.18, 0.38] }, { t: 1, l: [0.0, 1.22, 0.42] }] });
  // ----- crossbow
  up('xb_load', { dur: 5, left: 'weapon', right: 'weapon', legs: 'stand', keys: [{ t: 0, c: [-20, 8, 0], h: [0, 12, 0], w: { p: [-0.12, 1.08, 0.24], d: [0.2, -0.3, 0.9], e: D }, g: 0.3 }, { t: 0.2, c: [0, 52, 0], h: [0, 34, 0], w: { p: [-0.05, 0.66, 0.36], d: [0, -1, 0.12], e: [0, 0.1, 1] }, g: 0.12 }, { t: 0.48, c: [0, 30, 0], w: { p: [-0.05, 0.7, 0.34], d: [0, -1, 0.12], e: [0, 0.1, 1] }, g: 0.02 }, { t: 0.62, c: [-16, 8, 0], h: [0, 16, 0], w: { p: [-0.14, 1.1, 0.22], d: [0.2, 0.1, 1], e: D }, g: 0.3 }, { t: 1, c: [-34, 5, 0], h: [0, 5, 0], w: chg, g: 0.36 }] });
  // ----- riders. origin is the saddle, so heights are measured as if standing
  const rein: P3 = [0.07, 1.1, 0.3]; const F = { left: 'free' as const, legs: 'ride' };
  up('cs_idle', { dur: 4, loop: true, ...F, keys: [{ t: 0, c: [0, 0, 0], h: [6, 2, 0], w: { p: [-0.27, 1.13, 0.16], d: [-0.12, 0.95, -0.2], e: [0, 0.2, 1] }, l: rein }, { t: 0.5, h: [-12, 2, 0] }] });
  up('cs_charge', { dur: 1, loop: true, ...F, keys: [{ t: 0, c: [-10, 16, 0], h: [0, 6, 0], w: { p: [-0.18, 1.5, 0.46], d: [0.02, 0.12, 1], e: [0, -1, 0] }, l: [0.07, 1.12, 0.36] }, { t: 0.5, c: [-8, 19, 0], w: { p: [-0.17, 1.47, 0.48], d: [0.02, 0.1, 1], e: [0, -1, 0] } }] });
  up('cs_cutR', { dur: 0.9, ...F, keys: [{ t: 0, c: [-10, 8, 0], h: [-20, 10, 0], w: { p: [-0.27, 1.5, 0.2], d: [-0.2, 0.9, 0.2] }, l: rein }, { t: 0.28, c: [-24, -4, 4], w: { p: [-0.3, 1.86, -0.05], d: [0.05, 0.6, -0.8], e: [-0.2, 0.8, 0.5] } }, { t: 0.48, c: [-22, 18, -14], h: [-34, 22, 0], w: { p: [-0.52, 1.28, 0.36], d: [-0.55, -0.35, 0.75], e: [-0.3, -0.8, -0.4] } }, { t: 0.62, w: { p: [-0.5, 0.98, 0.05], d: [-0.4, -0.7, -0.4], e: [0, -0.4, -0.9] } }, { t: 1, c: [-10, 8, 0], h: [-20, 10, 0], w: { p: [-0.27, 1.5, 0.2], d: [-0.2, 0.9, 0.2] } }] });
  up('cs_cutL', { dur: 0.95, ...F, keys: [{ t: 0, c: [-10, 8, 0], h: [10, 10, 0], w: { p: [-0.27, 1.5, 0.2], d: [-0.2, 0.9, 0.2] }, l: rein }, { t: 0.3, c: [-26, -2, 0], w: { p: [-0.26, 1.86, 0.02], d: [-0.4, 0.7, -0.6], e: [0.4, 0.6, 0.6] } }, { t: 0.5, c: [30, 20, 10], h: [28, 20, 0], w: { p: [0.24, 1.3, 0.5], d: [0.65, -0.3, 0.7], e: [0.4, -0.8, 0] } }, { t: 0.62, w: { p: [0.32, 1.08, 0.3], d: [0.8, -0.6, 0], e: [0, -0.6, -0.8] } }, { t: 1, c: [-10, 8, 0], h: [10, 10, 0], w: { p: [-0.27, 1.5, 0.2], d: [-0.2, 0.9, 0.2] } }] });
  up('cl_idle', { dur: 4, loop: true, ...F, keys: [{ t: 0, c: [0, 0, 0], h: [6, 2, 0], w: { p: [-0.33, 1.12, 0.2], d: [-0.02, 1, -0.05] }, l: rein }, { t: 0.5, h: [-12, 2, 0] }] });
  up('cl_couch', { dur: 1, loop: true, ...F, keys: [{ t: 0, c: [-14, 13, 0], h: [0, 8, 0], w: { p: [-0.29, 1.17, 0.14], d: [0.1, -0.03, 1], e: [0, 1, 0] }, l: [0.07, 1.12, 0.34] }, { t: 0.5, c: [-12, 16, 0], w: { p: [-0.29, 1.16, 0.17], d: [0.1, -0.05, 1], e: [0, 1, 0] } }] });
  up('cl_over', { dur: 0.95, rev: true, ...F, keys: [{ t: 0, c: [-14, 6, 0], h: [-8, 12, 0], w: { p: [-0.32, 1.68, 0.04], d: [0, -0.28, 1], e: [0, 1, 0] }, l: rein }, { t: 0.26, c: [-30, -4, 0], w: { p: [-0.34, 1.78, -0.14], d: [0, -0.2, 1], e: [0, 1, 0] } }, { t: 0.48, c: [14, 22, -4], h: [-8, 20, 0], w: { p: [-0.26, 1.46, 0.52], d: [-0.05, -0.62, 1], e: [0, 1, 0] } }, { t: 1, c: [-14, 6, 0], h: [-8, 12, 0], w: { p: [-0.32, 1.68, 0.04], d: [0, -0.28, 1], e: [0, 1, 0] } }] });
  up('cb_idle', { dur: 4, loop: true, hold: 'y', right: 'free', legs: 'ride', keys: [{ t: 0, h: [6, 2, 0], r: [-0.05, 1.08, 0.28], s: bowS([0.3, 1.05, 0.2], [0.2, 0.1, 1], [0.2, 0.95, 0]) }, { t: 0.5, h: [-12, 2, 0] }] });
  up('cb_shoot', { dur: 2.6, hold: 'y', legs: 'ride', keys: [{ t: 0, c: [-14, 4, 0], h: [0, 6, 0], w: { p: [-0.26, 1.0, -0.02], d: [0.1, 0.8, 0.5] }, s: bowS([0.14, 1.2, 0.4], [-0.2, -0.1, 1], [0.35, 0.9, 0]) }, { t: 0.25, w: { p: [0.1, 1.2, 0.25], d: [0, 0.02, 1], e: [0, 1, 0] }, s: bowS([0.12, 1.2, 0.44], [0, 0, 1], [0.35, 0.94, 0]) }, { t: 0.55, c: [-52, 2, 0], h: [0, 2, 0], w: { p: [-0.13, 1.5, 0.05], d: [0.26, 0, 1], e: [0, 1, 0] }, s: bowS([0.06, 1.48, 0.64], [0, 0, 1], [0.12, 1, 0]), er: [-1, 0.25, -0.4] }, { t: 0.7, w: { p: [-0.135, 1.5, 0.035], d: [0.26, 0, 1], e: [0, 1, 0] }, s: bowS([0.06, 1.48, 0.64], [0, 0, 1], [0.12, 1, 0]) }, { t: 0.735, c: [-54, 2, 0], w: { p: [-0.26, 1.5, -0.06], d: [0.3, 0, 1], e: [0, 1, 0] }, s: bowS([0.06, 1.48, 0.66], [0, 0, 1], [0.12, 1, 0.1]) }, { t: 1, c: [-14, 4, 0], h: [0, 6, 0], w: { p: [-0.26, 1.0, -0.02], d: [0.1, 0.8, 0.5] }, s: bowS([0.14, 1.2, 0.4], [-0.2, -0.1, 1], [0.35, 0.9, 0]), er: [-0.55, -0.75, -0.5] }] });
  up('cs_cheer', { dur: 1.1, loop: true, ...F, keys: [{ t: 0, c: [0, -5, 0], h: [0, -8, 0], w: { p: [-0.33, 1.78, 0.1], d: [-0.05, 0.95, 0.25] }, l: rein, er: [-1, -0.2, 0] }, { t: 0.45, w: { p: [-0.29, 1.95, 0.08], d: [0, 1, 0.15] } }] });
  // ----- empty hands: running away, gun crews, standard bearers, drummers
  up('un_idle', { dur: 4, loop: true, right: 'free', left: 'free', legs: 'stand', keys: [{ t: 0, h: [6, 3, 0], r: [-0.25, 0.8, 0.06], l: [0.245, 0.8, 0.07] }, { t: 0.5, h: [-9, 3, 0] }] });
  up('un_walk', { dur: 1.3333, loop: true, base: 'walk', right: 'swing', left: 'swing', keys: [{ t: 0 }] }); up('un_jog', { dur: 0.9333, loop: true, base: 'jog', right: 'swing', left: 'swing', keys: [{ t: 0 }] }); up('un_run', { dur: 0.6667, loop: true, base: 'run', right: 'swing', left: 'swing', keys: [{ t: 0 }] });
  up('un_flee', { dur: 1.3333, loop: true, base: 'run', right: 'swing', left: 'swing', keys: [{ t: 0, c: [0, 8, 0], h: [0, -2, 0] }, { t: 0.4, h: [34, 0, 0] }, { t: 0.7, h: [0, 0, 0] }] });
  const staff: W = { p: [-0.1, 1.08, 0.24], d: [0.02, 1, 0.1] };
  up('fl_idle', { dur: 4, loop: true, ...T, legs: 'stand', keys: [{ t: 0, c: [-3, 0, 0], h: [6, 0, 0], w: staff, g: 0.42 }, { t: 0.5, h: [-9, 0, 0], w: { ...staff, d: [0.05, 1, 0.08] } }] }); moves(up, 'fl', T, { walk: staff, jog: { ...staff, d: [0.03, 1, 0.24] }, run: { ...staff, d: [0.03, 1, 0.32] }, g: 0.42 });
  up('fl_wave', { dur: 2.2, loop: true, ...T, legs: 'stand', keys: [{ t: 0, c: [-8, -3, 0], h: [0, -8, 0], w: { p: [-0.12, 1.25, 0.26], d: [-0.4, 0.95, 0.15] }, g: 0.42 }, { t: 0.5, c: [8, -3, 0], w: { p: [-0.04, 1.28, 0.26], d: [0.4, 0.95, 0.15] } }] });
  up('cr_ram', { dur: 2.4, loop: true, ...T, legs: G, keys: [{ t: 0, c: [-46, 6, 0], h: [0, 8, 0], w: { p: [-0.32, 1.1, -0.3], d: [0.12, 0, 1] }, g: 0.7 }, { t: 0.4, c: [4, 18, 0], w: { p: [-0.14, 1.12, 0.36], d: [0.05, 0, 1] }, g: 0.4 }, { t: 0.55, w: { p: [-0.14, 1.12, 0.36], d: [0.05, 0, 1] } }] });
  up('cr_lay', { dur: 3, loop: true, right: 'free', left: 'free', legs: 'kneel', keys: [{ t: 0, c: [-10, 24, 0], h: [0, 8, 0], r: [-0.2, 1.25, 0.42], l: [0.2, 1.22, 0.44] }, { t: 0.5, r: [-0.22, 1.32, 0.4], l: [0.22, 1.15, 0.44] }] });
  up('cr_light', { dur: 1.2, left: 'free', legs: G, keys: [{ t: 0, c: [-20, 0, 0], h: [0, 4, 0], w: { p: [-0.3, 1.2, 0.1], d: [0, 0.8, 0.5] }, l: [0.26, 1.0, 0.1] }, { t: 0.4, c: [4, 14, 0], w: { p: [-0.14, 1.24, 0.56], d: [0, 0.05, 1] } }, { t: 0.6, w: { p: [-0.14, 1.22, 0.56], d: [0, 0, 1] } }, { t: 1, c: [-20, 0, 0], w: { p: [-0.3, 1.2, 0.1], d: [0, 0.8, 0.5] } }] });
  // lying down with a rifle, up on both elbows. places are given as if standing, so they sit high
  const pa: W = { p: [-0.12, 1.185, 0.74], d: [0.02, 0.015, 1], e: D }, pk0 = { c: [-13, 60, 0] as P3, h: [-4, 13, -9] as P3, g: 0.4, er: [-1, -0.55, -0.1] as P3, el: [0.45, -1, 0.25] as P3 };
  up('pr_aim', { dur: 2.6, loop: true, ...T, legs: 'prone', sway: 0.3, keys: [{ t: 0, ...pk0, w: pa }] });
  up('pr_look', { dur: 5, loop: true, ...T, legs: 'prone', sway: 0.3, keys: [{ t: 0, ...pk0, h: [10, 7, 0], w: { ...pa, p: [-0.15, 1.1, 0.72] } }, { t: 0.5, ...pk0, h: [-14, 6, 0], w: { ...pa, p: [-0.15, 1.1, 0.72] } }] });
  up('pr_fire', { dur: 0.6, ...T, legs: 'prone', keys: [{ t: 0, ...pk0, w: pa }, { t: 0.1, c: [-15, 57, 0], w: { p: [-0.125, 1.2, 0.69], d: [0.02, 0.05, 1], e: D } }, { t: 0.45, c: [-13, 60, 0], w: { ...pa, p: [-0.12, 1.187, 0.735] } }, { t: 1, ...pk0, w: pa }] });
  up('pr_bolt', { dur: 1.2, left: 'weapon', right: 'free', legs: 'prone', keys: [{ t: 0, ...pk0, w: pa, r: [-0.15, 1.16, 0.73] }, { t: 0.2, r: [-0.19, 1.22, 0.75] }, { t: 0.42, r: [-0.19, 1.23, 0.62], w: { ...pa, p: [-0.12, 1.165, 0.73], d: [0.03, 0.05, 1] } }, { t: 0.65, r: [-0.19, 1.22, 0.75] }, { t: 1, r: [-0.15, 1.16, 0.73], w: pa }] });
  // kneeling behind a machine gun, and feeding it from the side
  up('mg_hold', { dur: 3, loop: true, right: 'free', left: 'free', legs: 'kneel', keys: [{ t: 0, c: [0, 24, 0], h: [8, 6, 0], r: [-0.08, 1.2, 0.5], l: [0.08, 1.2, 0.5] }, { t: 0.5, h: [-10, 6, 0], r: [-0.08, 1.2, 0.5], l: [0.08, 1.2, 0.5] }] });
  up('mg_feed', { dur: 1.6, loop: true, right: 'free', left: 'free', legs: 'kneel', keys: [{ t: 0, c: [14, 30, 0], h: [10, 14, 0], r: [-0.02, 1.12, 0.46], l: [0.2, 1.13, 0.47] }, { t: 0.5, c: [16, 31, 0], r: [-0.05, 1.09, 0.42], l: [0.19, 1.16, 0.49] }] });
  up('mg_fire', { dur: 0.3, loop: true, right: 'free', left: 'free', legs: 'kneel', sway: 0.5, keys: [{ t: 0, c: [0, 25, 0], h: [0, 9, 0], r: [-0.08, 1.2, 0.5], l: [0.08, 1.2, 0.5] }, { t: 0.5, c: [0, 24.4, 0], r: [-0.08, 1.203, 0.488], l: [0.08, 1.203, 0.488] }] });
  up('dr_play', { dur: 0.6667, loop: true, right: 'free', left: 'free', base: 'stroll', keys: [{ t: 0, r: [-0.13, 1.12, 0.36], l: [0.13, 1.02, 0.37] }, { t: 0.5, r: [-0.13, 1.02, 0.37], l: [0.13, 1.12, 0.36] }] });
  up('hn_blow', { dur: 3, loop: true, left: 'free', legs: 'stand', keys: [{ t: 0, c: [-10, -4, 0], h: [0, -8, 0], w: { p: [-0.1, 1.6, 0.36], d: [0.1, 0.25, 1] }, l: [0.27, 0.9, 0.06] }, { t: 0.5, c: [-8, -7, 0], w: { p: [-0.1, 1.63, 0.36], d: [0.1, 0.35, 1] } }] });
}

// drops frames that can be rebuilt by interpolation, then packs everything into 16 bit integers
export function packClips(l: Baked[]) {
  const clips: Record<string, { at: number; n: number; dur: number; loop: number; up: number; stride: number }> = {}; const q: number[] = [], p: number[] = []; let at = 0;
  for (const c of l) {
    const bones = c.upper ? UPPERB : LOWER, N = c.q.length; let use = N;
    for (const fps of [6, 8, 10, 12, 15, 20, 30]) {
      const n = Math.max(3, Math.round(c.dur * fps) + 1); if (n >= N) break; let err = 0;
      for (let f = 0; f < N && err < 0.006; f++) { const x = (f / (N - 1)) * (n - 1), i = Math.min(n - 2, Math.floor(x)), t = x - i, fa = Math.round((i / (n - 1)) * (N - 1)), fb = Math.round(((i + 1) / (n - 1)) * (N - 1)); for (const b of bones) { err = Math.max(err, c.p[fa][b].clone().lerp(c.p[fb][b], t).distanceTo(c.p[f][b])); err = Math.max(err, c.q[fa][b].clone().slerp(c.q[fb][b], t).angleTo(c.q[f][b]) * 0.12); } }
      if (err < 0.006) { use = n; break; }
    }
    clips[c.name] = { at, n: use, dur: +c.dur.toFixed(4), loop: +c.loop, up: +c.upper, stride: +c.stride.toFixed(3) };
    for (let f = 0; f < use; f++) { const F = Math.round((f / (use - 1)) * (N - 1)); for (const b of bones) { const a = c.q[F][b].clone().normalize(); if (a.w < 0) a.set(-a.x, -a.y, -a.z, -a.w); q.push(...[a.x, a.y, a.z, a.w].map(v => Math.round(v * 32767))); p.push(...c.p[F][b].toArray().map(v => Math.round(v * 8000))); } at += bones.length; }
  }
  return { clips, q: new Int16Array(q), p: new Int16Array(p) };
}
