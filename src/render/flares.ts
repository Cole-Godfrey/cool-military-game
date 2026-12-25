// parachute flares over a night battle. the one that burns lights the field, so every shadow turns as it drifts down.
// before the fight the first one hangs still, so there is light to set up by. then each burns out and the next is lit.
import * as THREE from 'three';
import type { Frame } from './frame.ts';
import { type Fx, K } from './fx.ts';
import { HEAD } from './glsl.ts';

const BURN = 36, DARK = 1.4, HIGH = 96, SINK = 1.35, LAMP = [2.15, 1.95, 1.5], SMOKE = [1.5, 1.4, 1.25];
const VS = `${HEAD} in vec3 position, normal; uniform mat4 uVP; uniform vec4 uAt; out float vY; void main(){ vY = -normal.y; gl_Position = uVP * vec4(position + uAt.xyz, 1.); }`;
const FS = `${HEAD} in float vY; uniform vec4 uAt; layout(location = 0) out vec4 o; void main(){ o = vec4(vec3(1.5, 1.35, 1.05) * uAt.w * (.18 + .82 * smoothstep(-1., .3, gl_FrontFacing ? vY : 1.)), 1.); }`; // silk, lit from below
const GLOW_VS = `${HEAD} in vec2 position; uniform mat4 uVP; uniform vec4 uAt; uniform vec3 uCam; uniform float uSize; out vec2 vQ; void main(){ vec3 f = normalize(uAt.xyz - uCam), r = normalize(cross(f, vec3(0., 1., 0.))), u = cross(r, f); vQ = position; gl_Position = uVP * vec4(uAt.xyz + (r * position.x + u * position.y) * uSize, 1.); }`;
const GLOW_FS = `${HEAD} in vec2 vQ; uniform vec4 uAt; layout(location = 0) out vec4 o; void main(){ float r = length(vQ); if (r > 1.) discard; float c = smoothstep(.062, .03, r) * 130. + pow(1. - r, 7.) * 2.6 + pow(1. - r, 2.5) * .16; o = vec4(vec3(1., .93, .78) * c * uAt.w, 0.); }`;

export class Flares {
  fight = false; private t = 0; private sway = 0; private puffs = 0; private at = new THREE.Vector4(); private sun: THREE.Vector3; private ground: THREE.Vector3; private bounce: number[]; private sky: number[]; private seen: THREE.Object3D[] = [];
  constructor(private frame: Frame, private fx: Fx, private y0: number, private over: [number, number][]) {
    const sh = frame.shared, S = sh.uSh.value as THREE.Vector3[]; this.sun = sh.uSunCol.value; this.ground = sh.uGroundCol.value; const sky = [0, 1, 2].map(i => S[0].getComponent(i) + S[1].getComponent(i)), sy = sh.uSunDir.value.y; this.bounce = [0, 1, 2].map(i => this.ground.getComponent(i) / (this.sun.getComponent(i) * sy * 0.8 + sky[i])); this.sky = sky;
    const raw = (o: THREE.ShaderMaterialParameters) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, uniforms: { ...sh, uAt: { value: this.at }, uSize: { value: 11 } }, ...o }), dome = new THREE.SphereGeometry(1.9, 14, 5, 0, 6.2832, 0, 1.45); dome.scale(1, 0.75, 1); dome.translate(0, 4.6, 0);
    const chute = new THREE.Mesh(dome, raw({ vertexShader: VS, fragmentShader: FS })), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 1, -1, -1, 1, 1, 1], 2)); g.setIndex([0, 1, 2, 2, 1, 3]); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    const glow = new THREE.Mesh(g, raw({ vertexShader: GLOW_VS, fragmentShader: GLOW_FS, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor })); glow.renderOrder = 10; this.seen = [chute, glow]; for (const m of this.seen) m.frustumCulled = false; frame.scene.add(chute); frame.clear.add(glow);
    Object.assign(frame.grade, { sat: 0.74, contrast: 1.1 }); const flat = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); flat.needsUpdate = true; sh.uHill.value = flat; this.update(0);
  }
  reset() { this.t = 0; this.puffs = 0; }
  update(dt: number) {
    if (this.fight) this.t += dt; this.sway += dt; const n = Math.floor(this.t / (BURN + DARK)), b = this.t - n * (BURN + DARK), [ox, oz] = this.over[n % this.over.length], sh = this.frame.shared, w = sh.uWind.value as THREE.Vector3, s = this.sway;
    const lit = (n ? Math.min(1, b / 0.35) : 1) * Math.max(0, Math.min(1, (BURN - b) / 5)), flick = 1 + 0.05 * Math.sin(s * 31) * Math.sin(s * 13.7) + 0.04 * Math.sin(s * 5.3), k = lit * lit * (3 - 2 * lit) * flick, drift = b * w.z * 2.2;
    const x = ox + w.x * drift + Math.sin(s * 1.5) * 1.6, z = oz + w.y * drift + Math.sin(s * 1.27 + 2) * 1.6, y = this.y0 + HIGH - b * SINK; this.at.set(x, y, z, k); for (const m of this.seen) m.visible = k > 0.002;
    const d = (sh.uSunDir.value as THREE.Vector3).set(x, HIGH - b * SINK, z).normalize(); this.sun.set(LAMP[0] * k, LAMP[1] * k, LAMP[2] * k); (sh.uFlare.value as THREE.Vector4).set(x, y, z, (y - this.y0) ** 2); this.ground.set(...([0, 1, 2].map(i => this.bounce[i] * (this.sun.getComponent(i) * d.y * 0.7 + this.sky[i])) as [number, number, number]));
    if (dt > 0 && k > 0.2 && (this.puffs += dt * 5) > 1) { this.puffs %= 1; const r = () => this.fx.r() - 0.5; this.fx.add(K.smoke, x + r(), y + 6.5 + r(), z + r(), r() * 0.4, 0.5, r() * 0.4, 13 + r() * 5, 0.7, 5.5, SMOKE, 0.2); }
  }
}
