// Writes a contact sheet of posed meshes for dev/strip.html
import fs from 'node:fs';
import { Quaternion, Vector3 } from 'three';
import { NBONES } from '../../src/shared/rig.ts';
import { pack } from '../../src/shared/pack.ts';
import { fk, type Clip } from './mocap.ts';

export interface SkinMesh { pos: Float32Array; tris: Uint32Array; bi: Uint8Array; bw: Float32Array; col?: Uint8Array }

export function pose(m: SkinMesh, joints: Vector3[], q: Quaternion[], p: Vector3) {
  const J = fk(joints, q, p); const out = new Float32Array(m.pos.length); const v = new Vector3(), a = new Vector3();
  for (let i = 0; i < m.pos.length / 3; i++) {
    a.set(0, 0, 0);
    for (let k = 0; k < 4; k++) { const w = m.bw[i * 4 + k]; if (!w) continue; const b = m.bi[i * 4 + k]; v.set(m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2]).sub(joints[b]).applyQuaternion(q[b]).add(J[b]); a.addScaledVector(v, w); }
    out[i * 3] = a.x; out[i * 3 + 1] = a.y; out[i * 3 + 2] = a.z;
  }
  return out;
}

export function writeStrip(file: string, mesh: SkinMesh, joints: Vector3[], clips: { name: string; clip: Clip }[], cols = 8) {
  const cells = clips.length * cols; const n = mesh.pos.length; const pos = new Float32Array(n * cells);
  clips.forEach(({ clip }, r) => { for (let c = 0; c < cols; c++) { const f = Math.min(clip.n - 1, Math.round((c / cols) * clip.n)); const p = clip.p[f].clone(); const o = pose(mesh, joints, clip.q[f], new Vector3(0, p.y, 0)); pos.set(o, (r * cols + c) * n); } });
  void NBONES;
  fs.writeFileSync(file, pack({ cols, rows: clips.length, names: clips.map(c => c.name) }, { pos, tris: mesh.tris, col: mesh.col ?? new Uint8Array(n).fill(190) }));
}
