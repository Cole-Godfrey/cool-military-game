// the rammer of a gun crew. gunners' own models bring one, but many crews are drawn from foot soldiers' models, whose hands only know a musket.
import * as THREE from 'three';
import type { Army } from './army.ts';
import type { Frame } from './frame.ts';
import type { Mats } from './props.ts';
import { Shape } from './shape.ts';

export const RAMMER = new Set(['gunner76', 'frgunner', 'britgun', 'gunner63']); // models with a rammer in their hands
const MUZZLE = new Set(['falcon', 'threelb', 'twelve17', 'sixlb', 'eightlb', 'ninelb', 'twelvelb', 'napoleon', 'rml', 'mountain']), FAR = 130;
export class Rammers {
  used = new Set<number>(); private who: number[] = []; private shape = new Shape(3); private rows: THREE.InstancedInterleavedBuffer | null = null; private geo: THREE.InstancedBufferGeometry | null = null;
  constructor(private frame: Frame, private army: Army, mats: Mats) {
    for (const u of army.units) if (u.T.kind === 'crew' && u.T.gun && MUZZLE.has(u.T.gun)) for (let i = u.first; i < u.first + u.n; i++) if (i % 3 === 0 && !RAMMER.has(army.looks[army.look[i]]?.name)) this.who.push(i);
    if (!this.who.length) return; const s = this.shape; s.use('timber', '#7d5c39', { scale: 0.6 }); s.pole([0, -0.98, 0], [0, 1.2, 0], 0.017, 0.017, 8); s.use('timber', '#5f4329', { scale: 0.4 }); s.pole([0, -1.12, 0], [0, -0.96, 0], 0.043, 0.043, 10); s.use('canvas', '#b9ab8c', { scale: 0.3 }); s.pole([0, 1.18, 0], [0, 1.42, 0], 0.05, 0.05, 10); mats.layers(s, this.used);
  }
  build(mats: Mats) {
    if (!this.who.length) return; const base = mats.geometry(this.shape), g = (this.geo = new THREE.InstancedBufferGeometry()); g.index = base.index; for (const n in base.attributes) g.setAttribute(n, base.attributes[n]); const rows = (this.rows = new THREE.InstancedInterleavedBuffer(new Float32Array(16 * this.who.length), 16)); rows.setUsage(THREE.DynamicDrawUsage); ['iA', 'iB', 'iC', 'iD'].forEach((n, i) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(rows, 4, i * 4))); g.instanceCount = 0; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    const mesh = new THREE.Mesh(g, mats.isolid), shade = new THREE.Mesh(g, mats.ishadow); mesh.frustumCulled = shade.frustumCulled = false; this.frame.scene.add(mesh); this.frame.caster.add(shade);
  }
  // lies along the hand of whoever is serving the gun, just like a musket would
  update() {
    if (!this.rows || !this.geo) return; const a = this.army, C = this.frame.cam.position, P = this.rows.array as Float32Array, J = a.bank.joints; let n = 0;
    for (const i of this.who) {
      if (!a.free[i] || a.shownAt[i] !== 1 || Math.hypot(a.x[i] - C.x, a.y[i] - C.y, a.z[i] - C.z) > FAR) continue; const M = a.bones(i), b = 19 * 12, o = n++ * 16; for (let r = 0; r < 3; r++) { const q = b + r * 4; for (let c = 0; c < 3; c++) P[o + r * 4 + c] = M[q + c]; P[o + r * 4 + 3] = M[q] * J[57] + M[q + 1] * J[58] + M[q + 2] * J[59] + M[q + 3] + (r === 0 ? a.x[i] : r === 1 ? a.y[i] : a.z[i]); } P[o + 12] = P[o + 13] = P[o + 14] = 1; P[o + 15] = 0;
    }
    this.geo.instanceCount = n; this.rows.clearUpdateRanges(); this.rows.addUpdateRange(0, n * 16); this.rows.needsUpdate = n > 0;
  }
}
