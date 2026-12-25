// distance field of the human body plus nearest-surface lookups for skin colour and weights.
import fs from 'node:fs';
import path from 'node:path';
import { BufferAttribute, BufferGeometry, Vector3 } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import sharp from 'sharp';
import { loadHuman, type Human } from './human.ts';
import type { Sdf } from './sdf.ts';

const CACHE = path.resolve(import.meta.dirname, '../../raw/cache');
export type Face = 'caucasian' | 'african' | 'asian';

export interface Grid { o: [number, number, number]; h: number; n: [number, number, number]; d: Float32Array }
export interface Skin { w: number; h: number; px: Uint8Array }
export interface BodyField {
  human: Human;
  skinD: Sdf;                 // true body surface
  clothD: Sdf;                // body with small hollows filled, for clothes and plate
  nearest: (x: number, y: number, z: number, out: Near) => void;
}
export interface Near { u: number; v: number; bi: number[]; bw: number[]; dist: number }

export function sampler(g: Grid): Sdf {
  const { o, h, n, d } = g, [nx, ny, nz] = n, sy = nx, sz = nx * ny;
  return (x, y, z) => {
    let fx = (x - o[0]) / h, fy = (y - o[1]) / h, fz = (z - o[2]) / h, out = 0;
    const cx = Math.min(Math.max(fx, 0), nx - 1.001), cy = Math.min(Math.max(fy, 0), ny - 1.001), cz = Math.min(Math.max(fz, 0), nz - 1.001);
    if (cx !== fx || cy !== fy || cz !== fz) { out = Math.hypot(fx - cx, fy - cy, fz - cz) * h; fx = cx; fy = cy; fz = cz; }
    const i = fx | 0, j = fy | 0, k = fz | 0, a = fx - i, b = fy - j, c = fz - k, p = i + j * sy + k * sz;
    const l = (q: number) => d[q] + (d[q + 1] - d[q]) * a;
    const e = l(p) + (l(p + sy) - l(p)) * b, f = l(p + sz) + (l(p + sz + sy) - l(p + sz)) * b;
    return e + (f - e) * c + out;
  };
}

function blur(g: Grid, sigma: number): Grid {
  const r = Math.ceil((sigma / g.h) * 2.5), k: number[] = []; let s = 0;
  for (let i = -r; i <= r; i++) { const w = Math.exp(-0.5 * ((i * g.h) / sigma) ** 2); k.push(w); s += w; }
  let src = g.d; const [nx, ny, nz] = g.n, st = [1, nx, nx * ny];
  for (let ax = 0; ax < 3; ax++) {
    const out = new Float32Array(src.length), N = g.n[ax], S = st[ax];
    for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
      const p = x + y * nx + z * nx * ny, c = ax === 0 ? x : ax === 1 ? y : z; let a = 0;
      for (let i = -r; i <= r; i++) { const q = Math.min(Math.max(c + i, 0), N - 1); a += src[p + (q - c) * S] * k[i + r]; }
      out[p] = a / s;
    }
    src = out;
  }
  return { ...g, d: src };
}

export interface Spec { o: [number, number, number]; n: [number, number, number]; h: number; soft: number }
export interface Skinned { pos: Float32Array; tris: Uint32Array; uv: Float32Array; bi: Uint8Array | Uint16Array; bw: Float32Array } // uv per triangle corner
const BODY: Spec = { o: [-0.72, -0.05, -0.28], n: [206, 268, 102], h: 0.007, soft: 0.016 };
function buildGrid(h: { pos: Float32Array; tris: Uint32Array }, bvh: MeshBVH, normals: Float32Array, spec: Spec): Grid {
  const H = spec.h, o = spec.o, n = spec.n;
  const N = n[0] * n[1] * n[2], d = new Float32Array(N).fill(1), p = new Vector3(), hit: any = { point: new Vector3() };
  const near = new Uint8Array(N); // cells close enough to need an exact answer
  for (let i = 0; i < h.tris.length; i += 3) {
    const lo = [9, 9, 9], hi = [-9, -9, -9];
    for (let k = 0; k < 3; k++) for (let a = 0; a < 3; a++) { const v = h.pos[h.tris[i + k] * 3 + a]; lo[a] = Math.min(lo[a], v); hi[a] = Math.max(hi[a], v); }
    const m = 0.045, a = [0, 1, 2].map(q => Math.max(0, Math.floor((lo[q] - m - o[q]) / H))), b = [0, 1, 2].map(q => Math.min(n[q] - 1, Math.ceil((hi[q] + m - o[q]) / H)));
    for (let z = a[2]; z <= b[2]; z++) for (let y = a[1]; y <= b[1]; y++) near.fill(1, a[0] + (y + z * n[1]) * n[0], b[0] + 1 + (y + z * n[1]) * n[0]);
  }
  const sign = new Int8Array(N);
  for (let z = 0, q = 0; z < n[2]; z++) for (let y = 0; y < n[1]; y++) for (let x = 0; x < n[0]; x++, q++) {
    if (!near[q]) continue;
    p.set(o[0] + x * H, o[1] + y * H, o[2] + z * H); bvh.closestPointToPoint(p, hit); d[q] = hit.distance;
    const f = hit.faceIndex * 3, nn = new Vector3(); for (let k = 0; k < 3; k++) { const v = h.tris[f + k]; nn.x += normals[v * 3]; nn.y += normals[v * 3 + 1]; nn.z += normals[v * 3 + 2]; }
    sign[q] = p.sub(hit.point).dot(nn) >= 0 ? 1 : -1;
  }
  // flood from a corner through cells that are clear of the surface; anything not reached is inside
  const seen = new Uint8Array(N), st = [0]; seen[0] = 1; const S = [1, -1, n[0], -n[0], n[0] * n[1], -n[0] * n[1]];
  while (st.length) { const q = st.pop()!; const x = q % n[0], y = ((q / n[0]) | 0) % n[1], z = (q / (n[0] * n[1])) | 0; for (let k = 0; k < 6; k++) { if ((k === 0 && x === n[0] - 1) || (k === 1 && !x) || (k === 2 && y === n[1] - 1) || (k === 3 && !y) || (k === 4 && z === n[2] - 1) || (k === 5 && !z)) continue; const r = q + S[k]; if (!seen[r] && d[r] > H * 0.9) { seen[r] = 1; st.push(r); } } }
  for (let q = 0; q < N; q++) {
    if (seen[q]) continue;
    if (d[q] > H * 0.9) { d[q] = -Math.min(d[q], 0.06); continue; }
    let open = false; for (const s of S) if (seen[q + s] || seen[q + 2 * s]) open = true;
    d[q] = sign[q] > 0 && open ? d[q] : -d[q];
  }
  // fill in rough distances away from the surface
  for (let pass = 0; pass < 2; pass++) {
    const f = pass === 0; for (let q0 = 0; q0 < N; q0++) { const q = f ? q0 : N - 1 - q0; if (near[q]) continue; let m = d[q]; for (let k = f ? 1 : 0; k < 6; k += 2) { const r = q + S[k]; if (r >= 0 && r < N) m = Math.min(m, Math.abs(d[r]) + H); } d[q] = m; }
  }
  return { o, h: H, n, d };
}

const cache = new Map<string, Promise<BodyField>>();
export function bodyField(face: Face): Promise<BodyField> {
  let f = cache.get(face); if (!f) cache.set(face, (f = make(face))); return f;
}

async function make(face: Face): Promise<BodyField> { const human = loadHuman(face); return { human, ...meshField('body-' + face, human as unknown as Skinned, BODY) }; }
export function meshField(name: string, m: Skinned, spec: Spec) {
  const geo = new BufferGeometry(); geo.setAttribute('position', new BufferAttribute(m.pos, 3)); geo.setIndex(new BufferAttribute(m.tris.slice(), 1)); geo.computeVertexNormals();
  const normals = geo.attributes.normal.array as Float32Array, bvh = new MeshBVH(geo, { indirect: true } as any); fs.mkdirSync(CACHE, { recursive: true });
  const file = path.join(CACHE, name + '.f32'); let g: Grid;
  if (fs.existsSync(file)) { const b = fs.readFileSync(file); g = { o: spec.o, h: spec.h, n: spec.n, d: new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)) }; }
  else { g = buildGrid(m, bvh, normals, spec); fs.writeFileSync(file, new Uint8Array(g.d.buffer)); }
  const s = sampler(blur(g, spec.soft)), raw = sampler(g), p = new Vector3(), hit: any = { point: new Vector3() }, A = new Vector3(), Bv = new Vector3(), C = new Vector3(), t = m.tris;
  const clothD: Sdf = (x, y, z) => Math.min(s(x, y, z), raw(x, y, z));
  return {
    skinD: raw as Sdf, clothD, blurD: s as Sdf,
    nearest(x: number, y: number, z: number, out: Near) {
      p.set(x, y, z); bvh.closestPointToPoint(p, hit); const f = hit.faceIndex * 3;
      A.fromArray(m.pos, t[f] * 3); Bv.fromArray(m.pos, t[f + 1] * 3).sub(A); C.fromArray(m.pos, t[f + 2] * 3).sub(A); const q = hit.point.clone().sub(A);
      const d00 = Bv.dot(Bv), d01 = Bv.dot(C), d11 = C.dot(C), d20 = q.dot(Bv), d21 = q.dot(C), dn = d00 * d11 - d01 * d01 || 1e-12;
      const v = (d11 * d20 - d01 * d21) / dn, w = (d00 * d21 - d01 * d20) / dn, u = 1 - v - w; const b = [u, v, w];
      out.dist = hit.distance; out.u = 0; out.v = 0; const W = new Map<number, number>();
      for (let k = 0; k < 3; k++) { out.u += m.uv[(f + k) * 2] * b[k]; out.v += m.uv[(f + k) * 2 + 1] * b[k]; for (let e = 0; e < 4; e++) { const vi = t[f + k] * 4 + e; if (m.bw[vi] > 0) W.set(m.bi[vi], (W.get(m.bi[vi]) ?? 0) + m.bw[vi] * b[k]); } }
      const l = [...W].sort((i, j) => j[1] - i[1]).slice(0, 4); out.bi = l.map(e => e[0]); out.bw = l.map(e => e[1]);
    },
  };
}

const SK = path.resolve(import.meta.dirname, '../../raw/mhassets/x/skins');
const SKINS: Record<string, string> = {
  caucasian: 'young_caucasian_male/young_lightskinned_male_diffuse.png', caucasian2: 'young_caucasian_male2/young_lightskinned_male_diffuse2.png', caucasian3: 'middleage_caucasian_male/middleage_lightskinned_male_diffuse.png',
  african: 'young_african_male/young_darkskinned_male_diffuse.png', african2: 'middleage_african_male/middleage_darkskinned_male_diffuse.png',
  asian: 'young_asian_male/young_lightskinned_male_diffuse3.png', asian2: 'middleage_asian_male/middleage_lightskinned_male_diffuse2.png',
};
const skins = new Map<string, Promise<Skin>>();
export function skinTexture(name: string): Promise<Skin> {
  let s = skins.get(name); if (!s) skins.set(name, (s = sharp(path.join(SK, SKINS[name])).resize(1024, 1024).removeAlpha().raw().toBuffer().then(px => ({ w: 1024, h: 1024, px })))); return s;
}
export function texel(s: Skin, u: number, v: number, out: number[]) {
  const x = Math.min(Math.max(u * s.w - 0.5, 0), s.w - 1.001), y = Math.min(Math.max((1 - v) * s.h - 0.5, 0), s.h - 1.001), i = x | 0, j = y | 0, a = x - i, b = y - j;
  for (let c = 0; c < 3; c++) { const p = (i + j * s.w) * 3 + c; out[c] = ((s.px[p] * (1 - a) + s.px[p + 3] * a) * (1 - b) + (s.px[p + s.w * 3] * (1 - a) + s.px[p + s.w * 3 + 3] * a) * b) / 255; }
}
