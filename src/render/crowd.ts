// draws thousands of animated figures. a pose pass writes bone matrices into a texture once per frame,
// then every detail level and shadow map reads from it.
import * as THREE from 'three';
import { unpackz } from '../shared/pack.ts';
import type { RawLod } from './decode.worker.ts';
import { HEAD, LIGHT, LIGHT_UNIFORMS, NOISE } from './glsl.ts';

export const MAXB = 24;            // bone slots per figure
const PER_ROW = 14, PW = PER_ROW * MAXB * 3, ITEX = 8, IW = 256; // texels per instance in the instance sheet

export interface ClipInfo { at: number; n: number; dur: number; loop: number; up: number; stride: number }
export class AnimBank {
  tex: THREE.DataTexture; clips: Record<string, ClipInfo>; joints: Float32Array;
  static async load(url: string) { return new AnimBank(await unpackz<{ clips: Record<string, ClipInfo> }>(await (await fetch(url)).arrayBuffer())); }
  constructor({ meta, a }: { meta: { clips: Record<string, ClipInfo> }; a: Record<string, any> }) {
    this.clips = meta.clips; this.joints = a.joints; const n = a.q.length / 4, W = 1024, H = Math.ceil((n * 2) / W), d = new Float32Array(W * H * 4);
    for (let i = 0; i < n; i++) { const o = i * 8; for (let k = 0; k < 4; k++) d[o + k] = a.q[i * 4 + k] / 32767; for (let k = 0; k < 3; k++) d[o + 4 + k] = a.p[i * 3 + k] / 8000; }
    this.tex = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, THREE.FloatType); this.tex.needsUpdate = true;
  }
}

// clip position is packed as start + frame * bones, so one float pair (base, frame) picks a pose
const SAMPLE = `
struct X { vec4 q; vec3 p; };
vec4 tx(sampler2D t, int i){ return texelFetch(t, ivec2(i & 1023, i >> 10), 0); }
X at(sampler2D t, vec2 c, int nb, int s){ float f = floor(c.y), k = c.y - f; int a = (int(c.x) + int(f) * nb + s) * 2, b = a + nb * 2; vec4 qa = tx(t, a), pa = tx(t, a + 1); if (k < .001) return X(qa, pa.xyz); vec4 qb = tx(t, b), pb = tx(t, b + 1); if (dot(qa, qb) < 0.) qb = -qb; return X(normalize(mix(qa, qb, k)), mix(pa.xyz, pb.xyz, k)); }
X mixX(X a, X b, float k){ if (dot(a.q, b.q) < 0.) b.q = -b.q; return X(normalize(mix(a.q, b.q, k)), mix(a.p, b.p, k)); }
X two(sampler2D t, vec4 c, float k, int nb, int s){ X a = at(t, c.xy, nb, s); if (k < .999) { X b = at(t, c.zw, nb, s); a = mixX(b, a, k); } return a; }
vec4 qmul(vec4 a, vec4 b){ return vec4(a.w * b.xyz + b.w * a.xyz + cross(a.xyz, b.xyz), a.w * b.w - dot(a.xyz, b.xyz)); }
vec3 qrot(vec4 q, vec3 v){ return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
vec4 qax(vec3 a, float r){ return vec4(a * sin(r * .5), cos(r * .5)); }
mat3 qmat(vec4 q){ vec3 x = q.xyz * 2., a = q.xyz * x.x, b = q.xyz * x.y, c = q.xyz * x.z, w = q.w * x; return mat3(1. - b.y - c.z, a.y + w.z, a.z - w.y, a.y - w.z, 1. - a.x - c.z, b.z + w.x, a.z + w.y, b.z - w.x, 1. - a.x - b.y); }
`;
const INST = `uniform sampler2D uInst; vec4 inst(int i, int k){ int j = i * ${ITEX} + k; return texelFetch(uInst, ivec2(j % ${IW * ITEX}, j / ${IW * ITEX}), 0); }`;

const POSE_VS = `${HEAD}
uniform float uH; ${INST}
flat out int vI; out vec2 vP;
void main(){ int i = gl_InstanceID; vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1); vI = i; vP = vec2(c.x * ${MAXB * 3}., c.y); vec2 px = vec2(float(i % ${PER_ROW}) * ${MAXB * 3}. + c.x * ${MAXB * 3}., float(i / ${PER_ROW}) + c.y); gl_Position = vec4(px / vec2(${PW}., uH) * 2. - 1., 0., 1.); }`;

// 7 lower bones and 15 upper bones live in separate clips
const HUMAN_FS = `${HEAD}
flat in int vI; in vec2 vP; layout(location = 0) out vec4 o; ${INST}
uniform sampler2D uAnim, uMount; uniform vec3 uJ[${MAXB}], uMJ; uniform int uMN, uMS;
${SAMPLE}
const int LO[22] = int[22](0, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, -1, 1, 2, 3, 4, 5, 6, -1, -1, -1);
const int UP[22] = int[22](-1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, -1, -1, -1, -1, -1, -1, 12, 13, 14);
void main(){
  int x = int(vP.x), b = x / 3, r = x - b * 3; if (b >= 22) { o = vec4(0.); return; }
  vec4 t1 = inst(vI, 1), t2 = inst(vI, 2), t3 = inst(vI, 3), t4 = inst(vI, 4), t5 = inst(vI, 5); // lower clips, upper clips, (blendL, blendU, hip yaw, aim), (lean pitch, lean roll, scale, jolt), mount clips
  X pel = two(uAnim, t1, t3.x, 7, 0); vec4 hy = qax(vec3(0., 1., 0.), t3.z); vec3 pp = qrot(hy, pel.p); X m;
  if (LO[b] >= 0) { if (b == 0) m = pel; else m = two(uAnim, t1, t3.x, 7, LO[b]); m.q = qmul(hy, m.q); m.p = qrot(hy, m.p); }
  else { m = two(uAnim, t2, t3.y, 15, UP[b]); vec3 piv = vec3(0., .1, 0.); float ap = t3.w * (b == 1 ? .4 : (b == 3 || b == 4) ? .7 : 1.); vec4 aq = qmul(qax(vec3(1., 0., 0.), -ap), qax(normalize(vec3(-1., .35, .3)), t4.w * (b == 1 ? .4 : 1.))); m.q = qmul(aq, m.q); m.p = qrot(aq, m.p - piv) + piv + pp; }
  mat3 M = qmat(m.q); vec3 tr = m.p - M * uJ[b];
  if (t5.x >= 0.) { // riding: carry the figure on the saddle bone
    X s = two(uMount, t5, t4.y, uMN, uMS); mat3 S = qmat(s.q); tr = S * tr + s.p; M = S * M;
    vec4 lq = qax(vec3(1., 0., 0.), t4.x); mat3 L = qmat(lq); tr = L * tr; M = L * M;
  } else { vec4 lq = qmul(qax(vec3(1., 0., 0.), t4.x), qax(vec3(0., 0., 1.), t4.y)); mat3 L = qmat(lq); tr = L * tr; M = L * M; }
  M *= t4.z; tr *= t4.z; o = vec4(M[0][r], M[1][r], M[2][r], tr[r]);
}`;
const BEAST_FS = `${HEAD}
flat in int vI; in vec2 vP; layout(location = 0) out vec4 o; ${INST}
uniform sampler2D uAnim; uniform vec3 uJ[${MAXB}]; uniform int uN;
${SAMPLE}
void main(){ int x = int(vP.x), b = x / 3, r = x - b * 3; if (b >= uN) { o = vec4(0.); return; } vec4 t1 = inst(vI, 1), t3 = inst(vI, 3), t4 = inst(vI, 4); X m = two(uAnim, t1, t3.x, uN, b); mat3 M = qmat(m.q); vec3 tr = m.p - M * uJ[b]; mat3 L = qmat(qmul(qax(vec3(1., 0., 0.), t4.x), qax(vec3(0., 0., 1.), t4.y))); tr = L * tr * t4.z; M = L * M * t4.z; o = vec4(M[0][r], M[1][r], M[2][r], tr[r]); }`;

// one sheet of figures sharing a skeleton
export class PoseSheet {
  inst: Float32Array; instTex: THREE.DataTexture; target: THREE.WebGLRenderTarget; count = 0; private mat: THREE.RawShaderMaterial; private scene = new THREE.Scene(); private cam = new THREE.Camera(); private geo = new THREE.InstancedBufferGeometry(); private rows: number;
  constructor(public max: number, bank: AnimBank, public bones: number, mount?: { bank: AnimBank; bones: number; saddle: number }) {
    this.rows = Math.ceil(max / PER_ROW); const ih = Math.ceil(max / IW); this.inst = new Float32Array(IW * ITEX * ih * 4); this.instTex = new THREE.DataTexture(this.inst, IW * ITEX, ih, THREE.RGBAFormat, THREE.FloatType);
    this.target = new THREE.WebGLRenderTarget(PW, this.rows, { type: THREE.FloatType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false, generateMipmaps: false });
    const j = Array.from({ length: MAXB }, (_, i) => new THREE.Vector3().fromArray(bank.joints, Math.min(i, bank.joints.length / 3 - 1) * 3)); const human = bones === 22;
    this.mat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: POSE_VS, fragmentShader: human ? HUMAN_FS : BEAST_FS, depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: { uInst: { value: this.instTex }, uAnim: { value: bank.tex }, uJ: { value: j }, uH: { value: this.rows }, uN: { value: bones }, uMount: { value: mount?.bank.tex ?? bank.tex }, uMN: { value: mount?.bones ?? 1 }, uMS: { value: mount?.saddle ?? 0 }, uMJ: { value: new THREE.Vector3() } } });
    this.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3)); this.geo.setIndex([0, 1, 2, 2, 1, 3]); const m = new THREE.Mesh(this.geo, this.mat); m.frustumCulled = false; this.scene.add(m);
  }
  render(r: THREE.WebGLRenderer) {
    if (!this.count) return; this.instTex.needsUpdate = true; this.geo.instanceCount = this.count; const old = r.getRenderTarget(), ac = r.autoClear; r.autoClear = false; r.setRenderTarget(this.target); r.render(this.scene, this.cam); r.setRenderTarget(old); r.autoClear = ac;
  }
}
export const STRIDE = ITEX * 4;

export interface LodMesh { geo: THREE.BufferGeometry; tris: number; map: THREE.Texture; nrm: THREE.Texture }
let desks: Worker[] = [], turn = 0, asked = 0; const open = new Map<number, [ok: (v: { meta: any; lods: RawLod[] }) => void, no: (e: Error) => void]>();
function decode(url: string): Promise<{ meta: any; lods: RawLod[] }> {
  if (!desks.length) desks = Array.from({ length: Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 4) >> 1)) }, () => { const w = new Worker(new URL('./decode.worker.ts', import.meta.url), { type: 'module' }); w.onmessage = e => { const { id, error, meta, lods } = e.data, f = open.get(id)!; open.delete(id); if (error) f[1](new Error(error)); else f[0]({ meta, lods }); }; w.onerror = e => { for (const f of open.values()) f[1](new Error(e.message || 'worker')); open.clear(); }; return w; });
  return new Promise((ok, no) => { const id = ++asked; open.set(id, [ok, no]); desks[turn++ % desks.length].postMessage({ id, url: new URL(url, location.href).href }); });
}
// once a texture or a mesh is on the graphics card, the page does not need its own copy
export const once = <T extends THREE.Texture>(t: T): T => { t.onUpdate = () => { (t.image as any).data = null; }; return t; };
const forget = (b: THREE.BufferAttribute) => { b.onUpload(function (this: any) { this.array = null; }); return b; };
export async function loadModel(url: string, aniso = 4): Promise<{ meta: any; lods: LodMesh[] }> {
  const { meta, lods } = await decode(url); return { meta, lods: lods.map(l => {
    const tex = (d: Uint8Array, srgb: boolean) => { const t = new THREE.DataTexture(d, l.size, l.size, THREE.RGBAFormat); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; return once(t); };
    const g = new THREE.BufferGeometry(); g.setAttribute('position', forget(new THREE.BufferAttribute(l.pos, 3))); g.setAttribute('uv', forget(new THREE.BufferAttribute(l.uv, 2, true))); g.setAttribute('bi', forget(new THREE.BufferAttribute(l.bi, 4))); g.setAttribute('bw', forget(new THREE.BufferAttribute(l.bw, 4, true))); g.setAttribute('vis', forget(new THREE.BufferAttribute(l.vis, 1))); g.setIndex(new THREE.BufferAttribute(l.idx, 1)); return { geo: g, tris: l.tris, map: tex(l.colour, true), nrm: tex(l.normal, false) }; }) };
}

// ---------- drawing
const SKIN_VS = (inf: number, depth: boolean) => `${HEAD}
in vec3 position; in vec2 uv; in vec4 bi, bw; in float vis; in float aI;
uniform mat4 uVP; uniform sampler2D uPose, uDead; ${INST}
${depth ? '' : 'out vec2 vUv; out vec3 vW; out mat3 vN; flat out vec4 vT; out float vH; flat out float vHeld;'}
bool dead; vec4 px(int c, int r){ return dead ? texelFetch(uDead, ivec2(c, r), 0) : texelFetch(uPose, ivec2(c, r), 0); } // the fallen keep their bones in a second sheet
void main(){
  int i = int(aI); dead = aI < 0.; if (dead) i = -i - 1; vec4 t0 = inst(i, 0), t6 = inst(i, 6); int v = int(vis + .5), mask = int(t6.y);
  if (v > 0 && ((mask >> v) & 1) == 0) { gl_Position = vec4(2., 2., 2., 1.); return; }
  int cx = (i % ${PER_ROW}) * ${MAXB * 3}, cy = i / ${PER_ROW}; vec4 A = vec4(0.), B = vec4(0.), C = vec4(0.);
  for (int k = 0; k < ${inf}; k++) { float w = bw[k]; if (w <= 0.) break; int c = cx + int(bi[k] + .5) * 3; A += px(c, cy) * w; B += px(c + 1, cy) * w; C += px(c + 2, cy) * w; }
  float tw = A.w * 0. + bw.x + ${inf > 1 ? 'bw.y' : '0.'}${inf > 2 ? ' + bw.z + bw.w' : ''}; vec4 p4 = vec4(position, 1.); vec3 p = vec3(dot(A, p4), dot(B, p4), dot(C, p4)) / tw; float s = sin(t0.w), c = cos(t0.w); vec3 w = vec3(p.x * c + p.z * s, p.y, p.z * c - p.x * s) + t0.xyz;
  ${depth ? '' : `mat3 S = transpose(mat3(A.xyz, B.xyz, C.xyz)); vN = mat3(c, 0., -s, 0., 1., 0., s, 0., c) * S; vUv = uv; vW = w; vT = t6; vH = position.y; vHeld = float(int(bi.x + .5) == 19);`}
  gl_Position = uVP * vec4(w, 1.);
}`;
const DEPTH_FS = `${HEAD} out vec4 o; void main(){ o = vec4(1.); }`;
const SKIN_FS = (beast: boolean) => `${HEAD}
in vec2 vUv; in vec3 vW; in mat3 vN; flat in vec4 vT; in float vH; flat in float vHeld; layout(location = 0) out vec4 o; uniform sampler2D uMap, uNrm; uniform vec4 uDirt; ${LIGHT_UNIFORMS} ${LIGHT} ${NOISE}
void main(){
  vec4 a = texture(uMap, vUv${beast ? '' : ', -1.2 * vHeld'}), m = texture(uNrm, vUv); vec2 f = m.xy * 4. - 2.; float g = dot(f, f), k = sqrt(max(1. - g * .25, 0.)); vec3 n = normalize(vN * vec3(f.x * k, 1. - g * .5, f.y * k));
  float metal = clamp(1. - a.a * 2., 0., 1.), tint = clamp(a.a * 2. - 1., 0., 1.); int pk = int(vT.x); vec3 tc = vec3(float(pk >> 16 & 255), float(pk >> 8 & 255), float(pk & 255)) / 255.; vec3 alb = a.rgb * mix(vec3(1.), tc * 2., tint);${beast ? ' int p2 = int(vT.w); vec3 dc = vec3(float(p2 >> 16 & 255), float(p2 >> 8 & 255), float(p2 & 255)) / 255.; alb *= mix(vec3(1.), dc * 2., metal); metal = 0.;' : ''}
  float seed = vT.z, nz = vnoise(vUv * 150. + seed * 13.) * .4 + vnoise(vUv * 55. + seed * 31.) * .6; float mud = uDirt.a * smoothstep(.6, .06, vH + (nz - .5) * .42); alb = mix(alb, uDirt.rgb, mud * .8); metal *= 1. - mud; float rough = mix(m.a, .95, mud);
  vec3 v = normalize(uCam - vW); if (!gl_FrontFacing) n = -n;${beast ? '' : ' if (vHeld > .5) n = normalize(mix(n, normalize(v + vec3(sin(seed * 40.) * .4, .3 + .3 * sin(seed * 71.), cos(seed * 40.) * .4)), smoothstep(2.5, 9., distance(uCam, vW)) * .92)); /* a blade a few pixels wide gets one tone, or it flickers between its two faces */'} float sh = sunShadow(vW, n, gl_FragCoord.xy); float ca = crowdAO(vW, vH); vec3 c = shade(alb, n, v, clamp(rough, .1, 1.), metal, m.b * ca, mix(sh, sh * ca, .5)); o = vec4(fogged(c, vW), 1.);
}`;

export interface Shared { [k: string]: THREE.IUniform }
export class Batch { // one mesh at one detail level
  attr: THREE.InstancedBufferAttribute; geo: THREE.InstancedBufferGeometry; mesh: THREE.Mesh; n = 0;
  constructor(src: LodMesh, sheet: PoseSheet, cap: number, inf: number, shared: Shared, depth: boolean, beast = false, dead: THREE.Texture | null = null) {
    const g = (this.geo = new THREE.InstancedBufferGeometry()); g.index = src.geo.index; for (const k in src.geo.attributes) g.setAttribute(k, src.geo.attributes[k]); this.attr = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1); this.attr.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aI', this.attr); g.instanceCount = 0; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 3); // three wants one for sorting, and by then the corners are gone
    const mat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: SKIN_VS(inf, depth), fragmentShader: depth ? DEPTH_FS : SKIN_FS(beast), side: THREE.DoubleSide, colorWrite: !depth, uniforms: { ...shared, uPose: { value: sheet.target.texture }, uDead: { value: dead ?? sheet.target.texture }, uInst: { value: sheet.instTex }, uMap: { value: src.map }, uNrm: { value: src.nrm } } }); this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false; this.mesh.visible = false;
  }
  begin() { this.n = 0; }
  add(i: number) { if (this.n < this.attr.array.length) this.attr.array[this.n++] = i; }
  end() { this.geo.instanceCount = this.n; this.mesh.visible = this.n > 0; if (this.n) { this.attr.clearUpdateRanges(); this.attr.addUpdateRange(0, this.n); this.attr.needsUpdate = true; } }
}
