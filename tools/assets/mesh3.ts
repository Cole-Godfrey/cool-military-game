// small mesh builder for weapons, shields and other hard props.
import type { Mat } from './mats.ts';
import type { V3 } from './sdf.ts';

export interface MeshPart {
  pos: number[]; tris: number[]; mat: Mat;
  bone: string; vis: number;      // bone it hangs from, visibility group
  uvScale: number;                // smaller = less texture space
  relief?: (x: number, y: number, z: number) => number;
  bones?: string[];               // per-vertex override, for things stretched between two hands
}
export class Shape {
  pos: number[] = []; tris: number[] = [];
  v(p: V3) { this.pos.push(p[0], p[1], p[2]); return this.pos.length / 3 - 1; }
  tri(a: number, b: number, c: number) { if (a !== b && b !== c && a !== c) this.tris.push(a, b, c); return this; }
  quad(a: number, b: number, c: number, d: number) { return this.tri(a, b, c).tri(a, c, d); }
  // rings of points joined into a skin, optionally capped
  loft(rings: V3[][], close = true, capA = true, capB = true) {
    const n = rings[0].length, id = rings.map(r => r.map(p => this.v(p))), m = close ? n : n - 1;
    for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < m; k++) { const q = (k + 1) % n; this.quad(id[i][k], id[i][q], id[i + 1][q], id[i + 1][k]); }
    const cap = (r: V3[], flip: boolean) => { const v = r.map(p => this.v(p)); for (let k = 1; k + 1 < n; k++) flip ? this.tri(v[0], v[k + 1], v[k]) : this.tri(v[0], v[k], v[k + 1]); };
    if (capA) cap(rings[0], true); if (capB) cap(rings[rings.length - 1], false); return this;
  }
  // profile of [radius, height] spun around y
  lathe(prof: [number, number][], seg = 8, o: V3 = [0, 0, 0], sx = 1, sz = 1) {
    return this.loft(prof.map(([r, y]) => Array.from({ length: seg }, (_, k) => { const a = (-k / seg) * Math.PI * 2; return [o[0] + Math.sin(a) * r * sx, o[1] + y, o[2] + Math.cos(a) * r * sz] as V3; })), true, prof[0][0] > 1e-5, prof[prof.length - 1][0] > 1e-5);
  }
  // tube along a path
  tube(path: V3[], r: number | number[], seg = 6) {
    const rings: V3[][] = []; let up: V3 = [0, 0, 1];
    path.forEach((p, i) => {
      const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)]; let d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const l = Math.hypot(...d) || 1; d = [d[0] / l, d[1] / l, d[2] / l];
      if (Math.abs(d[0] * up[0] + d[1] * up[1] + d[2] * up[2]) > 0.95) up = Math.abs(d[1]) > 0.8 ? [0, 0, 1] : [0, 1, 0];
      let s: V3 = [d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0]]; const sl = Math.hypot(...s) || 1; s = [s[0] / sl, s[1] / sl, s[2] / sl];
      const t: V3 = [s[1] * d[2] - s[2] * d[1], s[2] * d[0] - s[0] * d[2], s[0] * d[1] - s[1] * d[0]]; const q = Array.isArray(r) ? r[i] : r;
      rings.push(Array.from({ length: seg }, (_, k) => { const an = (k / seg) * Math.PI * 2, c = Math.cos(an) * q, e = Math.sin(an) * q; return [p[0] + s[0] * c + t[0] * e, p[1] + s[1] * c + t[1] * e, p[2] + s[2] * c + t[2] * e] as V3; }));
    });
    return this.loft(rings);
  }
  box(c: V3, h: V3, taper = 1) {
    const f = (y: number, k: number): V3[] => [[c[0] - h[0] * k, y, c[2] - h[2] * k], [c[0] - h[0] * k, y, c[2] + h[2] * k], [c[0] + h[0] * k, y, c[2] + h[2] * k], [c[0] + h[0] * k, y, c[2] - h[2] * k]];
    return this.loft([f(c[1] - h[1], 1), f(c[1] + h[1], taper)]);
  }
  // flat blade: outline points give [y, half width towards edge, half width towards back, thickness], centre line may curve in z
  blade(sec: [number, number, number, number, number?][]) {
    const rings: V3[][] = sec.map(([y, e, b, t, z = 0]) => [[0, y, z + e], [t, y, z + (e - b) * 0.5], [0, y, z - b], [-t, y, z + (e - b) * 0.5]]);
    return this.loft(rings);
  }
  // flat outline in the xy plane pushed out along z
  slab(out: [number, number][], z0: number, z1: number) { return this.loft([out.map(([x, y]) => [x, y, z0] as V3), out.map(([x, y]) => [x, y, z1] as V3)]); }
  grid(nu: number, nv: number, f: (u: number, v: number) => V3, flip = false) {
    const id: number[][] = []; for (let j = 0; j <= nv; j++) { id.push([]); for (let i = 0; i <= nu; i++) id[j].push(this.v(f(i / nu, j / nv))); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) flip ? this.quad(id[j][i], id[j + 1][i], id[j + 1][i + 1], id[j][i + 1]) : this.quad(id[j][i], id[j][i + 1], id[j + 1][i + 1], id[j + 1][i]); return this;
  }
  map(f: (p: V3) => V3) { for (let i = 0; i < this.pos.length; i += 3) { const p = f([this.pos[i], this.pos[i + 1], this.pos[i + 2]]); this.pos[i] = p[0]; this.pos[i + 1] = p[1]; this.pos[i + 2] = p[2]; } return this; }
  move(d: V3) { return this.map(p => [p[0] + d[0], p[1] + d[1], p[2] + d[2]]); }
  flip() { for (let i = 0; i < this.tris.length; i += 3) { const t = this.tris[i]; this.tris[i] = this.tris[i + 1]; this.tris[i + 1] = t; } return this; }
  part(mat: Mat, bone: string, vis = 0, uvScale = 1, relief?: MeshPart['relief']): MeshPart { return { pos: this.pos, tris: this.tris, mat, bone, vis, uvScale, relief }; }
}
export const shape = () => new Shape();
