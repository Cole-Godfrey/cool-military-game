// reads the cc0 animation packs (glb) and cmu motion capture (bvh) and retargets them onto our rig.
import fs from 'node:fs';
import path from 'node:path';
import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import { B, BONES, NBONES, PARENT } from '../../src/shared/rig.ts';

const RAW = path.resolve(import.meta.dirname, '../../raw');

export interface Source {
  fps: number; frames: number; index: Record<string, number>;
  q: Quaternion[][]; p: Vector3[][];       // global, [frame][bone]
  rq: Quaternion[]; rp: Vector3[];         // reference pose, global
}

export interface Clip { n: number; fps: number; q: Quaternion[][]; p: Vector3[] } // q: global rotation from rest, p: pelvis position

// ---------- glb
interface Glb { j: any; bin: Buffer; parent: number[] }
const glbs = new Map<string, Glb>();
function loadGlb(file: string): Glb {
  let g = glbs.get(file); if (g) return g;
  const b = fs.readFileSync(file); const n = b.readUInt32LE(12); const j = JSON.parse(b.subarray(20, 20 + n).toString());
  const parent = j.nodes.map(() => -1); j.nodes.forEach((o: any, i: number) => (o.children ?? []).forEach((c: number) => (parent[c] = i)));
  g = { j, bin: b.subarray(20 + n + 8), parent }; glbs.set(file, g); return g;
}
function accessor(g: Glb, i: number) {
  const a = g.j.accessors[i], bv = g.j.bufferViews[a.bufferView]; const nc = ({ SCALAR: 1, VEC3: 3, VEC4: 4, MAT4: 16 } as any)[a.type];
  const off = (bv.byteOffset ?? 0) + (a.byteOffset ?? 0); const out = new Float32Array(a.count * nc);
  for (let k = 0; k < out.length; k++) out[k] = g.bin.readFloatLE(off + k * 4);
  return out;
}
export function glbClip(file: string, clip: string, fps = 30): Source {
  const g = loadGlb(file); const { nodes } = g.j;
  const an = g.j.animations.find((a: any) => a.name === clip || a.name.endsWith('|' + clip)); if (!an) throw new Error(`no clip ${clip}`);
  const chans = an.channels.map((c: any) => { const s = an.samplers[c.sampler]; return { node: c.target.node, path: c.target.path, t: accessor(g, s.input), v: accessor(g, s.output), step: s.interpolation === 'STEP' }; });
  const dur = Math.max(...chans.map((c: any) => c.t[c.t.length - 1])); const frames = Math.max(1, Math.round(dur * fps));
  const joints: number[] = g.j.skins[0].joints; const index = Object.fromEntries(joints.map((n, i) => [nodes[n].name, i]));
  const solve = (time: number | null) => {
    const L = nodes.map((o: any) => ({ t: new Vector3(...(o.translation ?? [0, 0, 0])), r: new Quaternion(...(o.rotation ?? [0, 0, 0, 1])), s: new Vector3(...(o.scale ?? [1, 1, 1])) }));
    if (time !== null) for (const c of chans) {
      let k = 0; while (k < c.t.length - 2 && c.t[k + 1] <= time) k++;
      const k1 = Math.min(k + 1, c.t.length - 1); const d = c.t[k1] - c.t[k]; const f = c.step || d <= 0 ? 0 : Math.min(1, Math.max(0, (time - c.t[k]) / d));
      if (c.path === 'rotation') L[c.node].r = new Quaternion().fromArray(c.v, k * 4).slerp(new Quaternion().fromArray(c.v, k1 * 4), f);
      else if (c.path === 'translation') L[c.node].t = new Vector3().fromArray(c.v, k * 3).lerp(new Vector3().fromArray(c.v, k1 * 3), f);
    }
    const M: Matrix4[] = []; const get = (i: number): Matrix4 => (M[i] ??= (() => { const m = new Matrix4().compose(L[i].t, L[i].r, L[i].s); return g.parent[i] < 0 ? m : new Matrix4().multiplyMatrices(get(g.parent[i]), m); })());
    const q: Quaternion[] = [], p: Vector3[] = [];
    for (const n of joints) { const a = new Vector3(), b = new Quaternion(), s = new Vector3(); get(n).decompose(a, b, s); q.push(b); p.push(a); }
    return { q, p };
  };
  const ibm = accessor(g, g.j.skins[0].inverseBindMatrices);
  const rq: Quaternion[] = [], rp: Vector3[] = [];
  joints.forEach((_, i) => { const m = new Matrix4().fromArray(ibm, i * 16).invert(); const a = new Vector3(), b = new Quaternion(), s = new Vector3(); m.decompose(a, b, s); rq.push(b); rp.push(a); });
  const q: Quaternion[][] = [], p: Vector3[][] = [];
  for (let f = 0; f <= frames; f++) { const s = solve((f / frames) * dur); q.push(s.q); p.push(s.p); }
  return { fps, frames: frames + 1, index, q, p, rq, rp };
}

// ---------- bvh
export async function bvhClip(id: string, fps = 30): Promise<Source> {
  const file = path.join(RAW, 'cmu/bvh', id + '.bvh');
  if (!fs.existsSync(file)) {
    const s = id.split('_')[0]; const r = await fetch(`https://raw.githubusercontent.com/una-dinosauria/cmu-mocap/master/data/${s.padStart(3, '0')}/${id}.bvh`);
    if (!r.ok) throw new Error(`${id}: ${r.status}`); fs.writeFileSync(file, await r.text());
  }
  const lines = fs.readFileSync(file, 'utf8').split('\n').map(l => l.trim());
  const names: string[] = [], par: number[] = [], off: Vector3[] = [], ch: string[][] = []; const st: number[] = []; let i = 0, end = false;
  for (; lines[i] !== 'MOTION'; i++) {
    const w = lines[i].split(/\s+/);
    if (w[0] === 'ROOT' || w[0] === 'JOINT') { names.push(w[1]); par.push(st.length ? st[st.length - 1] : -1); off.push(new Vector3()); ch.push([]); st.push(names.length - 1); end = false; }
    else if (w[0] === 'End') { end = true; st.push(-1); }
    else if (w[0] === 'OFFSET' && !end) off[st[st.length - 1]].set(+w[1], +w[2], +w[3]);
    else if (w[0] === 'CHANNELS') ch[st[st.length - 1]] = w.slice(2);
    else if (w[0] === '}') { const t = st.pop(); if (t === -1) end = false; }
  }
  const total = +lines[i + 1].split(/\s+/)[1], dt = +lines[i + 2].split(/\s+/)[2]; const data = lines.slice(i + 3, i + 3 + total).map(l => l.split(/\s+/).map(Number));
  const solve = (row: number[] | null) => {
    const q: Quaternion[] = [], p: Vector3[] = []; let c = 0;
    names.forEach((_, b) => {
      const t = off[b].clone(), r = new Quaternion();
      for (const k of ch[b]) {
        const v = row ? row[c] : 0; c++;
        if (k[1] === 'p') { if (row) t[k[0].toLowerCase() as 'x'] = v; }
        else r.multiply(new Quaternion().setFromEuler(new Euler(...(['X', 'Y', 'Z'].map(a => (a === k[0] ? (v * Math.PI) / 180 : 0)) as [number, number, number]))));
      }
      if (par[b] < 0) { q.push(r); p.push(t); } else { q.push(q[par[b]].clone().multiply(r)); p.push(t.applyQuaternion(q[par[b]]).add(p[par[b]])); }
    });
    return { q, p };
  };
  const step = Math.max(1, Math.round(1 / fps / dt)); const q: Quaternion[][] = [], p: Vector3[][] = [];
  for (let f = 1; f < total; f += step) { const s = solve(data[f]); q.push(s.q); p.push(s.p); }
  const r = solve(null); // offsets alone form the T-pose
  return { fps: 1 / dt / step, frames: q.length, index: Object.fromEntries(names.map((n, k) => [n, k])), q, p, rq: r.q, rp: r.p };
}

// ---------- retarget
type Map3 = Record<string, string>;
const UAL1: Map3 = { pelvis: 'DEF-hips', spine: 'DEF-spine.001', chest: 'DEF-spine.003', neck: 'DEF-neck', head: 'DEF-head' };
const UAL2: Map3 = { pelvis: 'pelvis', spine: 'spine_01', chest: 'spine_03', neck: 'neck_01', head: 'Head' };
const CMU: Map3 = { pelvis: 'Hips', spine: 'Spine', chest: 'Spine1', neck: 'Neck1', head: 'Head' };
for (const s of ['L', 'R']) {
  Object.assign(UAL1, { ['clav' + s]: `DEF-shoulder.${s}`, ['uarm' + s]: `DEF-upper_arm.${s}`, ['farm' + s]: `DEF-forearm.${s}`, ['hand' + s]: `DEF-hand.${s}`, ['thigh' + s]: `DEF-thigh.${s}`, ['shin' + s]: `DEF-shin.${s}`, ['foot' + s]: `DEF-foot.${s}` });
  const l = s.toLowerCase(); Object.assign(UAL2, { ['clav' + s]: `clavicle_${l}`, ['uarm' + s]: `upperarm_${l}`, ['farm' + s]: `lowerarm_${l}`, ['hand' + s]: `hand_${l}`, ['thigh' + s]: `thigh_${l}`, ['shin' + s]: `calf_${l}`, ['foot' + s]: `foot_${l}` });
  const n = s === 'L' ? 'Left' : 'Right'; Object.assign(CMU, { ['clav' + s]: n + 'Shoulder', ['uarm' + s]: n + 'Arm', ['farm' + s]: n + 'ForeArm', ['hand' + s]: n + 'Hand', ['thigh' + s]: n + 'UpLeg', ['shin' + s]: n + 'Leg', ['foot' + s]: n + 'Foot' });
}

export function retarget(src: Source, joints: Vector3[]): Clip {
  const map = src.index['pelvis'] !== undefined ? UAL2 : src.index['Hips'] !== undefined ? CMU : UAL1;
  const si = BONES.map(b => (map[b] !== undefined ? src.index[map[b]] : -1));
  BONES.forEach((b, i) => { if (map[b] && si[i] === undefined) throw new Error('missing source bone ' + map[b]); });
  const align = BONES.map(() => new Quaternion());
  const pairs: [string, string][] = [];
  for (const s of ['L', 'R']) pairs.push(['uarm' + s, 'farm' + s], ['farm' + s, 'hand' + s], ['thigh' + s, 'shin' + s], ['shin' + s, 'foot' + s]);
  for (const [a, c] of pairs) {
    const i = (B as any)[a], k = (B as any)[c];
    const mine = joints[k].clone().sub(joints[i]).normalize(), theirs = src.rp[si[k]].clone().sub(src.rp[si[i]]).normalize();
    align[i].setFromUnitVectors(mine, theirs);
  }
  for (const s of ['L', 'R']) align[(B as any)['hand' + s]].copy(align[(B as any)['farm' + s]]);
  const legM = joints[B.thighL].y - joints[B.footL].y, legS = src.rp[si[B.thighL]].distanceTo(src.rp[si[B.shinL]]) + src.rp[si[B.shinL]].distanceTo(src.rp[si[B.footL]]);
  const scale = legM / legS; const q: Quaternion[][] = [], p: Vector3[] = [];
  const hipS = src.rp[si[B.thighL]].clone().add(src.rp[si[B.thighR]]).multiplyScalar(0.5).sub(src.rp[si[B.pelvis]]);
  const hipM = joints[B.thighL].clone().add(joints[B.thighR]).multiplyScalar(0.5).sub(joints[B.pelvis]);
  // height of the source hips above its own floor in the reference pose
  // (cmu files keep the root at the origin there and floor height varies by subject, so use the lowest ankle in the clip)
  const low = Math.min(...src.p.map(f => Math.min(f[si[B.footL]].y, f[si[B.footR]].y)));
  const floor = map === CMU ? low - joints[B.footL].y / scale : src.rp[si[B.thighL]].y - joints[B.thighL].y / scale;
  for (let f = 0; f < src.frames; f++) {
    const Q = BONES.map((_, i) => (si[i] < 0 ? null : src.q[f][si[i]].clone().multiply(src.rq[si[i]].clone().invert()).multiply(align[i])));
    for (let i = 0; i < NBONES; i++) if (!Q[i]) Q[i] = (Q[PARENT[i]] ?? new Quaternion()).clone();
    const hq = src.q[f][si[B.pelvis]].clone().multiply(src.rq[si[B.pelvis]].clone().invert());
    const hip = src.p[f][si[B.pelvis]].clone().add(hipS.clone().applyQuaternion(hq));
    hip.y -= floor; hip.multiplyScalar(scale);
    q.push(Q as Quaternion[]); p.push(hip.sub(hipM.clone().applyQuaternion(Q[0]!)));
  }
  return { n: src.frames, fps: src.fps, q, p };
}

export function fk(joints: Vector3[], q: Quaternion[], p: Vector3): Vector3[] {
  const out: Vector3[] = [p.clone()];
  for (let i = 1; i < NBONES; i++) out[i] = joints[i].clone().sub(joints[PARENT[i]]).applyQuaternion(q[PARENT[i]]).add(out[PARENT[i]]);
  return out;
}
export const UAL1_FILE = path.join(RAW, 'ual1/x/Animation Library[Standard]/Godot/AnimationLibrary_Godot_Standard.glb');
export const UAL2_FILE = path.join(RAW, 'ual2/x/Universal Animation Library 2 [Standard]/Unreal-Godot/UAL2_Standard.glb');

// turns a stretch of captured walking or running into a clean loop that stays in place facing +z
export function loopOf(c: Clip, joints: Vector3[], minS: number, maxS: number, from = 0, to = c.n): Clip & { speed: number; err: number } {
  const legs = [B.thighL, B.shinL, B.thighR, B.shinR, B.uarmL, B.uarmR, B.chest], lo = Math.round(minS * c.fps), hi = Math.round(maxS * c.fps); let best = { e: 1e9, a: 0, n: lo };
  // steady heading over the stretch
  const face = (f: number) => { const v = new Vector3(0, 0, 1).applyQuaternion(c.q[f][B.pelvis]); return Math.atan2(v.x, v.z); };
  const feat = (f: number, y: number) => { const r = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -y); return legs.map(b => r.clone().multiply(c.q[f][b])); };
  for (let a = from + 2; a + lo + 3 < to; a += 1) for (let n = lo; n <= hi && a + n + 3 < to; n++) { const d = c.p[a + n].clone().sub(c.p[a]), y = Math.atan2(d.x, d.z); if (Math.hypot(d.x, d.z) < 0.2) continue; let e = Math.abs(c.p[a].y - c.p[a + n].y) * 6 + Math.abs(Math.atan2(Math.sin(face(a) - y), Math.cos(face(a) - y))) * 0.4; for (const k of [0, 3]) { const A = feat(a + k, y), Z = feat(a + n + k, y); A.forEach((q, i) => (e += q.angleTo(Z[i]) * 0.5)); } if (e < best.e) best = { e, a, n }; }
  const { a, n } = best, d = c.p[a + n].clone().sub(c.p[a]), y = Math.atan2(d.x, d.z), R = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -y), q: Quaternion[][] = [], p: Vector3[] = []; const len = Math.hypot(d.x, d.z);
  for (let f = 0; f <= n; f++) {
    const t = f / n, w = t < 0.75 ? 0 : (t - 0.75) / 0.25, s = w * w * (3 - 2 * w), g = a - n + f; // ease the tail into the frames before the start
    const at = (F: number, i: number) => R.clone().multiply(c.q[F][i]), pos = (F: number, k: number) => { const v = c.p[F].clone().sub(c.p[a]).applyQuaternion(R); v.z -= (len * (F - a)) / n; v.z += len * 0 * k; return new Vector3(v.x, c.p[F].y, v.z); };
    const src = g >= 0 ? g : a + f - n < 0 ? 0 : a + f - n; const usable = a - n >= 0; const Q = joints.map((_, i) => { const u = at(a + f, i); return s > 0 ? (usable ? u.slerp(at(src, i), s) : u.slerp(at(a, i), s * (f === n ? 1 : s))) : u; }); q.push(Q); const P = pos(a + f, 0); if (s > 0) P.lerp(usable ? pos(src, 1) : pos(a, 1), s); p.push(P);
  }
  return { n: n + 1, fps: c.fps, q, p, speed: len / (n / c.fps), err: best.e };
}
