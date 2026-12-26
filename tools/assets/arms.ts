// weapons, shields and carried gear. origin is the grip, +y towards the tip, +z the cutting edge or shield face.
import sharp from 'sharp';
import * as M from './mats.ts';
import type { Mat, Surf } from './mats.ts';
import { shape, type MeshPart } from './mesh3.ts';
import { clamp, mix, noise, smooth, type V3 } from './sdf.ts';

export type Prop = (lod: number) => MeshPart[];
const seg = (l: number, a = 8) => [a, Math.max(5, a - 2), 4, 3][l];
const ASH = '#8a6a45', DARKWOOD = '#5b3d26';

// ---------- pole arms
export type Tip = 'leaf' | 'long' | 'spike' | 'awl' | 'blade' | 'bill' | 'halberd' | 'trident' | 'naginata' | 'none' | 'lance';
export function spear(o: { len: number; grip?: number; tip?: Tip; r?: number; butt?: boolean; wood?: string; metal?: Mat; bone?: string; vis?: number; pennon?: string; tex?: number }): Prop {
  const { len, grip = len * 0.45, tip = 'leaf', r = 0.0125, butt = false, bone = 'weapon', vis = 1 } = o, w = M.wood(o.wood ?? ASH), m = o.metal ?? M.iron(), ts = o.tex ?? 0.45;
  return l => {
    const lo = -grip, hi = len - grip, out: MeshPart[] = []; const R = l >= 2 ? r * (1.25 + (l - 2) * 0.6) : r;
    out.push(shape().lathe(l === 0 ? [[R * 0.9, lo], [R, lo + len * 0.5], [R * 0.78, hi]] : [[R, lo], [R * 0.85, hi]], seg(l, 7)).part(w, bone, vis, ts * 0.6));
    const s = shape(), k = l >= 2 ? 1.6 : 1; const sock = () => { if (l < 2) s.lathe([[r * 1.25, hi - 0.09], [r * 1.05, hi + 0.01]], seg(l, 7)); };
    if (tip === 'leaf') { sock(); s.blade([[hi - 0.01, 0.006 * k, 0.006 * k, 0.006], [hi + 0.05, 0.022 * k, 0.022 * k, 0.006], [hi + 0.11, 0.019 * k, 0.019 * k, 0.005], [hi + 0.24, 0.001, 0.001, 0.001]]); }
    if (tip === 'long') { sock(); s.blade([[hi - 0.01, 0.006 * k, 0.006 * k, 0.006], [hi + 0.06, 0.026 * k, 0.026 * k, 0.006], [hi + 0.3, 0.018 * k, 0.018 * k, 0.005], [hi + 0.4, 0.001, 0.001, 0.001]]); }
    if (tip === 'spike') { sock(); s.blade([[hi - 0.02, 0.01 * k, 0.01 * k, 0.01], [hi + 0.05, 0.013 * k, 0.013 * k, 0.009], [hi + 0.17, 0.001, 0.001, 0.001]]); }
    if (tip === 'awl') s.lathe([[0.016 * k, hi - 0.16], [0.007 * k, hi - 0.08], [0.006 * k, hi + 0.42], [0.011 * k, hi + 0.46], [0.0005, hi + 0.54]], seg(l, 6)); // pilum shank
    if (tip === 'lance') { sock(); s.blade([[hi - 0.02, 0.008 * k, 0.008 * k, 0.008], [hi + 0.04, 0.016 * k, 0.016 * k, 0.008], [hi + 0.2, 0.001, 0.001, 0.001]]); }
    if (tip === 'naginata') { sock(); s.blade([[hi, 0.017, 0.012, 0.005], [hi + 0.2, 0.02, 0.013, 0.005, -0.004], [hi + 0.42, 0.024, 0.012, 0.004, -0.03], [hi + 0.54, 0.001, 0.001, 0.001, -0.075]]); }
    if (tip === 'trident') { sock(); for (const x of [-1, 0, 1]) s.tube([[0, hi, 0], [0, hi + 0.05, x * 0.07], [0, hi + 0.26, x * 0.075]], [0.007, 0.007, 0.002], 4); }
    if (tip === 'bill' || tip === 'halberd') { sock(); s.blade([[hi - 0.02, 0.012, 0.012, 0.008], [hi + 0.1, 0.012, 0.012, 0.008], [hi + 0.42, 0.001, 0.001, 0.001]]); const ax = tip === 'halberd' ? [[0.012, 0.0], [0.12, -0.07], [0.15, 0.02], [0.13, 0.12], [0.012, 0.07]] : [[0.012, -0.02], [0.07, -0.05], [0.075, 0.14], [0.15, 0.24], [0.06, 0.2], [0.012, 0.12]]; s.loft([ax.map(([z, y]) => [0.004, hi + y, z] as V3), ax.map(([z, y]) => [-0.004, hi + y, z] as V3)]); s.loft([[[0.004, hi + 0.06, -0.01], [0.004, hi + 0.0, -0.01], [0.001, hi + 0.01, -0.13]], [[-0.004, hi + 0.06, -0.01], [-0.004, hi + 0.0, -0.01], [-0.001, hi + 0.01, -0.13]]]); }
    if (butt && l < 3) s.lathe([[0.0005, lo - 0.18], [0.013 * k, lo - 0.05], [0.015 * k, lo + 0.03]], seg(l, 6));
    if (s.tris.length) out.push(s.part(m, bone, vis, 0.8));
    if (o.pennon && l < 3) out.push(shape().grid(l === 0 ? 5 : 2, 1, (u, v) => [Math.sin(u * 5) * 0.03 * u, hi - 0.1 - (v * 0.2 + u * 0.09 * (v < 0.5 ? 1 : -1)) * 1 - u * 0.06, -u * 0.5]).grid(l === 0 ? 5 : 2, 1, (u, v) => [Math.sin(u * 5) * 0.03 * u - 0.002, hi - 0.1 - (v * 0.2 + u * 0.09 * (v < 0.5 ? 1 : -1)) * 1 - u * 0.06, -u * 0.5], true).part(M.cloth(o.pennon, { tint: 0 }), bone, vis, 0.5));
    return out;
  };
}

// ---------- blades
export function sword(o: { len: number; w?: number; curve?: number; guard?: 'cross' | 'disc' | 'cup' | 'none' | 'wood' | 'knuckle'; grip?: number; tip?: number; leaf?: boolean; bone?: string; vis?: number; metal?: Mat; hilt?: Mat; single?: boolean; flare?: number }): Prop {
  const { len, w = 0.024, curve = 0, guard = 'cross', grip = 0.1, tip = 0.16, bone = 'weapon', vis = 1 } = o, m = o.metal ?? M.steel({ rough: 0.24, wear: 0.16 }), h = o.hilt ?? M.leather('#33221a'), g = M.brass();
  return l => {
    const k = l >= 2 ? 1.5 : 1, y0 = grip * 0.55, n = [6, 4, 2, 1][l], sec: [number, number, number, number, number?][] = []; const cz = (t: number) => -curve * t * t;
    for (let i = 0; i <= n; i++) { const t = (i / n) * (1 - tip), wd = (o.leaf ? w * (0.82 + 0.35 * Math.sin(Math.max(0, t - 0.2) * 3.6)) : w * mix(1, 0.78, t)) * (1 + (o.flare ?? 0) * smooth(0.5, 0.95, t)); sec.push([y0 + t * len, wd * k, wd * k * (o.single ? 0.75 : 1), 0.0035 * k, cz(t)]); }
    sec.push([y0 + len, 0.001, 0.001, 0.0008, cz(1) - (o.single ? w * 0.3 : 0)]); const out = [shape().blade(sec).part(m, bone, vis, 0.9)]; if (l === 3) return out;
    out.push(shape().lathe([[0.012 * k, -grip * 0.5], [0.0145 * k, -grip * 0.1], [0.012 * k, y0]], seg(l, 7), [0, 0, 0], 0.8, 1.15).part(h, bone, vis, 0.6));
    const s = shape(); if (guard === 'cross') s.box([0, y0, 0], [0.009, 0.008, w * 3.4]); if (guard === 'disc') s.lathe([[0.034, y0 - 0.004], [0.036, y0], [0.034, y0 + 0.004]], seg(l, 10)); if (guard === 'wood') s.lathe([[0.024, y0 - 0.012], [0.029, y0], [0.02, y0 + 0.008]], seg(l, 8)); if (guard === 'cup') s.lathe([[0.046, y0 - 0.03], [0.04, y0 - 0.004], [0.012, y0 + 0.012]], seg(l, 9));
    if (guard === 'knuckle') { s.box([0, y0, 0], [0.012, 0.006, 0.042]); if (l < 2) s.tube([[0, y0, 0.042], [0, y0 * 0.2, 0.058], [0, -grip * 0.45, 0.018]], [0.005, 0.006, 0.005], 5); }
    s.lathe([[0.006, -grip * 0.5 - 0.024], [0.017 * k, -grip * 0.5 - 0.012], [0.012 * k, -grip * 0.5 + 0.004]], seg(l, 7)); out.push(s.part(guard === 'wood' ? M.wood(ASH) : guard === 'cross' ? M.iron() : g, bone, vis, 0.7)); return out;
  };
}
export const katana = (o: { len?: number; vis?: number; bone?: string } = {}): Prop => sword({ len: o.len ?? 0.7, w: 0.0145, curve: 0.035, guard: 'disc', grip: 0.24, tip: 0.05, single: true, hilt: M.cloth('#20242c'), vis: o.vis ?? 1, bone: o.bone });

export function axe(o: { len: number; grip?: number; head?: number; vis?: number; type?: 'dane' | 'hand' | 'mace' | 'club' | 'pole' }): Prop {
  const { len, grip = len * 0.4, head = 0.13, vis = 1, type = 'dane' } = o; return l => {
    const hi = len - grip, k = l >= 2 ? 1.4 : 1, out = [shape().lathe([[0.015 * k, -grip], [0.0145 * k, hi]], seg(l, 6)).part(M.wood(type === 'club' ? DARKWOOD : ASH), 'weapon', vis, 0.35)]; const s = shape();
    if (type === 'mace') s.lathe([[0.012, hi - 0.1], [0.034 * k, hi - 0.06], [0.04 * k, hi - 0.02], [0.03 * k, hi + 0.02], [0.004, hi + 0.04]], seg(l, 6)); else if (type === 'club') { out.push(shape().lathe([[0.014, hi - 0.12], [0.03 * k, hi - 0.05], [0.042 * k, hi], [0.03 * k, hi + 0.045], [0.004, hi + 0.06]], seg(l, 7)).part(M.wood(DARKWOOD), 'weapon', vis, 0.7)); return out; }
    else { const h = head, y = hi - 0.05, pr: [number, number][] = type === 'hand' ? [[-0.015, -0.02], [0.03, -0.022], [h, -0.06], [h + 0.012, 0], [h, 0.045], [0.03, 0.02], [-0.015, 0.02]] : [[-0.018, -0.022], [0.04, -0.02], [h * 0.9, -0.1], [h + 0.02, 0], [h * 0.95, 0.12], [0.04, 0.03], [-0.018, 0.024]]; const f = (x: number, q: number) => pr.map(([z, yy]) => [x * (z > h * 0.7 ? 0.12 : 1), y + yy * q, z] as V3); s.loft([f(-0.011 * k, 1), f(0.011 * k, 1)]); if (type === 'pole') s.blade([[hi, 0.012, 0.012, 0.01], [hi + 0.22, 0.001, 0.001, 0.001]]); }
    out.push(s.part(M.steel({ rough: 0.36 }), 'weapon', vis, 0.9)); return out;
  };
}

// ---------- missiles
export function bow(o: { h: number; recurve?: boolean; long?: number; low?: number; color?: string; vis?: number; bone?: string }): Prop {
  const { h, recurve = false, low = 0.5, vis = 1, bone = 'off' } = o; return l => { // held in the off hand, string towards -z
    const n = [12, 8, 4, 3][l], a: V3[] = []; for (let i = 0; i <= n; i++) { const t = i / n * 2 - 1, y = t > 0 ? t * h * (1 - low) : t * h * low, q = Math.abs(t); a.push([0, y, recurve ? 0.03 - 0.16 * q * q * (1.9 - q * 1.25) - (q > 0.85 ? -(q - 0.85) * 0.35 : 0) : 0.0 - 0.17 * q * q * (h / 1.8)]); }
    const r = l >= 2 ? 0.014 : 0.012; const out = [shape().tube(a, a.map((_, i) => r * (1.15 - Math.abs(i / n * 2 - 1) * 0.6)), seg(l, 6)).part(M.wood(o.color ?? '#7a4f2a'), bone, vis, 0.5)];
    if (l < 3) { const st = M.flat('#d9ceb4', 0.9), w = l === 2 ? 0.004 : 0.0024; out.push(shape().tube([a[0], a[n]], w, 3).part(st, bone, 6, 0.15)); // slack string, then one that follows the drawing hand
      for (const e of [a[0], a[n]]) { const s = shape().loft([[[0, 0, w], [w, 0, -w], [-w, 0, -w]].map(q => [e[0] + q[0], e[1] + q[1], e[2] + q[2]] as V3), [[0, 0, w], [w, 0, -w], [-w, 0, -w]] as V3[]], true, false, false); out.push({ ...s.part(st, bone, 7, 0.05), bones: [bone, bone, bone, 'weapon', 'weapon', 'weapon'] }); } }
    return out;
  };
}
export const quiver = (o: { bone?: string; at?: V3; tilt?: number; color?: string; fletch?: string } = {}): Prop => l => {
  const [x, y, z] = o.at ?? [-0.1, 0.1, -0.12], t = o.tilt ?? 0.35, f = (p: V3): V3 => { const c = Math.cos(t), s = Math.sin(t); return [p[0] * c - p[1] * s + x, p[0] * s + p[1] * c + y, p[2] + z]; }; const out = [shape().lathe([[0.035, -0.3], [0.045, 0], [0.05, 0.24]], seg(l, 8)).map(f).part(M.leather(o.color ?? '#4e331f'), o.bone ?? 'extra', 0, 0.5)];
  if (l < 3) { const s = shape(); for (let i = 0; i < (l === 0 ? 7 : 3); i++) { const a = i * 2.4, r = 0.026; s.box([Math.cos(a) * r, 0.3, Math.sin(a) * r], [0.009, 0.05, 0.004]); } out.push(s.map(f).part(M.flat(o.fletch ?? '#d8d2c4', 0.9), o.bone ?? 'extra', 0, 0.4)); } return out;
};

export const arrow = (o: { len?: number; fletch?: string; vis?: number } = {}): Prop => l => { if (l === 3) return []; const L = o.len ?? 0.74, w = l === 2 ? 0.006 : 0.0042; return [shape().lathe([[w, 0], [w, L]], 4).part(M.wood(ASH), 'weapon', o.vis ?? 5, 0.3), shape().blade([[L - 0.01, 0.009, 0.009, 0.004], [L + 0.05, 0.001, 0.001, 0.001]]).part(M.iron(), 'weapon', o.vis ?? 5, 0.7), shape().box([0, 0.075, 0], [0.0016, 0.055, 0.013]).box([0, 0.075, 0], [0.013, 0.055, 0.0016]).part(M.flat(o.fletch ?? '#ddd6c6', 0.9), 'weapon', o.vis ?? 5, 0.5)]; };

// ---------- firearms. grip is the wrist of the stock, muzzle towards +y, sights towards -z
export function gun(o: { len: number; stock?: string; barrel?: number; bayonet?: number; bands?: number; lock?: 'match' | 'flint' | 'perc' | 'bolt' | 'lever' | 'smg'; full?: boolean; bone?: string; vis?: number; metal?: Mat; mag?: 'box' | 'drum' | 'top'; brass?: boolean; bvis?: number }): Prop {
  const { len, barrel = 0.0105, bands = 3, lock = 'flint', full = true, bone = 'weapon', vis = 1 } = o, w = M.wood(o.stock ?? '#5a3820'), m = o.metal ?? (lock === 'bolt' || lock === 'lever' ? M.metal('#474a50', { rough: 0.42, wear: 0.3 }) : M.iron({ rough: 0.4 })), br = o.brass ? M.brass() : m;
  return l => {
    const but = -0.36, mz = len + but, k = l >= 2 ? 1.35 : 1, n = seg(l, 8), out: MeshPart[] = []; const rect = (y: number, hw: number, z0: number, z1: number): V3[] => [[-hw * k, y, z0], [-hw * k, y, z1], [hw * k, y, z1], [hw * k, y, z0]]; // z grows downwards from the sights
    const fore = full ? mz - (lock === 'bolt' ? 0.09 : 0.1) : mz * 0.52; const s = shape(); s.loft(l === 3 ? [rect(but, 0.02, 0.035, 0.12), rect(-0.02, 0.016, 0.012, 0.05), rect(fore, 0.013, 0.0, 0.025)] : [rect(but, 0.021, 0.036, 0.15), rect(but + 0.05, 0.021, 0.03, 0.138), rect(-0.06, 0.017, 0.014, 0.062), rect(0.03, 0.018, 0.004, 0.05), rect(0.16, 0.02, -0.004, 0.036), rect(fore, 0.0135, 0.0, 0.022)]); out.push(s.part(w, bone, vis, 0.55));
    const b = shape(); b.lathe([[barrel * 1.35 * k, 0.07], [barrel * k, mz]], n, [0, 0, -0.004]); if (l < 2 && bands) for (let i = 0; i < bands; i++) { const y = mix(0.3, fore - 0.02, bands > 1 ? i / (bands - 1) : 1); b.loft([rect(y - 0.011, 0.016, -0.017, 0.026), rect(y + 0.011, 0.016, -0.017, 0.026)]); } out.push(b.part(m, bone, vis, 0.45));
    if (l < 3) { const q = shape(); if (lock === 'flint' || lock === 'match' || lock === 'perc') { q.box([-0.021 * k, 0.09, 0.012], [0.005, 0.075, 0.017]); if (l === 0) { q.box([-0.026, 0.065, -0.022], [0.006, 0.012, 0.024]); if (lock === 'flint') q.box([-0.024, 0.125, -0.016], [0.007, 0.006, 0.02]); } } if (lock === 'bolt') { q.box([0, 0.1, -0.008], [0.014, 0.09, 0.012]); if (l === 0) q.tube([[-0.012, 0.06, -0.006], [-0.05, 0.05, 0.012]], [0.005, 0.008], 5); q.box([0, 0.12, 0.052], [0.012, 0.045, 0.024]); } if (lock === 'smg') { q.box([0, 0.12, 0], [0.02, 0.15, 0.022]); }
      if (o.mag === 'box') q.box([0, 0.2, 0.13], [0.012, 0.022, 0.1]); if (o.mag === 'drum') q.map(p => p).loft([-1, 1].map(e => Array.from({ length: l === 0 ? 12 : 7 }, (_, i) => { const a = (i / (l === 0 ? 12 : 7)) * Math.PI * 2 * -1; return [Math.sin(a) * 0.078, 0.22 + e * 0.022, 0.1 + Math.cos(a) * 0.078] as V3; })));
      if (l === 0) q.tube([[0, -0.03, 0.055], [0, 0.0, 0.085], [0, 0.07, 0.083], [0, 0.1, 0.05]], 0.004, 4); if (q.tris.length) out.push(q.part(br, bone, vis, 0.7)); }
    if (o.bayonet) { const y = mz - 0.05, e = o.bayonet; out.push(shape().blade([[y, 0.009 * k, 0.009 * k, 0.006, 0.02], [y + 0.07, 0.011 * k, 0.011 * k, 0.006, 0.026], [y + e, 0.001, 0.001, 0.001, 0.022]]).part(M.steel({ rough: 0.22 }), bone, o.bvis ?? vis, 0.7)); }
    return out;
  };
}
export const pistol = (o: { vis?: number; bone?: string } = {}): Prop => l => [shape().loft([[-0.012, -0.07, 0.045], [-0.012, -0.07, 0.075], [0.012, -0.07, 0.075], [0.012, -0.07, 0.045]].reduce<V3[][]>((a, p) => { a[0].push(p as V3); return a; }, [[]]).concat([[[-0.012, 0.03, 0.0], [-0.012, 0.03, 0.035], [0.012, 0.03, 0.035], [0.012, 0.03, 0.0]], [[-0.01, 0.2, -0.004], [-0.01, 0.2, 0.018], [0.01, 0.2, 0.018], [0.01, 0.2, -0.004]]])).part(M.wood('#4c2f1c'), o.bone ?? 'weapon', o.vis ?? 1, 0.8), shape().lathe([[0.01, 0.03], [0.008, 0.3]], seg(l, 6), [0, 0, -0.008]).part(M.iron(), o.bone ?? 'weapon', o.vis ?? 1, 0.6)];

export function crossbow(vis = 1): Prop {
  return l => { const n = [10, 6, 4, 3][l], a: V3[] = []; for (let i = 0; i <= n; i++) { const t = i / n * 2 - 1; a.push([t * 0.38, 0.42 - 0.11 * t * t, -0.012]); } const out = [shape().box([0, 0.1, 0.02], [0.021, 0.38, 0.024], 0.85).part(M.wood('#6b4526'), 'weapon', vis, 0.6), shape().tube(a, a.map((_, i) => 0.014 - Math.abs(i / n * 2 - 1) * 0.006), seg(l, 5)).part(M.wood('#4d3420'), 'weapon', vis, 0.5)]; if (l < 2) out.push(shape().tube([a[0], [0, 0.2, -0.014], a[n]], 0.0025, 3).part(M.flat('#cbbf9f'), 'weapon', vis, 0.3), shape().tube([[-0.05, 0.47, 0.02], [-0.045, 0.56, 0.02], [0.045, 0.56, 0.02], [0.05, 0.47, 0.02]], 0.006, 5).part(M.iron(), 'weapon', vis, 0.5)); return out; };
}

// ---------- shields
export interface Art { w: number; h: number; px: Uint8Array }
export const art = async (svg: string, w = 512, h = 512): Promise<Art> => ({ w, h, px: new Uint8Array(await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${svg}</svg>`)).resize(w, h).modulate({ saturation: 0.8, brightness: 0.93 }).ensureAlpha().raw().toBuffer()) });
export const artMat = (a: Art, uv: (s: Surf) => [number, number], o: { rough?: number; wear?: number; metal?: number; under?: Mat; tint?: number } = {}): Mat => s => {
  const [u, v] = uv(s), x = Math.floor(clamp(u, 0, 0.9999) * a.w), y = Math.floor(clamp(1 - v, 0, 0.9999) * a.h), p = (x + y * a.w) * 4, al = a.px[p + 3] / 255; const n = noise(s.lx * 14, s.ly * 14, 3) * 0.6 + noise(s.lx * 45, s.ly * 45, 7) * 0.4, sc = smooth(0.3, 0.42, n + (o.wear ?? 0.1) * 0.5);
  if (o.under) o.under(s); else { s.r = 0.45; s.g = 0.34; s.b = 0.22; s.rough = 0.8; s.metal = 0; s.tint = 0; } const k = al * (1 - sc * 0.75), g = 1 + n * 0.22; s.r = mix(s.r, clamp((a.px[p] / 255) * g), k); s.g = mix(s.g, clamp((a.px[p + 1] / 255) * g), k); s.b = mix(s.b, clamp((a.px[p + 2] / 255) * g), k); s.rough = mix(s.rough, (o.rough ?? 0.62) + n * 0.15, k); s.metal = mix(s.metal, o.metal ?? 0, k); s.tint = (o.tint ?? 0) * k;
};
const planks = M.wood('#7d5f3e', 'y');
// outline: half width at height t (0 bottom..1 top); bends around y by the given radius
export function shield(o: { h: number; w: number; outline?: (t: number) => number; bend?: number; dish?: number; face: Mat; rim?: Mat; boss?: Mat | null; bossR?: number; cy?: number; dz?: number; back?: Mat; spine?: Mat; thick?: number; rimW?: number; rows?: number; vis?: number; bone?: string }): Prop {
  const { h, w, bend = 0, dish = 0, cy = 0, dz = 0.075, bossR = 0.085, thick = 0.012, rimW = 0.014, vis = 4, bone = 'off' } = o, ol = o.outline ?? (() => 1), back = o.back ?? planks;
  return l => {
    const nu = [10, 7, 3, 2][l], nv = o.rows ? [o.rows, Math.ceil(o.rows * 0.7), Math.ceil(o.rows * 0.4), 2][l] : [12, 8, 4, 2][l]; const P = (u: number, v: number, off: number): V3 => { const x = (u * 2 - 1) * w * 0.5 * Math.max(0.001, ol(v)), y = (v - 0.5) * h; const zb = bend ? bend - Math.sqrt(Math.max(1e-6, bend * bend - x * x)) : 0, r = Math.hypot(x / (w * 0.5), y / (h * 0.5)); return [x, y + cy, dz - zb - dish * r * r + off]; };
    const out = [shape().grid(nu, nv, (u, v) => P(u, v, 0)).part(o.face, bone, vis, 1.05), shape().grid(l < 2 ? nu : 2, l < 2 ? nv : 2, (u, v) => P(u, v, l >= 2 ? -0.004 : -thick), true).part(back, bone, vis, 0.5)];
    if (l < 2) { const ring: V3[] = [], N = l === 0 ? 40 : 20; const edge = (t: number): V3 => { const q = t * 4; if (q < 1) return P(q, 0, -thick / 2); if (q < 2) return P(1, q - 1, -thick / 2); if (q < 3) return P(3 - q, 1, -thick / 2); return P(0, 4 - q, -thick / 2); }; const pts: V3[] = [], L = [0]; for (let i = 0; i <= 400; i++) pts.push(edge((i % 400) / 400)); for (let i = 1; i <= 400; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2])); for (let i = 0, j = 0; i <= N; i++) { const q = (i / N) * L[400]; while (j < 399 && L[j + 1] < q) j++; ring.push(pts[j]); } out.push(shape().tube(ring, rimW * 0.62, l === 0 ? 5 : 4).part(o.rim ?? M.leather('#4d3522'), bone, vis, 0.55)); }
    if (o.boss && l < 3) out.push(shape().lathe([[bossR * 1.35, 0], [bossR, 0.006], [bossR * 0.92, 0.03], [bossR * 0.55, 0.062], [0.002, 0.074]], [14, 9, 5][l]).map(p => [p[0], p[2] + cy, p[1] + dz + 0.001]).flip().part(o.boss, bone, vis, 1));
    if (o.spine && l < 2) { const s: V3[] = []; for (let i = 0; i <= 8; i++) s.push(P(0.5, 0.03 + (i / 8) * 0.94, 0.006)); out.push(shape().tube(s, s.map((_, i) => 0.006 + 0.012 * Math.sin((i / 8) * Math.PI)), 5).part(o.spine, bone, vis, 0.6)); }
    return out;
  };
}
export const OUT = {
  round: (t: number) => Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)),
  oval: (t: number) => Math.pow(Math.max(0, 1 - Math.abs(2 * t - 1) ** 2.3), 1 / 2.3),
  kite: (t: number) => (t > 0.72 ? Math.sqrt(Math.max(0, 1 - ((t - 0.72) / 0.28) ** 2)) : Math.pow(t / 0.72, 0.62)),
  heater: (t: number) => (t > 0.45 ? 1 : Math.pow(Math.max(t, 0) / 0.45, 0.55)),
  hex: (t: number) => (t < 0.2 ? 0.45 + t * 2.75 : t > 0.8 ? 0.45 + (1 - t) * 2.75 : 1),
  zulu: (t: number) => Math.pow(Math.max(0, Math.sin(Math.PI * clamp(t * 0.98 + 0.01))), 0.62),
  crescent: (t: number) => Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)),
};
export const faceUV = (w: number, h: number, cy = 0) => (s: Surf): [number, number] => [s.lx / w + 0.5, (s.ly - cy) / h + 0.5];

// ---------- odds and ends hung on the body, positioned from the chest joint
export const lump = (mat: Mat, c: V3, h: V3, o: { taper?: number; bone?: string; uv?: number; far?: boolean } = {}): Prop => l => (l === 3 && !o.far ? [] : [shape().box(c, h, o.taper ?? 1).part(mat, o.bone ?? 'extra', 0, o.uv ?? 0.7)]);
export const roll = (mat: Mat, a: V3, b: V3, r: number, bone = 'extra'): Prop => l => [shape().tube([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], b], r, seg(l, 8)).part(mat, bone, 0, 0.5)];
export const pole = (o: { len: number; grip?: number; top?: MeshPart[]; r?: number; wood?: string }): Prop => l => [shape().lathe([[o.r ?? 0.016, -(o.grip ?? 1)], [(o.r ?? 0.016) * 0.8, o.len - (o.grip ?? 1)]], seg(l, 7)).part(M.wood(o.wood ?? ASH), 'weapon', 1, 0.3)];
