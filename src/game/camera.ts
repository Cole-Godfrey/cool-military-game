// the camera: a point on the ground to look at, plus how far away and from which side.
import type * as THREE from 'three';

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v)), wrap = (a: number) => a - 6.283185307 * Math.floor(a / 6.283185307 + 0.5);
export interface View { x: number; z: number; yaw: number; pitch: number; dist: number; lift?: number }
export class Rig {
  want: Required<View> = { x: 0, z: 0, yaw: 0, pitch: 0.5, dist: 60, lift: 0 }; now: Required<View> = { ...this.want }; stiff = 9; private gy = 0; free = 0;
  constructor(private cam: THREE.PerspectiveCamera, private height: (x: number, z: number) => number, private limit: number) {}
  set(v: Partial<View>, snap = false) { Object.assign(this.want, v); this.want.dist = clamp(this.want.dist, 3.5, 330); this.want.pitch = clamp(this.want.pitch, 0.03, 1.45); this.want.x = clamp(this.want.x, -this.limit, this.limit); this.want.z = clamp(this.want.z, -this.limit, this.limit); if (snap) { this.now = { ...this.want }; this.gy = this.height(this.now.x, this.now.z); } }
  // move over the ground, in screen terms
  pan(right: number, fwd: number) { const s = Math.sin(this.want.yaw), c = Math.cos(this.want.yaw); this.set({ x: this.want.x - right * c + fwd * s, z: this.want.z + right * s + fwd * c }); }
  turn(dyaw: number, dpitch: number) { this.set({ yaw: this.want.yaw + dyaw, pitch: this.want.pitch + dpitch }); }
  zoom(k: number, at?: [number, number]) { const d0 = this.want.dist, d1 = clamp(d0 * k, 3.5, 330); if (at) { const q = 1 - d1 / d0; this.set({ x: this.want.x + (at[0] - this.want.x) * q, z: this.want.z + (at[1] - this.want.z) * q }); } this.set({ dist: d1 }); }
  update(dt: number, stiff = this.stiff) {
    const k = 1 - Math.exp(-dt * stiff), n = this.now, w = this.want; n.x += (w.x - n.x) * k; n.z += (w.z - n.z) * k; n.yaw += wrap(w.yaw - n.yaw) * k; n.pitch += (w.pitch - n.pitch) * k; n.dist += (w.dist - n.dist) * k; n.lift += (w.lift - n.lift) * k;
    const g = this.height(n.x, n.z); this.gy += (g - this.gy) * (1 - Math.exp(-dt * 5)); const c = this.cam, cp = Math.cos(n.pitch), up = 1.1 + n.lift, X = n.x - Math.sin(n.yaw) * cp * n.dist, Z = n.z - Math.cos(n.yaw) * cp * n.dist; let Y = this.gy + up + Math.sin(n.pitch) * n.dist; const floor = this.height(X, Z) + 1.15; if (Y < floor) Y = floor; c.position.set(X, Y, Z); c.lookAt(n.x, this.gy + up, n.z);
  }
}
