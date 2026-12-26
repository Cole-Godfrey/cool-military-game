// turns a list of shaped parts into textured meshes at several detail levels.
import * as Watlas from 'watlas';
import { MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import type { AnyArray } from '../../src/shared/pack.ts';
import { B } from '../../src/shared/rig.ts';
import { clamp, gradient, hash, type Sdf, type V3 } from './sdf.ts';
import { detail, type Bump, type Mat, type Surf } from './mats.ts';
import type { MeshPart } from './mesh3.ts';

export type Weights = (x: number, y: number, z: number) => [number, number][]; // [bone, weight]
export interface Part { name: string; f: Sdf; mat: Mat; w: Weights; bump?: Bump; vis?: number; far?: boolean; layer?: number; lo?: V3; hi?: V3 }
export interface Lod { tris: number; tex: number; cell: number }
export interface Model {
  parts: Part[];
  props: (lod: number) => MeshPart[];
  propAt: (bone: string) => V3;                 // where a prop's origin sits in the rest pose
  boneIndex: (bone: string) => number;
  skin: (x: number, y: number, z: number, out: number[]) => number[] | null; // fills colour, may return a sharper normal
  warp: (x: number, y: number, z: number) => V3; // enlarges areas that deserve more triangles and texels
  box: [V3, V3];
  body?: Sdf; // the parts are clothes worn on this body
}
export interface BuiltLod { pos: Float32Array; uv: Uint16Array; bi: Uint8Array; bw: Uint8Array; vis: Uint8Array; idx: Uint16Array; img: Buffer; tex: number }

let ready: Promise<unknown> | null = null;
export const init = () => (ready ??= Promise.all([Watlas.Initialize(), MeshoptSimplifier.ready]));

export function bounds(parts: Part[], lo: V3, hi: V3) {
  const s = 0.045;
  for (const p of parts) {
    if (p.lo) continue; const a: V3 = [9, 9, 9], b: V3 = [-9, -9, -9];
    for (let z = lo[2]; z <= hi[2]; z += s) for (let y = lo[1]; y <= hi[1]; y += s) for (let x = lo[0]; x <= hi[0]; x += s) if (p.f(x, y, z) < s * 1.4) { a[0] = Math.min(a[0], x); a[1] = Math.min(a[1], y); a[2] = Math.min(a[2], z); b[0] = Math.max(b[0], x); b[1] = Math.max(b[1], y); b[2] = Math.max(b[2], z); }
    p.lo = [a[0] - s, a[1] - s, a[2] - s]; p.hi = [b[0] + s, b[1] + s, b[2] + s];
  }
}

// how far out each piece of clothing is worn, the rest (shirts, coats, kilts) is 10
const LAYER: Record<string, number> = { skin: 0, hair: 1, beard: 1, tache: 1, brief: 2, shoes: 3, trousers: 4, flap: 5, legs: 5, wraps: 7, gaiters: 7, cowtails: 7, greaves: 8.2, under: 9, strips: 12, mail: 13, scales: 14, cuirass: 14, hoops: 14, breastplate: 14, do: 14, fauld: 15, kusazuri: 15, shoulders: 15, arms: 15, kote: 15, armtails: 15, coif: 17, surcoat: 17, pauldrons: 18, sode: 18, hood: 19, belt: 20, sashend: 20, apron: 20, collar: 21, scarf: 21, roll: 21, plaid: 21, capeshirt: 21, cloak: 22 };
const FREE = new Set(['eyes', 'sole', 'plume', 'crest', 'crestbox', 'wings', 'nasal', 'fan', 'maedate', 'pom', 'knob', 'spike', 'bonnet', 'drops']), FACE = new Set(['skin', 'hair', 'beard', 'tache']), LOW = new Set([...FACE, 'coif', 'flaps', 'cheeks', 'strap']), SOFT = new Set([...LOW, 'hood', 'headband', 'kulah']), RING = new Set(['headband', 'band', 'rim', 'tie', 'headring', 'browband', 'goldband', 'knot']);
export class Field {
  hit = 0; private e: Float64Array; private over: number[][]; // for every part the ones worn on top of it
  // body: the parts are clothes on this body, and where an inner one sticks out through an outer one it is cut back under it
  constructor(public parts: Part[], private body?: Sdf) {
    this.e = new Float64Array(parts.length); const L = parts.map(p => p.layer ?? LAYER[p.name] ?? 10), head = parts.map(p => p.w(0, 0.5, 0)[0]?.[0] === B.head);
    this.over = parts.map((k, i) => (!body || FREE.has(k.name) ? [] : parts.map((_, j) => j).filter(j => {
      const o = parts[j]; if (j === i || FREE.has(o.name) || o.name === 'beard' || o.name === 'tache') return false; const later = L[j] > L[i] || (L[j] === L[i] && j > i);
      if (o.name === 'hair') return k.name === 'skin' || (L[j] > 20 && !head[i] && later); if (head[j] && o.name !== 'hood') return LOW.has(o.name) ? FACE.has(k.name) || (k.name === 'coif' && o.name !== 'strap') : LOW.has(k.name) || (SOFT.has(k.name) && j > i);
      return later && (!head[i] || k.name === 'skin' || (k.name === 'hair' && L[i] < 9) || (FACE.has(k.name) && (o.name === 'coif' || o.name === 'hood')));
    })));
  }
  // is part j just underneath this point
  private under(j: number, x: number, y: number, z: number, d: number): boolean {
    let a: number, b: number, c: number; if (y > 1.54 && Math.abs(x) < 0.2) { const up = y > 1.6 && !RING.has(this.parts[j].name); a = -x; b = up ? 1.6 - y : 0; c = (up ? 0.05 : 0.04) - z; }
    else { const f = this.body!, h = 0.004, q = f(x, y, z); a = q - f(x + h, y, z); b = q - f(x, y + h, z); c = q - f(x, y, z + h); }
    const l = Math.hypot(a, b, c) || 1, f = this.parts[j].f; for (const t of [d + 0.002, d * 1.3 + 0.003]) if (f(x + (a / l) * t, y + (b / l) * t, z + (c / l) * t) < 0) return true; return false;
  }
  at(x: number, y: number, z: number, bump = false): number {
    let d = 1e3, k = 0; const P = this.parts, E = this.e;
    for (let i = 0; i < P.length; i++) {
      const p = P[i], lo = p.lo!, hi = p.hi!; const ex = Math.max(lo[0] - x, x - hi[0], 0), ey = Math.max(lo[1] - y, y - hi[1], 0), ez = Math.max(lo[2] - z, z - hi[2], 0);
      if (ex + ey + ez > 0) { const e = E[i] = Math.sqrt(ex * ex + ey * ey + ez * ez) + 0.04; if (e < d) { d = e; k = i; } continue; }
      let e = p.f(x, y, z); if (bump && p.bump && e < d + 0.02 && e < 0.03) e -= p.bump(x, y, z); E[i] = e; if (e < d) { d = e; k = i; }
    }
    if (d < 0.02 && d > -0.045) for (let n = 0; n < 6 && this.over[k].length; n++) {
      let r = d; for (const j of this.over[k]) { const e = E[j] + 0.0015; if (E[j] > d - 0.0005 && E[j] < 0.018 && e > r && (E[j] <= 0 || this.under(j, x, y, z, E[j]))) r = e; }
      if (r === d) break; E[k] = r; d = 1e3; for (let i = 0; i < P.length; i++) if (E[i] < d) { d = E[i]; k = i; }
    }
    this.hit = k; return d;
  }
}

export function extract(F: Field, lo: V3, hi: V3, h: number) {
  const C = 4, n = [0, 1, 2].map(a => Math.ceil((hi[a] - lo[a]) / h / C) * C + 1), [nx, ny, nz] = n, val = new Float32Array(nx * ny * nz).fill(NaN), id = new Int32Array(nx * ny * nz).fill(-1);
  const at = (i: number, j: number, k: number) => i + (j + k * ny) * nx; const pos: number[] = [], tris: number[] = [], blocks: number[][] = [], R = 0.5 * Math.sqrt(3) * C * h * 1.7;
  for (let k = 0; k < nz - 1; k += C) for (let j = 0; j < ny - 1; j += C) for (let i = 0; i < nx - 1; i += C) {
    if (Math.abs(F.at(lo[0] + (i + C / 2) * h, lo[1] + (j + C / 2) * h, lo[2] + (k + C / 2) * h)) > R) continue; blocks.push([i, j, k]);
    for (let c = 0; c <= C; c++) for (let b = 0; b <= C; b++) for (let a = 0; a <= C; a++) { const q = at(i + a, j + b, k + c); if (val[q] !== val[q]) val[q] = F.at(lo[0] + (i + a) * h, lo[1] + (j + b) * h, lo[2] + (k + c) * h); }
  }
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], O = [0, 1, nx, nx + 1, nx * ny, nx * ny + 1, nx * ny + nx, nx * ny + nx + 1];
  for (const [bi, bj, bk] of blocks) for (let k = bk; k < bk + C; k++) for (let j = bj; j < bj + C; j++) for (let i = bi; i < bi + C; i++) {
    const q = at(i, j, k); let m = 0; for (let c = 0; c < 8; c++) if (val[q + O[c]] < 0) m |= 1 << c; if (m === 0 || m === 255) continue;
    let x = 0, y = 0, z = 0, s = 0; for (const [a, b] of E) { const va = val[q + O[a]], vb = val[q + O[b]]; if (va < 0 === vb < 0) continue; const t = va / (va - vb); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; s++; }
    id[q] = pos.length / 3; pos.push(lo[0] + (i + x / s) * h, lo[1] + (j + y / s) * h, lo[2] + (k + z / s) * h);
  }
  const S = [1, nx, nx * ny];
  for (const [bi, bj, bk] of blocks) for (let k = bk; k < bk + C; k++) for (let j = bj; j < bj + C; j++) for (let i = bi; i < bi + C; i++) {
    const q = at(i, j, k), v0 = val[q]; for (let a = 0; a < 3; a++) { const v1 = val[q + S[a]]; if (v0 < 0 === v1 < 0 || v1 !== v1) continue; const b = S[(a + 1) % 3], c = S[(a + 2) % 3]; const w = [q, q - b, q - b - c, q - c]; if (w[2] < 0) continue; const v = w.map(e => id[e]); if (v.some(e => e < 0)) continue; if (v0 < 0) tris.push(v[0], v[1], v[2], v[0], v[2], v[3]); else tris.push(v[0], v[2], v[1], v[0], v[3], v[2]); }
  }
  const P = new Float32Array(pos), f: Sdf = (x, y, z) => F.at(x, y, z);
  for (let v = 0; v < P.length; v += 3) for (let it = 0; it < 3; it++) { const d = f(P[v], P[v + 1], P[v + 2]); if (Math.abs(d) < 2e-4) break; const g = gradient(f, P[v], P[v + 1], P[v + 2], 0.002), s = clamp(d, -h * 0.5, h * 0.5); P[v] -= g[0] * s; P[v + 1] -= g[1] * s; P[v + 2] -= g[2] * s; }
  return { pos: P, tris: dropCavities(P, new Uint32Array(tris)) };
}

// closed pockets inside the body can never be seen, so throw them away
function dropCavities(pos: Float32Array, tris: Uint32Array) {
  const n = pos.length / 3, par = new Int32Array(n).map((_, i) => i); const find = (a: number) => { while (par[a] !== a) { par[a] = par[par[a]]; a = par[a]; } return a; };
  for (let i = 0; i < tris.length; i += 3) { const a = find(tris[i]), b = find(tris[i + 1]), c = find(tris[i + 2]); par[b] = a; par[find(c)] = a; }
  const vol = new Map<number, number>(); for (let i = 0; i < tris.length; i += 3) { const [a, b, c] = [tris[i] * 3, tris[i + 1] * 3, tris[i + 2] * 3]; const v = pos[a] * (pos[b + 1] * pos[c + 2] - pos[b + 2] * pos[c + 1]) - pos[a + 1] * (pos[b] * pos[c + 2] - pos[b + 2] * pos[c]) + pos[a + 2] * (pos[b] * pos[c + 1] - pos[b + 1] * pos[c]); const r = find(tris[i]); vol.set(r, (vol.get(r) ?? 0) + v / 6); }
  const out: number[] = []; for (let i = 0; i < tris.length; i += 3) if (vol.get(find(tris[i]))! > 2e-6) out.push(tris[i], tris[i + 1], tris[i + 2]); return new Uint32Array(out);
}

interface Raw { pos: number[]; tris: number[]; src: number[]; vb: string[] } // src per vertex: -1 body, else prop index

function layout(uvPos: Float32Array, tris: Uint32Array, size: number) {
  const atlas = new (Watlas as any).Atlas(); atlas.addMesh({ vertexPositionData: uvPos, vertexCount: uvPos.length / 3, vertexPositionStride: 12, indexData: tris, indexCount: tris.length });
  atlas.computeCharts({ maxCost: size >= 512 ? 3 : 8, maxIterations: 2, normalDeviationWeight: size >= 512 ? 1.6 : 0.7 });
  let area = 0; for (let i = 0; i < tris.length; i += 3) { const [a, b, c] = [tris[i] * 3, tris[i + 1] * 3, tris[i + 2] * 3]; const u = [0, 1, 2].map(k => uvPos[b + k] - uvPos[a + k]), v = [0, 1, 2].map(k => uvPos[c + k] - uvPos[a + k]); area += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2; }
  let t = Math.sqrt((size * size * 0.86) / area);
  for (let i = 0; i < 40; i++, t *= 0.965) { atlas.packCharts({ resolution: size, texelsPerUnit: t, padding: size >= 512 ? 3 : 2, bilinear: true, rotateCharts: true, bruteForce: size <= 512 }); if (atlas.atlasCount === 1 && atlas.width <= size && atlas.height <= size) break; }
  const m = atlas.getMesh(0), idx = new Uint32Array(m.indexCount); m.getIndexArray(idx); const xr = new Uint32Array(m.vertexCount), uv = new Float32Array(m.vertexCount * 2);
  for (let i = 0; i < m.vertexCount; i++) { const v = m.getVertex(i); xr[i] = v.xref; uv[i * 2] = v.uv[0]; uv[i * 2 + 1] = v.uv[1]; }
  const charts = atlas.chartCount; atlas.delete(); return { idx, xr, uv, tpu: t, charts };
}

export async function build(m: Model, lods: Lod[], log = false): Promise<BuiltLod[]> {
  await init(); const [lo, hi] = m.box; bounds(m.parts, lo, hi); const out: BuiltLod[] = []; const dense = new Map<string, { pos: Float32Array; tris: Uint32Array; F: Field }>();
  for (let L = 0; L < lods.length; L++) {
    const { tris: target, tex, cell } = lods[L]; const far = L === lods.length - 1; const key = cell + (far ? 'f' : ''); let D = dense.get(key);
    if (!D) { const F = new Field(far ? m.parts.filter(p => p.far !== false) : m.parts, m.body); D = { ...extract(F, lo, hi, cell), F }; dense.set(key, D); }
    const F = D.F, f: Sdf = (x, y, z) => F.at(x, y, z);
    // simplify in warped space so faces and hands keep more detail
    const nv = D.pos.length / 3, wp = new Float32Array(nv * 3), nr = new Float32Array(nv * 6); for (let i = 0; i < nv; i++) { const [x, y, z] = [D.pos[i * 3], D.pos[i * 3 + 1], D.pos[i * 3 + 2]]; wp.set(m.warp(x, y, z), i * 3); nr.set(gradient(f, x, y, z, 0.004), i * 6); f(x, y, z); for (let k = 0; k < 3; k++) nr[i * 6 + 3 + k] = hash(F.hit * 3.1 + k * 17); }
    const [si] = MeshoptSimplifier.simplifyWithAttributes(D.tris, wp, 3, nr, 6, far ? [0.02, 0.02, 0.02, 0.02, 0.02, 0.02] : [0.12, 0.12, 0.12, 0.1, 0.1, 0.1], null, target * 3, 0.1, ['Permissive', 'Prune'] as any); if (si.length < target * 2) throw new Error(`level ${L} lost its body: ${si.length / 3} triangles of ${target}`);
    const raw: Raw = { pos: [], tris: [], src: [], vb: [] }; const mp = new Map<number, number>();
    for (const i of si) { let k = mp.get(i); if (k === undefined) { k = raw.pos.length / 3; mp.set(i, k); raw.pos.push(D.pos[i * 3], D.pos[i * 3 + 1], D.pos[i * 3 + 2]); raw.src.push(-1); raw.vb.push(''); } raw.tris.push(k); }
    const props = m.props(L); props.forEach((p, pi) => { const b = raw.pos.length / 3; for (let i = 0; i < p.pos.length; i += 3) { const o = m.propAt(p.bones?.[i / 3] ?? p.bone); raw.vb.push(p.bones?.[i / 3] ?? p.bone); raw.pos.push(p.pos[i] + o[0], p.pos[i + 1] + o[1], p.pos[i + 2] + o[2]); raw.src.push(pi); } for (const t of p.tris) raw.tris.push(t + b); });
    const N = raw.pos.length / 3, up = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const p: V3 = [raw.pos[i * 3], raw.pos[i * 3 + 1], raw.pos[i * 3 + 2]]; const s = raw.src[i]; const q = s < 0 ? m.warp(...p) : (p.map(v => v * props[s].uvScale) as V3); up.set(q, i * 3); }
    const { idx, xr, uv, tpu, charts } = layout(up, new Uint32Array(raw.tris), tex);
    const V = xr.length, pos = new Float32Array(V * 3), bi = new Uint8Array(V * 4), bw = new Uint8Array(V * 4), vis = new Uint8Array(V), quv = new Uint16Array(V * 2);
    // smooth normals of the low mesh guide the bake
    const nrm = new Float32Array(N * 3); for (let i = 0; i < raw.tris.length; i += 3) { const [a, b, c] = [0, 1, 2].map(k => raw.tris[i + k] * 3), P = raw.pos; const u = [0, 1, 2].map(k => P[b + k] - P[a + k]), v = [0, 1, 2].map(k => P[c + k] - P[a + k]); const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const q of [a, b, c]) for (let k = 0; k < 3; k++) nrm[q + k] += n[k]; }
    for (let i = 0; i < N; i++) { const l = Math.hypot(nrm[i * 3], nrm[i * 3 + 1], nrm[i * 3 + 2]) || 1; for (let k = 0; k < 3; k++) nrm[i * 3 + k] /= l; }
    for (let i = 0; i < V; i++) {
      const r = xr[i], x = raw.pos[r * 3], y = raw.pos[r * 3 + 1], z = raw.pos[r * 3 + 2]; pos.set([x, y, z], i * 3); quv[i * 2] = Math.round(clamp(uv[i * 2] / tex) * 65535); quv[i * 2 + 1] = Math.round(clamp(uv[i * 2 + 1] / tex) * 65535);
      let w: [number, number][]; if (raw.src[r] >= 0) { const p = props[raw.src[r]]; w = [[m.boneIndex(raw.vb[r]), 1]]; vis[i] = p.vis; } else { F.at(x, y, z); const p = F.parts[F.hit]; w = p.w(x, y, z); vis[i] = p.vis ?? 0; }
      w = w.filter(e => e[1] > 0.01).sort((a, b) => b[1] - a[1]).slice(0, L >= 2 ? 2 : 4); const s = w.reduce((a, b) => a + b[1], 0); let left = 255; w.forEach(([b, k], j) => { const q = j === w.length - 1 ? left : Math.min(left, Math.round((k / s) * 255)); left -= q; bi[i * 4 + j] = b; bw[i * 4 + j] = q; });
    }
    detail.ppm = tpu; const img = await bake(m, F, props, raw, nrm, idx, xr, uv, tex, L > 0);
    out.push({ pos, uv: quv, bi, bw, vis, idx: new Uint16Array(idx), img, tex });
    if (log) console.log(`  lod${L}: ${idx.length / 3} tris, ${V} verts, ${charts} charts, ${(tpu | 0)} px/m, ${(img.length / 1024) | 0} KB`);
  }
  return out;
}

async function bake(m: Model, F: Field, props: MeshPart[], raw: Raw, nrm: Float32Array, idx: Uint32Array, xr: Uint32Array, uv: Float32Array, size: number, coarse: boolean) {
  const px = size * size, A = new Uint8Array(px * 3 * 3), done = new Uint8Array(px), s = {} as Surf, col = [0, 0, 0]; const flat: Sdf = (x, y, z) => F.at(x, y, z), rough: Sdf = (x, y, z) => F.at(x, y, z, true);
  s.skin = o => { m.skin(s.x, s.y, s.z, col); o[0] = col[0]; o[1] = col[1]; o[2] = col[2]; };
  const put = (q: number, n: V3, ao: number) => {
    const o = q * 3, k = clamp(0.5 - s.metal * 0.5 + s.tint * 0.5 * (1 - s.metal)); const b8 = (x: number) => Math.round(clamp(x) * 255);
    A[o] = b8(s.r); A[o + 1] = b8(s.g); A[o + 2] = b8(s.b); for (let c = 0; c < 3; c++) A[px * 3 + o + c] = b8(n[c] * 0.5 + 0.5); A[px * 6 + o] = b8(k); A[px * 6 + o + 1] = b8(ao); A[px * 6 + o + 2] = b8(s.rough); done[q] = 1;
  };
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t], b = idx[t + 1], c = idx[t + 2], ax = uv[a * 2], ay = uv[a * 2 + 1], bx = uv[b * 2], by = uv[b * 2 + 1], cx = uv[c * 2], cy = uv[c * 2 + 1], ar = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (Math.abs(ar) < 1e-9) continue;
    const ra = xr[a], rb = xr[b], rc = xr[c], src = raw.src[ra], e = 0.75 / Math.sqrt(Math.abs(ar)) + 0.02;
    for (let y = Math.max(0, Math.floor(Math.min(ay, by, cy) - 1)); y <= Math.min(size - 1, Math.ceil(Math.max(ay, by, cy) + 1)); y++) for (let x = Math.max(0, Math.floor(Math.min(ax, bx, cx) - 1)); x <= Math.min(size - 1, Math.ceil(Math.max(ax, bx, cx) + 1)); x++) {
      const px_ = x + 0.5, py = y + 0.5; let v = ((px_ - ax) * (cy - ay) - (cx - ax) * (py - ay)) / ar, w = ((bx - ax) * (py - ay) - (px_ - ax) * (by - ay)) / ar, u = 1 - v - w; const inside = u >= 0 && v >= 0 && w >= 0; if (!inside && (Math.min(u, v, w) < -Math.min(e, 0.25) || done[x + y * size])) continue;
      const q = x + y * size; if (done[q] === 2) continue; const g = (k: number) => raw.pos[ra * 3 + k] * u + raw.pos[rb * 3 + k] * v + raw.pos[rc * 3 + k] * w; let n: V3 = [0, 1, 2].map(k => nrm[ra * 3 + k] * u + nrm[rb * 3 + k] * v + nrm[rc * 3 + k] * w) as V3; const nl = Math.hypot(...n) || 1; n = [n[0] / nl, n[1] / nl, n[2] / nl];
      s.x = g(0); s.y = g(1); s.z = g(2); let ao = 1;
      if (src >= 0) {
        const p = props[src], o = m.propAt(p.bone); s.lx = s.x - o[0]; s.ly = s.y - o[1]; s.lz = s.z - o[2]; if (p.relief) { const r = p.relief, k = 0.0015, h = r(s.lx, s.ly, s.lz); let gx = (r(s.lx + k, s.ly, s.lz) - h) / k, gy = (r(s.lx, s.ly + k, s.lz) - h) / k, gz = (r(s.lx, s.ly, s.lz + k) - h) / k; const dn = gx * n[0] + gy * n[1] + gz * n[2]; gx -= dn * n[0]; gy -= dn * n[1]; gz -= dn * n[2]; n = [n[0] - gx, n[1] - gy, n[2] - gz]; const l = Math.hypot(...n); n = [n[0] / l, n[1] / l, n[2] / l]; }
        s.nx = n[0]; s.ny = n[1]; s.nz = n[2]; p.mat(s);
      } else {
        // a coarse mesh cuts through the body, so go out to where two centimetres are free. otherwise the inside of the mouth lands on the face
        if (coarse) for (let h = 0, free = 0, from = 0; h < 0.05; h += 0.004) { if (F.at(s.x + n[0] * h, s.y + n[1] * h, s.z + n[2] * h) <= 0) { free = 0; continue; } if (!free++) from = h; if (free === 5) { s.x += n[0] * from; s.y += n[1] * from; s.z += n[2] * from; break; } }
        for (let it = 0, back = 0; it < 3; it++) { const d = F.at(s.x, s.y, s.z); if (Math.abs(d) < 3e-4) break; const g2 = gradient(flat, s.x, s.y, s.z, 0.002), k = clamp(d, -0.02, 0.02);
          // past the middle of a thin sheet the nearest surface is the far side, so step back out first
          if (d < 0 && back < 5 && g2[0] * n[0] + g2[1] * n[1] + g2[2] * n[2] < -0.2) { s.x += n[0] * 0.0035; s.y += n[1] * 0.0035; s.z += n[2] * 0.0035; back++; it--; continue; }
          s.x -= g2[0] * k; s.y -= g2[1] * k; s.z -= g2[2] * k; }
        F.at(s.x, s.y, s.z); const p = F.parts[F.hit]; const gn = gradient(flat, s.x, s.y, s.z, 0.003); if (gn[0] * n[0] + gn[1] * n[1] + gn[2] * n[2] > 0.1) n = gn;
        ao = 0; const H = [0.012, 0.03, 0.06, 0.11, 0.18]; let wt = 1, tw = 0; for (const h of H) { const d = F.at(s.x + n[0] * h, s.y + n[1] * h, s.z + n[2] * h); ao += wt * clamp(d / h); tw += wt; wt *= 0.8; } ao = clamp(0.12 + 0.88 * Math.pow(ao / tw, 1.25));
        s.lx = s.x; s.ly = s.y; s.lz = s.z; if (p.bump) n = gradient(rough, s.x, s.y, s.z, 0.0014); if (p.name === 'skin') { const sn = m.skin(s.x, s.y, s.z, col); if (sn) n = sn as V3; }
        s.nx = n[0]; s.ny = n[1]; s.nz = n[2]; p.mat(s);
      }
      put(q, n, ao); done[q] = inside ? 2 : 1;
    }
  }
  // spread edge colours outwards so mip levels don't pick up black
  for (let it = 0; it < (size >= 512 ? 8 : 5); it++) { const add: number[] = []; for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const q = x + y * size; if (done[q]) continue; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= size || Y >= size) continue; const r = X + Y * size; if (done[r]) { add.push(q, r); break; } } } for (let i = 0; i < add.length; i += 2) { for (let l = 0; l < 3; l++) for (let c = 0; c < 3; c++) A[(px * l + add[i]) * 3 + c] = A[(px * l + add[i + 1]) * 3 + c]; done[add[i]] = 1; } if (!add.length) break; }
  for (let q = 0; q < px; q++) if (!done[q]) { A[q * 3] = 90; A[q * 3 + 1] = 80; A[q * 3 + 2] = 70; A[(px + q) * 3] = 128; A[(px + q) * 3 + 1] = 128; A[(px + q) * 3 + 2] = 255; A[(px * 2 + q) * 3] = 128; A[(px * 2 + q) * 3 + 1] = 255; A[(px * 2 + q) * 3 + 2] = 220; }
  return sharp(Buffer.from(A.buffer), { raw: { width: size, height: size * 3, channels: 3 } }).avif({ quality: 56, chromaSubsampling: '4:4:4', effort: 4 }).toBuffer();
}

export function toPack(lods: BuiltLod[], meta: Record<string, unknown>) {
  const a: Record<string, AnyArray> = {}, ps = Math.max(...lods.map(l => l.pos.reduce((m, v) => Math.max(m, Math.abs(v)), 0))) / 32767; lods.forEach((l, i) => { Object.assign(a, { ['pos' + i]: new Int16Array(l.pos.map(v => Math.round(v / ps))), ['uv' + i]: l.uv, ['bi' + i]: l.bi, ['bw' + i]: l.bw, ['vis' + i]: l.vis, ['idx' + i]: l.idx, ['img' + i]: new Uint8Array(l.img) }); });
  return { meta: { ...meta, ps, lods: lods.map(l => ({ tris: l.idx.length / 3, tex: l.tex })) }, a };
}
