// turns the cc0 makehuman base mesh into a rigged male body with closed fists.
import fs from 'node:fs';
import path from 'node:path';
import { Quaternion, Vector3 } from 'three';
import { B, BONES, type BoneName } from '../../src/shared/rig.ts';

const RAW = path.resolve(import.meta.dirname, '../../raw/makehuman');

export interface Human {
  pos: Float32Array;      // xyz per vertex, metres, feet at y=0, facing +z
  uv: Float32Array;       // uv per corner
  tris: Uint32Array;      // vertex index per corner
  bi: Uint8Array;         // 4 bone indices per vertex
  bw: Float32Array;       // 4 weights per vertex
  joints: Vector3[];      // rest joint position per bone
  region: Uint8Array;     // strongest bone per vertex
  eyes: { c: Vector3; r: number }[];
  grip: Record<'L' | 'R', { axis: Vector3; along: Vector3 }>; // fist tunnel towards the thumb, and wrist to knuckles
}

type Mix = Record<string, number>;

function parseObj() {
  const txt = fs.readFileSync(path.join(RAW, 'base/base.obj'), 'utf8').split('\n');
  const v: number[] = [], vt: number[] = [];
  const groups: Record<string, { v: number[]; t: number[] }[]> = {};
  let cur = '';
  for (const l of txt) {
    if (l.startsWith('v ')) { const p = l.split(/\s+/); v.push(+p[1], +p[2], +p[3]); }
    else if (l.startsWith('vt ')) { const p = l.split(/\s+/); vt.push(+p[1], +p[2]); }
    else if (l.startsWith('g ')) { cur = l.slice(2).trim(); groups[cur] ??= []; }
    else if (l.startsWith('f ')) {
      const p = l.trim().split(/\s+/).slice(1).map(s => s.split('/'));
      groups[cur].push({ v: p.map(a => +a[0] - 1), t: p.map(a => +(a[1] || 1) - 1) });
    }
  }
  return { v: new Float64Array(v), vt: new Float64Array(vt), groups };
}

function loadTarget(name: string) {
  const out: [number, number, number, number][] = [];
  for (const l of fs.readFileSync(path.join(RAW, 'targets', name + '.target'), 'utf8').split('\n')) {
    if (!l || l[0] === '#') continue;
    const p = l.trim().split(/\s+/); out.push([+p[0], +p[1], +p[2], +p[3]]);
  }
  return out;
}

// default rig bone -> our bone
function mapBone(n: string): BoneName {
  const side = n.endsWith('.L') ? 'L' : n.endsWith('.R') ? 'R' : '';
  const b = n.replace(/\.[LR]$/, '');
  if (/^(finger|metacarpal|wrist)/.test(b)) return ('hand' + side) as BoneName;
  if (/^lowerarm/.test(b)) return ('farm' + side) as BoneName;
  if (/^upperarm/.test(b)) return ('uarm' + side) as BoneName;
  if (/^(shoulder|clavicle)/.test(b)) return ('clav' + side) as BoneName;
  if (/^(toe|foot)/.test(b)) return ('foot' + side) as BoneName;
  if (/^lowerleg/.test(b)) return ('shin' + side) as BoneName;
  if (/^upperleg/.test(b)) return ('thigh' + side) as BoneName;
  if (/^(pelvis|root|spine05)/.test(b)) return 'pelvis';
  if (/^(spine04|spine03)/.test(b)) return 'spine';
  if (/^(spine0[12]|breast)/.test(b)) return 'chest';
  if (/^neck/.test(b)) return 'neck';
  return 'head';
}

let cache: ReturnType<typeof parseObj> | null = null;

export function loadHuman(face: 'caucasian' | 'african' | 'asian' = 'caucasian', muscle = 0.45): Human {
  const obj = (cache ??= parseObj());
  const v = Float64Array.from(obj.v);
  // all faces share one skeleton, so the ethnic target only shapes the head and hands off at the neck
  const base: Mix = { 'universal-male-young-averagemuscle-averageweight': 1 - muscle, 'universal-male-young-maxmuscle-averageweight': muscle, 'caucasian-male-young': 1 };
  const bodyV = Float64Array.from(v);
  for (const [n, w] of Object.entries(base)) for (const [i, x, y, z] of loadTarget(n)) { bodyV[i * 3] += x * w; bodyV[i * 3 + 1] += y * w; bodyV[i * 3 + 2] += z * w; }

  const skel = JSON.parse(fs.readFileSync(path.join(RAW, 'rigs/default.mhskel'), 'utf8'));
  const jointOf = (src: Float64Array, id: string) => {
    const l: number[] = skel.joints[id]; const p = new Vector3();
    for (const i of l) p.add(new Vector3(src[i * 3], src[i * 3 + 1], src[i * 3 + 2]));
    return p.divideScalar(l.length);
  };
  const verts = bodyV;
  if (face !== 'caucasian') {
    const cau = new Float64Array(v.length), oth = new Float64Array(v.length);
    for (const [i, x, y, z] of loadTarget('caucasian-male-young')) { cau[i * 3] = x; cau[i * 3 + 1] = y; cau[i * 3 + 2] = z; }
    for (const [i, x, y, z] of loadTarget(face + '-male-young')) { oth[i * 3] = x; oth[i * 3 + 1] = y; oth[i * 3 + 2] = z; }
    const hc = jointOf(bodyV, 'head____head');
    // anchor both morphs at the head joint so only the shape changes
    const other = Float64Array.from(bodyV); for (let i = 0; i < v.length; i++) other[i] += oth[i] - cau[i];
    const ho = jointOf(other, 'head____head');
    for (let i = 0; i < v.length / 3; i++) {
      const w = Math.min(1, Math.max(0, (bodyV[i * 3 + 1] - (hc.y - 0.55)) / 0.5));
      if (Math.abs(bodyV[i * 3]) > 1.6 || w === 0) continue;
      const d = [ho.x - hc.x, ho.y - hc.y, ho.z - hc.z];
      for (let k = 0; k < 3; k++) verts[i * 3 + k] += w * (other[i * 3 + k] - d[k] - bodyV[i * 3 + k]);
    }
  }

  // --- close the hands: rotate finger bones, blended with the original rig weights
  const grip = {} as Human['grip'];
  const W: Record<string, [number, number][]> = JSON.parse(fs.readFileSync(path.join(RAW, 'rigs/default_weights.mhw'), 'utf8')).weights;
  const N = v.length / 3;
  for (const s of ['L', 'R']) {
    const J = (b: string, e = 'head') => jointOf(verts, `${b}.${s}____${e}`);
    const wrist = J('wrist'), idx = J('finger2-1'), pin = J('finger5-1'), mid = J('finger3-1');
    const along = mid.clone().sub(wrist).normalize();
    const across = idx.clone().sub(pin).normalize(); grip[s as 'L' | 'R'] = { axis: across.clone().addScaledVector(along, -across.dot(along)).normalize(), along: along.clone() };
    // normal pointing out of the palm
    const palm = new Vector3().crossVectors(along, across).normalize(); if (s === 'R') palm.negate();
    const bones: { name: string; q: Quaternion; o: Vector3; parent: number }[] = [];
    const add = (name: string, axis: Vector3, deg: number, parent: number) => { bones.push({ name, q: new Quaternion().setFromAxisAngle(axis, deg * Math.PI / 180), o: J(name), parent }); return bones.length - 1; };
    for (let f = 2; f <= 5; f++) {
      const a = J(`finger${f}-1`), b = J(`finger${f}-3`, 'tail');
      const dir = b.clone().sub(a).normalize();
      const ax = new Vector3().crossVectors(dir, palm).normalize();
      let p = add(`finger${f}-1`, ax, [0, 0, 66, 69, 72, 75][f], -1);
      p = add(`finger${f}-2`, ax, [0, 0, 74, 74, 76, 78][f], p);
      add(`finger${f}-3`, ax, 56, p);
    }
    // the thumb is led over the closed fingers: where its joints end up, in decimetres from the middle knuckle (to the fingertips, to the index, out of the palm)
    const side = grip[s as 'L' | 'R'].axis, k0 = J('finger3-1'), goals = [[-0.66, 0.35, 0.32], [-0.4, 0.29, 0.58], [-0.13, 0.16, 0.6]].map(([x, y, z]) => k0.clone().addScaledVector(along, x).addScaledVector(side, y).addScaledVector(palm, z));
    const rest = [J('finger1-1'), J('finger1-2'), J('finger1-3'), J('finger1-3', 'tail')], at = rest[0].clone(), turn = new Quaternion(); let last = -1;
    for (let i = 0; i < 3; i++) { const d = rest[i + 1].clone().sub(rest[i]), l = d.length(), was = turn.clone(), to = goals[i].clone().sub(at).normalize(); turn.premultiply(new Quaternion().setFromUnitVectors(d.applyQuaternion(turn).normalize(), to)); at.addScaledVector(to, l); bones.push({ name: `finger1-${i + 1}`, q: was.invert().multiply(turn), o: rest[i].clone(), parent: last }); last = bones.length - 1; }
    // world transform per finger bone
    const X = bones.map(() => ({ q: new Quaternion(), t: new Vector3() }));
    bones.forEach((b, i) => {
      const pq = b.parent < 0 ? new Quaternion() : X[b.parent].q, pt = b.parent < 0 ? new Vector3() : X[b.parent].t;
      X[i].q.copy(pq).multiply(b.q);
      const o = b.o.clone().applyQuaternion(pq).add(pt);
      X[i].t.copy(o).sub(b.o.clone().applyQuaternion(X[i].q));
    });
    const acc = new Float64Array(N * 3), aw = new Float64Array(N);
    bones.forEach((b, i) => {
      for (const [vi, w] of W[`${b.name}.${s}`] ?? []) {
        const q = new Vector3(verts[vi * 3], verts[vi * 3 + 1], verts[vi * 3 + 2]).applyQuaternion(X[i].q).add(X[i].t);
        acc[vi * 3] += q.x * w; acc[vi * 3 + 1] += q.y * w; acc[vi * 3 + 2] += q.z * w; aw[vi] += w;
      }
    });
    for (let i = 0; i < N; i++) if (aw[i] > 0) { const w = Math.min(1, aw[i]); for (let k = 0; k < 3; k++) verts[i * 3 + k] = verts[i * 3 + k] * (1 - w) + (acc[i * 3 + k] / aw[i]) * w; }
  }

  // --- to metres, feet on the ground
  const faces = obj.groups['body'];
  let minY = Infinity; for (const f of faces) for (const i of f.v) minY = Math.min(minY, verts[i * 3 + 1]);
  const S = 0.1;
  const toM = (p: Vector3) => new Vector3(p.x * S, (p.y - minY) * S, p.z * S);

  // --- weights onto our bones
  const ww = Array.from({ length: N }, () => new Map<number, number>());
  for (const [n, list] of Object.entries(W)) { const b = B[mapBone(n)]; for (const [i, w] of list) ww[i].set(b, (ww[i].get(b) ?? 0) + w); }

  const used = new Map<number, number>(); const order: number[] = [];
  const tris: number[] = [], uv: number[] = [];
  const idx = (i: number) => { let k = used.get(i); if (k === undefined) { k = order.length; used.set(i, k); order.push(i); } return k; };
  for (const f of faces) for (const t of f.v.length === 4 ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 2]]) for (const k of t) {
    tris.push(idx(f.v[k])); uv.push(obj.vt[f.t[k] * 2], obj.vt[f.t[k] * 2 + 1]);
  }
  const M = order.length;
  const pos = new Float32Array(M * 3), bi = new Uint8Array(M * 4), bw = new Float32Array(M * 4), region = new Uint8Array(M);
  order.forEach((o, i) => {
    pos[i * 3] = verts[o * 3] * S; pos[i * 3 + 1] = (verts[o * 3 + 1] - minY) * S; pos[i * 3 + 2] = verts[o * 3 + 2] * S;
    const l = [...ww[o]].sort((a, b) => b[1] - a[1]).slice(0, 4); const sum = l.reduce((a, b) => a + b[1], 0) || 1;
    l.forEach(([b, w], k) => { bi[i * 4 + k] = b; bw[i * 4 + k] = w / sum; }); region[i] = l[0]?.[0] ?? 0;
  });

  const H = (b: string, e = 'head') => toM(jointOf(verts, `${b}____${e}`));
  const joints: Vector3[] = BONES.map(() => new Vector3());
  const set = (b: BoneName, p: Vector3) => joints[B[b]].copy(p);
  const hipL = H('upperleg01.L'), hipR = H('upperleg01.R');
  set('pelvis', new Vector3().addVectors(hipL, hipR).multiplyScalar(0.5).add(new Vector3(0, 0.03, 0)));
  set('spine', H('spine04')); set('chest', H('spine02')); set('neck', H('neck01')); set('head', H('head'));
  for (const s of ['L', 'R'] as const) {
    set(`clav${s}`, H(`clavicle.${s}`)); set(`uarm${s}`, H(`upperarm01.${s}`)); set(`farm${s}`, H(`lowerarm01.${s}`)); set(`hand${s}`, H(`wrist.${s}`));
    set(`thigh${s}`, H(`upperleg01.${s}`)); set(`shin${s}`, H(`lowerleg01.${s}`)); set(`foot${s}`, H(`foot.${s}`));
  }
  // grip centre: middle of the closed fist
  for (const [s, b] of [['R', 'weapon'], ['L', 'off']] as const) {
    const a = H(`finger3-1.${s}`), w = H(`wrist.${s}`);
    const i2 = H(`finger2-1.${s}`), p5 = H(`finger5-1.${s}`);
    const al = a.clone().sub(w).normalize(), ac = i2.clone().sub(p5).normalize();
    const pn = new Vector3().crossVectors(al, ac).normalize(); if (s === 'R') pn.negate();
    joints[B[b]].copy(a).addScaledVector(pn, 0.0255).addScaledVector(al, -0.015);
  }
  set('extra', H('spine02'));

  const eyes = ['l', 'r'].map(s => {
    const f = obj.groups[`helper-${s}-eye`]; const c = new Vector3(); const seen = new Set<number>(); for (const q of f) for (const i of q.v) seen.add(i);
    for (const i of seen) c.add(new Vector3(verts[i * 3], verts[i * 3 + 1], verts[i * 3 + 2])); c.divideScalar(seen.size);
    let r = 0; for (const i of seen) r += c.distanceTo(new Vector3(verts[i * 3], verts[i * 3 + 1], verts[i * 3 + 2])); r /= seen.size;
    return { c: toM(c), r: r * S };
  });
  return { pos, uv: new Float32Array(uv), tris: new Uint32Array(tris), bi, bw, joints, region, eyes, grip };
}

if (process.argv[1]?.endsWith('human.ts')) {
  const h = loadHuman('caucasian');
  let mx = 0; for (let i = 1; i < h.pos.length; i += 3) mx = Math.max(mx, h.pos[i]);
  console.log('verts', h.pos.length / 3, 'tris', h.tris.length / 3, 'height', mx.toFixed(3));
  BONES.forEach((b, i) => console.log(b.padEnd(8), h.joints[i].toArray().map(x => x.toFixed(3)).join(' ')));
  console.log('eyes', h.eyes.map(e => e.c.toArray().map(x => x.toFixed(3)) + ' r' + e.r.toFixed(4)));
}
