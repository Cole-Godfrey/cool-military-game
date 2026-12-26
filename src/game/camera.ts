// the camera: a point on the ground to look at, plus how far away and from which side.
import type * as THREE from 'three';

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v)), wrap = (a: number) => a - 6.283185307 * Math.floor(a / 6.283185307 + 0.5);
export interface View { x: number; z: number; yaw: number; pitch: number; dist: number; lift?: number }
// where the camera stands for a view, and how high the point it looks at is
export function eye(v: View, height: (x: number, z: number) => number): [x: number, y: number, z: number, aim: number] { const cp = Math.cos(v.pitch), aim = height(v.x, v.z) + 1.1 + (v.lift ?? 0), x = v.x - Math.sin(v.yaw) * cp * v.dist, z = v.z - Math.cos(v.yaw) * cp * v.dist; return [x, Math.max(aim + Math.sin(v.pitch) * v.dist, height(x, z) + 1.15), z, aim]; }
export interface Lens { tx: number; ty: number } // half the open part of the picture, as tangents
// how far off centre a point would be in a view: 1 is the edge of the open part. behind the camera gives null
export function project(v: View, e: [number, number, number, number], p: [number, number, number], l: Lens): [across: number, up: number, depth: number] | null {
  const s = Math.sin(v.yaw), c = Math.cos(v.yaw), k = Math.atan2(e[1] - e[3], Math.cos(v.pitch) * v.dist), cp = Math.cos(k), sp = Math.sin(k), dx = p[0] - e[0], dy = p[1] - e[1], dz = p[2] - e[2], fwd = dx * s + dz * c, depth = fwd * cp - dy * sp; if (depth < 0.5) return null;
  return [(dz * s - dx * c) / depth / l.tx, (fwd * sp + dy * cp) / depth / l.ty, depth];
}
export class Rig {
  want: Required<View> = { x: 0, z: 0, yaw: 0, pitch: 0.5, dist: 60, lift: 0 }; now: Required<View> = { ...this.want }; stiff = 9; private gy = 0; free = 0; private shake = 0; private t = 0; private still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  raise = 0; private up = 0; roof: ((x: number, z: number) => number) | null = null; // raise: tilted down by this much more to see over something. roof: height the camera has to keep above buildings
  constructor(private cam: THREE.PerspectiveCamera, private height: (x: number, z: number) => number, private limit: number) {}
  set(v: Partial<View>, snap = false) { Object.assign(this.want, v); this.want.dist = clamp(this.want.dist, 3.5, 330); this.want.pitch = clamp(this.want.pitch, 0.03, 1.45); this.want.x = clamp(this.want.x, -this.limit, this.limit); this.want.z = clamp(this.want.z, -this.limit, this.limit); if (snap) { this.now = { ...this.want }; this.gy = this.height(this.now.x, this.now.z); } }
  // move over the ground, in screen terms
  pan(right: number, fwd: number) { const s = Math.sin(this.want.yaw), c = Math.cos(this.want.yaw); this.set({ x: this.want.x - right * c + fwd * s, z: this.want.z + right * s + fwd * c }); }
  turn(dyaw: number, dpitch: number) { this.set({ yaw: this.want.yaw + dyaw, pitch: this.want.pitch + dpitch }); }
  zoom(k: number, at?: [number, number]) { const d0 = this.want.dist, d1 = clamp(d0 * k, 3.5, 330); if (at) { const q = 1 - d1 / d0; this.set({ x: this.want.x + (at[0] - this.want.x) * q, z: this.want.z + (at[1] - this.want.z) * q }); } this.set({ dist: d1 }); }
  update(dt: number, stiff = this.stiff) {
    const k = 1 - Math.exp(-dt * stiff), n = this.now, w = this.want; n.x += (w.x - n.x) * k; n.z += (w.z - n.z) * k; n.yaw += wrap(w.yaw - n.yaw) * k; n.pitch += (w.pitch - n.pitch) * k; n.dist += (w.dist - n.dist) * k; n.lift += (w.lift - n.lift) * k; this.up += (this.raise - this.up) * (1 - Math.exp(-dt * (this.raise > this.up ? 4 : 1.3)));
    const g = this.height(n.x, n.z); this.gy += (g - this.gy) * (1 - Math.exp(-dt * 5)); const c = this.cam, tilt = Math.min(1.45, n.pitch + this.up), cp = Math.cos(tilt), up = 1.1 + n.lift, X = n.x - Math.sin(n.yaw) * cp * n.dist, Z = n.z - Math.cos(n.yaw) * cp * n.dist; let Y = this.gy + up + Math.sin(tilt) * n.dist; const floor = Math.max(this.height(X, Z) + 1.15, this.roof?.(X, Z) ?? -1e9); if (Y < floor) Y = floor; c.position.set(X, Y, Z); c.lookAt(n.x, this.gy + up, n.z);
    if (this.shake > 0.0002) { this.t += dt; const a = this.shake, t = this.t; c.rotateX(Math.sin(t * 61) * a); c.rotateY(Math.sin(t * 47 + 1) * a * 0.6); c.rotateZ(Math.sin(t * 39 + 2) * a * 0.5); this.shake *= Math.exp(-dt * 6.5); }
  }
  // the ground jumps a little when something blows up nearby
  jolt(x: number, z: number, size: number) { if (!this.still) this.shake = Math.min(0.013, this.shake + (size * 0.04) / (9 + Math.hypot(x - this.cam.position.x, z - this.cam.position.z, this.cam.position.y - this.gy))); }
}
