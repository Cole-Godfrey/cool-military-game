// what is in the air: fires and their smoke, rain, snow, ash, drifting dust and mist. it all moves by formula on the gpu.
import * as THREE from 'three';
import type { Field } from '../world/field.ts';
import type { Frame } from './frame.ts';
import { type Fx, PART_FS } from './fx.ts';
import { GROUND, HEAD, LIGHT, LIGHT_UNIFORMS } from './glsl.ts';

const raw = (o: THREE.ShaderMaterialParameters) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, side: THREE.DoubleSide, ...o }), over = { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor } as const, big = new THREE.Sphere(new THREE.Vector3(), 1e5);
const OUT = 'out vec2 vQ; out vec4 vD; flat out vec4 vE; out vec3 vW; out float vZ;';
// kinds: 0 flame, 1 black smoke, 2 camp smoke, 3 smouldering
const FIRE_VS = `${HEAD} in vec2 position; in vec4 aE, aF; uniform mat4 uVP; uniform float uClock; uniform vec3 uRight, uUp, uWind; ${OUT}
void main(){ int k = int(aF.x + .5); float c = uClock / aF.z + aF.w, f = fract(c), t = f * aF.z, S = aE.w, s, al, kind = 0.; vec3 r = fract(sin(vec3(91.7, 47.3, 13.1) * aF.y + floor(c) * vec3(3.1, 7.7, 1.3)) * 43758.5), p = aE.xyz, col;
  if (k == 0) { p += vec3(r.x - .5, 0., r.y - .5) * S * 1.5; p.y += t * (1.3 + r.z * 1.5) * sqrt(S); p.xz += uWind.xy * uWind.z * t; s = S * mix(.6, .1, f) * (.6 + r.z * .7); al = .42 * smoothstep(0., .18, f) * (1. - f); col = mix(vec3(1., .5, .15), vec3(1., .22, .04), f); kind = 6.; }
  else { p += vec3(r.x - .5, .4, r.y - .5) * S * 1.3; p.y += ((k == 1 ? .95 : .55) * t + (k == 1 ? 6. : 2.4) * (1. - exp(-.4 * t))) * max(1., S * .42); p.xz += uWind.xy * uWind.z * (t * 1.5 + t * t * .035) + vec2(sin(t * .5 + r.x * 6.), cos(t * .43 + r.y * 6.)) * f * S * 1.3; s = S * mix(k == 1 ? .8 : .5, k == 1 ? 4.6 : 3.4, pow(f, .8)) * (.7 + r.z * .6); al = (k == 1 ? .6 : k == 2 ? .17 : .2) * smoothstep(0., k == 1 ? .035 : .07, f) * pow(1. - f, 1.4); col = vec3(k == 1 ? mix(.045, .13, f) : k == 2 ? .55 : .26); kind = k == 1 ? 7. : 0.; }
  float ro = aF.y * 6.28 + t * (r.x - .5) * .5; vec2 q = mat2(cos(ro), sin(ro), -sin(ro), cos(ro)) * position; vQ = position; vW = p + (uRight * q.x + uUp * q.y) * s; vD = vec4(col, al); vE = vec4(kind, aF.y, f, ro); vZ = s; gl_Position = uVP * vec4(vW, 1.); }`;
// wide soft sheets that blow over the ground around the camera
const DRIFT_VS = `${HEAD} in vec2 position; in vec4 aS; uniform mat4 uVP; uniform float uClock; uniform vec3 uRight, uUp, uWind, uFwd, uCol; uniform vec4 uDrift; ${LIGHT_UNIFORMS} ${GROUND} ${OUT}
void main(){ const float B = 300.; vec2 at = uCam.xz + uFwd.xz * 90., o = aS.xy * B + uWind.xy * uWind.z * uClock * uDrift.x * (.7 + aS.z * .6), c = mod(o - at, B) - B * .5; vec2 g = c + at; float e = 1. - smoothstep(B * .3, B * .5, length(c)), s = uDrift.y * (.6 + aS.w * .8), f = fract(aS.z * 9.7 + uClock * .013); vec3 p = vec3(g.x, groundH(g) + s * uDrift.z, g.y); vec2 q = position * vec2(1.7, .62); vQ = position; vW = p + (uRight * q.x + uUp * q.y) * s; vD = vec4(uCol, uDrift.w * e * (.5 + .5 * sin(f * 6.28))); vE = vec4(1., aS.z, f, 0.); vZ = s; gl_Position = uVP * vec4(vW, 1.); }`;
// falling things in a box that travels with the camera
const FALL_VS = `${HEAD} in vec2 position; in vec4 aS; uniform mat4 uVP; uniform float uClock; uniform vec3 uWind; uniform vec4 uBox, uFall; ${LIGHT_UNIFORMS} ${LIGHT} out vec2 vQ; out vec4 vC; flat out float vT;
void main(){ vec3 B = uBox.xyx, v = vec3(uWind.x * uWind.z * uFall.y, -uFall.x, uWind.y * uWind.z * uFall.y); float n = aS.w; vec3 o = aS.xyz * B + v * uClock * (.8 + n * .4); if (uFall.w > .5) o.xz += vec2(sin(uClock * (.6 + n) + n * 40.), cos(uClock * (.5 + n * .8) + n * 70.)) * .6; vec3 p = mod(o - uCam, B) - B * .5 + uCam; float d = distance(p, uCam), R = uBox.x * .5; vec3 w; float a = (uFall.w > 1.5 ? smoothstep(3., 10., d) : smoothstep(.6, 3., d)) * (1. - smoothstep(R * .7, R, d));
  if (uFall.w < .5) { vec3 dir = normalize(v), side = normalize(cross(dir, p - uCam)); float wd = max(.0045, d * .00055); a *= .0045 / wd * 1.2; w = p + dir * position.y * uFall.z + side * position.x * wd; } else { float s = uFall.z * (.6 + n * .8), m = max(s, d * .00105); a *= min(1., s / m * 1.25); vec3 r = normalize(cross(vec3(0., 1., 0.), p - uCam)), u = normalize(cross(p - uCam, r)); w = p + (r * position.x + u * position.y) * m; }
  vQ = position; vT = uFall.w; vC = vec4(uFall.w > 1.5 ? (fract(n * 53.) < .12 ? vec3(3., .7, .12) : vec3(.05)) : skyLight(vec3(0., 1., 0.)) * .85 + uSunCol * .22, a); gl_Position = uVP * vec4(w, 1.); }`;
const FALL_FS = `${HEAD} in vec2 vQ; in vec4 vC; flat in float vT; layout(location = 0) out vec4 o; void main(){ float a = vC.a * (vT < .5 ? (1. - abs(vQ.x)) * (1. - vQ.y * vQ.y) * .55 : smoothstep(1., .25, length(vQ)) * .9); o = vec4(vC.rgb * a, a); }`;

export class Air {
  private u = { uClock: { value: 0 } };
  constructor(frame: Frame, fx: Fx, field: Field, height: (x: number, z: number) => number, o: { weather?: string; sky: string; snow: boolean; quality: number }) {
    let s = 91; const R = () => { s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9) | 0; return ((s ^ (s >>> 13)) >>> 0) / 4294967296; }, quad = (): THREE.InstancedBufferGeometry => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 1, -1, -1, 1, 1, 1], 2)); g.setIndex([0, 1, 2, 2, 1, 3]); g.boundingSphere = big; return g; }, U = { ...frame.shared, ...fx.U, ...this.u }, put = (g: THREE.InstancedBufferGeometry, m: THREE.RawShaderMaterial, to: THREE.Scene, n: number) => { g.instanceCount = n; const e = new THREE.Mesh(g, m); e.frustumCulled = false; e.renderOrder = 9; to.add(e); };
    // fires
    const E: number[] = [], F: number[] = [], burn = (x: number, z: number, y: number, S: number, kind: 'fire' | 'camp' | 'smoulder') => { const add = (n: number, k: number, life: number, S2 = S, dy = 0) => { for (let i = 0; i < n; i++) { E.push(x, y + dy, z, S2); F.push(k, R() * 100, life * (0.8 + R() * 0.4), R()); } }; if (kind === 'fire') { const far = S > 4; add(26, 0, 0.75); add(far ? 90 : 38, 1, far ? 34 : 17); } else if (kind === 'camp') { add(9, 0, 0.6, S, 0.12); add(12, 2, 9); } else add(14, 3, 14); };
    for (const p of field.props) if (p.kind === 'campfire') burn(p.x, p.z, height(p.x, p.z), 0.42, 'camp'); else if (p.kind === 'fire') burn(p.x, p.z, height(p.x, p.z) + 1.2, 1.7 * p.s, 'fire');
    if (o.weather === 'ash') for (const h of field.houses) if (h.style === 'ruin' && R() < 0.45) burn(h.at[0], h.at[1], height(...h.at) + 1, 1.3, 'smoulder');
    if (E.length) { const g = quad(); g.setAttribute('aE', new THREE.InstancedBufferAttribute(new Float32Array(E), 4)); g.setAttribute('aF', new THREE.InstancedBufferAttribute(new Float32Array(F), 4)); put(g, raw({ vertexShader: FIRE_VS, fragmentShader: PART_FS, uniforms: U, depthTest: false, ...over }), frame.fx, E.length / 4); }
    const seeds = (n: number) => { const g = quad(), a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = R(); g.setAttribute('aS', new THREE.InstancedBufferAttribute(a, 4)); return g; };
    // dust sheets and mist: speed, size, height, strength
    const mist = /mist|fog/.test(o.sky), drift = o.weather === 'dust' ? [5, 9, 0.3, 0.085] : mist ? [1.2, 17, 0.22, 0.13] : null;
    if (drift) { const n = Math.round((mist ? 60 : 44) * o.quality); put(seeds(n), raw({ vertexShader: DRIFT_VS, fragmentShader: PART_FS, uniforms: { ...U, uDrift: { value: new THREE.Vector4(...drift) }, uCol: { value: mist ? new THREE.Vector3(0.62, 0.65, 0.68) : new THREE.Vector3(...fx.dust) } }, depthTest: false, ...over }), frame.fx, n); }
    const fall = (n: number, box: [number, number], f: [number, number, number, number]) => { n = Math.round(n * o.quality); put(seeds(n), raw({ vertexShader: FALL_VS, fragmentShader: FALL_FS, uniforms: { ...U, uBox: { value: new THREE.Vector4(box[0], box[1], 0, 0) }, uFall: { value: new THREE.Vector4(...f) } }, ...over }), frame.clear, n); };
    if (o.weather === 'rain') { fall(3600, [46, 26], [12.5, 6, 0.42, 0]); fall(3000, [120, 50], [12.5, 6, 0.8, 0]); } else if (o.weather === 'snow') { fall(4200, [44, 26], [1.5, 3.4, 0.022, 1]); fall(5200, [150, 64], [1.7, 3.8, 0.034, 1]); } else if (o.weather === 'ash') fall(900, [70, 36], [0.5, 1.6, 0.018, 2]);
  }
  update(clock: number) { this.u.uClock.value = clock; }
}
