// what gun crews have in their hands: rammers, matches, charges, shells.
import * as THREE from 'three';
import { GUNS } from '../game/guns.ts';
import { B } from '../shared/rig.ts';
import { family } from '../sim/crew.ts';
import type { Army } from './army.ts';
import { HOLD } from './drill.ts';
import type { Frame } from './frame.ts';
import type { Mats } from './props.ts';
import { Shape } from './shape.ts';

// guns fired with a burning match, before friction tubes came in
export const MATCH = new Set(['falcon', 'threelb', 'twelve17', 'sixlb', 'eightlb', 'ninelb', 'twelvelb']);
const FAR = 140, STAFF = new Set<number>([HOLD.rammer, HOLD.match]);
const make: Record<number, (s: Shape) => void> = {
  [HOLD.rammer]: s => { s.use('timber', '#7d5c39', { scale: 0.6 }); s.pole([0, -0.98, 0], [0, 1.2, 0], 0.017, 0.017, 8); s.use('timber', '#5f4329', { scale: 0.4 }); s.pole([0, -1.12, 0], [0, -0.96, 0], 0.043, 0.043, 10); s.use('canvas', '#b9ab8c', { scale: 0.3 }); s.pole([0, 1.18, 0], [0, 1.42, 0], 0.05, 0.05, 10); },
  [HOLD.match]: s => { s.use('timber', '#6d4d31', { scale: 0.5 }); s.pole([0, -0.55, 0], [0, 0.5, 0], 0.014, 0.012, 7); s.use('iron', '#3b3834', { metal: 0.7 }); s.pole([0, 0.5, 0], [0.05, 0.62, 0], 0.008, 0.008, 5); s.pole([0, 0.5, 0], [-0.05, 0.62, 0], 0.008, 0.008, 5); s.use('sack', '#b7a883'); for (let i = 0; i < 5; i++) s.pole([0.018 * (i & 1 ? 1 : -1), 0.12 + i * 0.07, 0.016], [0.018 * (i & 1 ? -1 : 1), 0.19 + i * 0.07, 0.016], 0.007, 0.007, 4, false); s.pole([-0.01, 0.47, 0.014], [0.05, 0.63, 0.004], 0.007, 0.007, 5); s.use('paint', '#ff7a2a'); s.pole([0.05, 0.625, 0.004], [0.055, 0.645, 0.004], 0.009, 0.006, 6); },
  [HOLD.bag]: s => { s.use('sack', '#d3c8ae', { scale: 0.4 }); s.at([-0.13, 0, 0], [0, 0, -Math.PI / 2], () => s.lathe([[0, 0], [0.05, 0.005], [0.062, 0.04], [0.06, 0.2], [0.03, 0.235], [0.036, 0.26], [0, 0.262]], 10, { crease: 0.4 })); },
  [HOLD.ball]: s => { s.use('iron', '#2b2927', { metal: 0.7 }); s.at([0, -0.055, 0], 0, () => s.lathe([[0, 0], [0.04, 0.016], [0.056, 0.055], [0.04, 0.095], [0, 0.112]], 12, { crease: 0.2 })); },
  [HOLD.shell]: s => { s.along([0, 0, -0.32], [0, 0, 0.36], () => { s.use('iron', '#a8823c', { metal: 0.95, rough: 0.6 }); s.lathe([[0, 0], [0.047, 0], [0.047, 0.012], [0.042, 0.02], [0.042, 0.36], [0.036, 0.4]], 12, { crease: 0.6 }); s.use('paint', '#4a4b43', { rough: 0.8 }); s.lathe([[0.036, 0.39], [0.036, 0.5], [0.026, 0.6], [0.008, 0.68], [0, 0.68]], 12, { crease: 0.4 }); }); },
  [HOLD.bomb]: s => { s.use('paint', '#5a5f3e'); s.at([0, -0.12, 0], 0, () => s.lathe([[0.012, 0], [0.012, 0.07], [0.029, 0.1], [0.03, 0.16], [0.012, 0.23], [0, 0.24]], 9, { crease: 0.4 })); for (let i = 0; i < 4; i++) s.at([0, -0.12, 0], (i * Math.PI) / 2, () => s.box(0.003, 0.05, 0.03, { z: 0.015 })); },
  [HOLD.pot]: s => { s.use('iron', '#2e2b28', { metal: 0.5, rough: 1.1 }); s.at([0, -0.1, 0], 0, () => s.lathe([[0, 0], [0.07, 0.02], [0.1, 0.08], [0.09, 0.14], [0.04, 0.18], [0.03, 0.21], [0, 0.21]], 10, { crease: 0.3 })); s.use('sack', '#b9a67c'); s.pole([0, 0.1, 0], [0.03, 0.19, 0], 0.008, 0.008, 4, false); },
  [HOLD.bolt]: s => { s.use('timber', '#b9a27a', { scale: 0.4 }); s.pole([0, 0, -0.34], [0, 0, 0.3], 0.012, 0.011, 7); s.use('iron', '#3f3c38', { metal: 0.8 }); s.pole([0, 0, 0.29], [0, 0, 0.4], 0.017, 0.002, 6); s.use('sack', '#8a5a3a'); for (let i = 0; i < 3; i++) s.at([0, 0, -0.26], [0, 0, (i * 2 * Math.PI) / 3], () => s.box(0.002, 0.045, 0.12, { y: 0.01 })); },
};
interface Kind { k: number; shape: Shape; rows: THREE.InstancedInterleavedBuffer; geo: THREE.InstancedBufferGeometry; n: number }
export class Tools {
  used = new Set<number>(); private men: number[] = []; private kinds: Kind[] = []; private byHold: (Kind | null)[] = [];
  constructor(private frame: Frame, private army: Army, mats: Mats) {
    const need = new Set<number>(), H = HOLD; for (const u of army.units) { if (!u.T.gun) continue; const f = family(GUNS[u.T.gun]); if (f === 'nest') continue; for (let i = u.first; i < u.first + u.n; i++) this.men.push(i); for (const k of f === 'muzzle' ? [H.rammer, H.bag, H.ball, ...(MATCH.has(u.T.gun) ? [H.match] : [])] : f === 'breech' ? [H.shell] : f === 'tube' ? [H.bomb] : f === 'haul' ? [H.pot] : [H.bolt]) need.add(k); }
    for (const k of need) { const s = new Shape(3 + k); make[k](s); mats.layers(s, this.used); this.kinds.push({ k, shape: s, rows: null!, geo: null!, n: 0 }); }
  }
  build(mats: Mats) {
    for (const K of this.kinds) {
      const base = mats.geometry(K.shape), g = (K.geo = new THREE.InstancedBufferGeometry()); g.index = base.index; for (const n in base.attributes) g.setAttribute(n, base.attributes[n]); const rows = (K.rows = new THREE.InstancedInterleavedBuffer(new Float32Array(16 * this.men.length), 16)); rows.setUsage(THREE.DynamicDrawUsage); ['iA', 'iB', 'iC', 'iD'].forEach((n, i) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(rows, 4, i * 4))); g.instanceCount = 0; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
      const mesh = new THREE.Mesh(g, mats.isolid), shade = new THREE.Mesh(g, mats.ishadow); mesh.frustumCulled = shade.frustumCulled = false; this.frame.scene.add(mesh); this.frame.caster.add(shade); this.byHold[K.k] = K;
    }
  }
  // staffs lie in the right hand like any weapon, everything else is carried between both hands
  update() {
    if (!this.byHold.length) return; const a = this.army, C = this.frame.cam.position, J = a.bank.joints; for (const K of this.kinds) K.n = 0;
    for (const i of this.men) {
      const h = a.hold[i], K = h ? this.byHold[h] : null; if (!K || a.shownAt[i] !== 1 || Math.hypot(a.x[i] - C.x, a.y[i] - C.y, a.z[i] - C.z) > FAR) continue; const M = a.bones(i), P = K.rows.array as Float32Array, o = K.n++ * 16, X = [a.x[i], a.y[i], a.z[i]], at = (b: number, r: number) => { const q = b * 12 + r * 4; return M[q] * J[b * 3] + M[q + 1] * J[b * 3 + 1] + M[q + 2] * J[b * 3 + 2] + M[q + 3] + X[r]; };
      if (STAFF.has(h)) for (let r = 0; r < 3; r++) { const q = B.weapon * 12 + r * 4; for (let c = 0; c < 3; c++) P[o + r * 4 + c] = M[q + c]; P[o + r * 4 + 3] = at(B.weapon, r); }
      else { const q = B.chest * 12, fx = M[q + 2], fz = M[q + 10], l = Math.hypot(fx, fz) || 1, sn = fx / l, cs = fz / l, w = (r: number) => (at(B.handR, r) + at(B.handL, r)) / 2; P[o] = cs; P[o + 1] = 0; P[o + 2] = sn; P[o + 3] = w(0) + sn * 0.07; P[o + 4] = 0; P[o + 5] = 1; P[o + 6] = 0; P[o + 7] = w(1) + 0.02; P[o + 8] = -sn; P[o + 9] = 0; P[o + 10] = cs; P[o + 11] = w(2) + cs * 0.07; }
      P[o + 12] = P[o + 13] = P[o + 14] = 1; P[o + 15] = 0;
    }
    for (const K of this.kinds) { K.geo.instanceCount = K.n; K.rows.clearUpdateRanges(); if (K.n) { K.rows.addUpdateRange(0, K.n * 16); K.rows.needsUpdate = true; } }
  }
}
