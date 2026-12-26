// clothes, armour and headgear, all shaped around the body field.
import { B, type BoneName } from '../../src/shared/rig.ts';
import type { BodyField, Near } from './bodyfield.ts';
import type { Part, Weights } from './build.ts';
import * as M from './mats.ts';
import type { Bump, Mat, Surf } from './mats.ts';
import { box, clamp, cut, ellipsoid, fbm, inter, limb, mirrorX, mix, noise, plane, rot, smax, smin, smooth, sunion, torus, tube, union, v3, type Sdf, type V3 } from './sdf.ts';

export const HC: V3 = [0, 1.665, 0.055]; // middle of the skull
const CZ = 0.035;                         // torso centre line

const LEGS = new Set(['trousers', 'shoes', 'wraps', 'greaves', 'gaiters', 'legs', 'leggings']);
const NOTLEGS = new Set(['skin', 'eyes', 'hair', 'beard', 'tache', 'sole', 'cloak', 'plume', 'crest', 'crestbox', 'helmet', 'coif', 'belt', 'flap', 'brief', 'wings']);
// layers ask each other for their shape at the same point over and over, so each one remembers its last answer
const once = (f: Sdf): Sdf => { let a = NaN, b = NaN, c = NaN, v = 0; return (x, y, z) => { if (x !== a || y !== b || z !== c) { v = f(x, y, z); a = x; b = y; c = z; } return v; }; };
export class Kit {
  S: V3; E: V3; W: V3; H: V3; K: V3; A: V3;
  near: Near = { u: 0, v: 0, bi: [], bw: [], dist: 0 };
  f: BodyField;
  constructor(body: BodyField) { this.f = { ...body, clothD: once(body.clothD), skinD: once(body.skinD) }; const f = body, j = f.human.joints; this.S = v3(j[B.uarmL]); this.E = v3(j[B.farmL]); this.W = v3(j[B.handL]); this.H = v3(j[B.thighL]); this.K = v3(j[B.shinL]); this.A = v3(j[B.footL]); }

  // ---------- skinning rules
  body: Weights = (x, y, z) => { this.f.nearest(x, y, z, this.near); return this.near.bi.map((b, i) => [b, this.near.bw[i]]); };
  // cloth ends at the wrist and the ankle, so a bent hand or foot must not drag the cuff along
  cloth: Weights = (x, y, z) => this.body(x, y, z).map(([b, w]): [number, number] => [b === B.handL ? B.farmL : b === B.handR ? B.farmR : b === B.footL ? B.shinL : b === B.footR ? B.shinR : b, w]);
  rigid = (b: BoneName): Weights => () => [[B[b], 1]];
  side = (l: BoneName, r: BoneName): Weights => x => [[x > 0 ? B[l] : B[r], 1]];
  skirt: Weights = (x, y, z) => {
    if (y > 1.0) return this.body(x, y, z);
    const leg = 0.8 * smooth(0.99, 0.7, y), lr = smooth(-0.1, 0.1, x), shin = 0.55 * smooth(0.56, 0.3, y); const out: [number, number][] = [[B.pelvis, 1 - leg]];
    for (const [t, s, k] of [[B.thighL, B.shinL, lr], [B.thighR, B.shinR, 1 - lr]]) { out.push([t, leg * k * (1 - shin)]); out.push([s, leg * k * shin]); } return out;
  };
  // what hangs down the back swings by itself, what lies on the shoulders goes with them
  cloakW: Weights = (x, y, z) => { const k = smooth(1.42, 1.12, y), on = smooth(0.1, 0.19, Math.abs(x)) * smooth(1.2, 1.36, y), out: [number, number][] = [[B.chest, (1 - k) * (1 - on)], [B.extra, k * (1 - on)]]; if (on > 0) for (const [b, w] of this.body(x, y, z)) out.push([b === B.farmL || b === B.handL ? B.uarmL : b === B.farmR || b === B.handR ? B.uarmR : b === B.head || b === B.neck ? B.chest : b, w * on]); return out; };

  // ---------- body coordinates
  // distance along the arm: 0 shoulder, 1 elbow, 2 wrist. returns -1 away from the arm
  off = 0; // how far the last point was from the middle of the upper arm
  private last = [NaN, NaN, NaN, 0, 0];
  arm = (x: number, y: number, z: number): number => { const q = this.last; if (q[0] !== x || q[1] !== y || q[2] !== z) { q[3] = this.along(x, y, z); q[4] = this.off; q[0] = x; q[1] = y; q[2] = z; } this.off = q[4]; return q[3]; };
  private along(x: number, y: number, z: number): number {
    x = Math.abs(x); const { S, E, W } = this; const f = (a: V3, b: V3) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = d[0] * d[0] + d[1] * d[1] + d[2] * d[2]; const t = ((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / l, c = clamp(t); return [t, Math.hypot(x - a[0] - d[0] * c, y - a[1] - d[1] * c, z - a[2] - d[2] * c)]; };
    const [t1, d1] = f(S, E), [t2, d2] = f(E, W); this.off = d1 <= d2 ? d1 : 0; if (Math.min(d1, d2) > 0.12) return -1; return d1 <= d2 ? Math.min(t1, 1) : 1 + Math.max(t2, 0);
  }
  sleeve = (end: number): Sdf => (x, y, z) => { const t = this.arm(x, y, z); return t < -0.5 ? (Math.abs(x) > 0.33 && y < 1.22 ? 0.1 : -0.1) : Math.abs(x) < 0.25 && y < 1.4 ? Math.min((t - end) * 0.24, (0.1 - this.off) * 0.7) : (t - end) * 0.24; }; // the arm hole ends just below the armpit
  neck = (h = 1.487, slope = 0.32): Sdf => (_x, y, z) => (y + slope * (z - 0.02) - h) / Math.hypot(1, slope);
  leg = (y: number) => (y > this.K[1] ? (this.H[1] - y) / (this.H[1] - this.K[1]) : 1 + (this.K[1] - y) / (this.K[1] - this.A[1]));
  // offset torso with optional sleeves, above a waist line
  torso = (off: number, sleeveEnd: number, low: number, neck = 1.487, slope = 0.32, tight = false): Sdf => { const s = this.sleeve(sleeveEnd), n = this.neck(neck, slope), c = tight ? this.f.skinD : this.f.clothD; return (x, y, z) => smax(smax(smax(c(x, y, z) - off, s(x, y, z), 0.008), n(x, y, z), 0.006), low - y, 0.006); };
  // bell shape from the waist down
  bell = (top: number, hem: number, a0: number, b0: number, a1: number, b1: number, pleats = 12, amp = 0.012, slit = 0): Sdf => (x, y, z) => {
    const t = clamp((top - y) / (top - hem)), a = mix(a0, a1, t), b = mix(b0, b1, t), cz = CZ - 0.004 * t, u = x / a, v = (z - cz) / b, r = Math.hypot(u, v), an = Math.atan2(u, v);
    const w = pleats ? (Math.sin(an * pleats + noise(an * 2, 1.7, 3) * 3) * 0.7 + noise(an * 5, y * 4, 2) * 0.9) * amp * smooth(0, 0.8, t) : 0;
    let d = (r - 1) * Math.min(a, b) - w; if (slit) { const q = Math.abs(an) * a - 0.004 - t * slit; d = Math.max(d, v > 0 ? -q : d); } return Math.max(d, hem + Math.sin(an * 5 + 1) * 0.006 - y, y - top - 0.02);
  };
  worn: Part[] = []; // everything made so far
  // what is worn so far, for things that lie on top of it
  outside(): Sdf { const P = this.worn.filter(p => !this.onHead(p) && p.name !== 'belt'); return (x, y, z) => { let d = 9; for (const p of P) d = Math.min(d, p.f(x, y, z)); return d; }; }
  onHead = (p: Part): boolean => p.w(0, 0.5, 0)[0]?.[0] === B.head;
  // the body and whatever is already worn around the hips and legs, which a skirt has to go around
  legs(): Sdf { const n = this.worn.length; return (x, y, z) => { let d = this.f.skinD(x, y, z); this.worn.forEach((p, i) => { if (LEGS.has(p.name) || (i < n && !NOTLEGS.has(p.name))) d = Math.min(d, p.f(x, y, z)); }); return d; }; }
  part = (name: string, f: Sdf, mat: Mat, w: Weights = this.body, o: Partial<Part> = {}): Part => { const p = { name, f: once(f), mat, w, ...o }; this.worn.push(p); return p; };

  // ---------- skin and hair
  skin(paint?: [Mat, (s: Surf) => number][]): Part { return this.part('skin', this.f.skinD, paint ? M.layers(M.skin(), ...paint) : M.skin()); }
  eyes(iris = '#4a2f1a'): Part {
    const e = this.f.human.eyes, c = M.hex(iris);
    return this.part('eyes', union(...e.map(q => { const p = v3(q.c); p[2] += 0.0016; return (x: number, y: number, z: number) => Math.hypot(x - p[0], y - p[1], z - p[2]) - q.r; })), s => { const q = e[s.x > 0 ? 0 : 1].c, a = Math.hypot(s.x - q.x, s.y - q.y); const k = 1 - smooth(0.0058, 0.0066, a), p = 1 - smooth(0.0024, 0.003, a); s.r = mix(0.72, c[0], k) * (1 - p); s.g = mix(0.68, c[1], k) * (1 - p); s.b = mix(0.64, c[2], k) * (1 - p); s.rough = 0.2; s.metal = 0; s.tint = 0; }, this.rigid('head'), { far: false });
  }
  hair(color: string, len = 0.012, nape = 0): Part {
    const pl = plane([0, 1.703, 0.146], [0, -0.79, 0.61]), c = this.f.clothD;
    return this.part('hair', (x, y, z) => { const n = noise(x * 70, y * 24, z * 70) * 0.006 + noise(x * 26, y * 14, z * 26) * 0.008; const side = smooth(0.05, 0.085, Math.abs(x)) * 0.02, fall = nape > 0.06 ? Math.max(Math.abs(x) - 0.095 - n * 1.5 - smooth(1.45, 1.55, y) * 0.03, y < 1.53 ? z - 0.035 : -1) : -1; return Math.max(fall, c(x, y, z) - len - n * Math.min(1, len / 0.012), pl(x, y, z) + side - nape * smooth(0.06, -0.02, z), 1.5 - nape * 0.6 - y); }, M.hair(color), this.rigid('head'), { bump: (x, y, z) => noise(x * 240, y * 30, z * 240) * 0.0016, layer: len > 0.024 && nape > 0.15 ? 23 : 1 }); // long loose hair falls over the clothes
  }
  // two plaits that hang in front of the shoulders
  braids(color: string, tie: string): Part {
    const f = mirrorX(sunion(0.012, limb([0.083, 1.63, 0.035], [0.092, 1.52, 0.085], 0.016, 0.017), limb([0.092, 1.52, 0.085], [0.084, 1.4, 0.158], 0.017, 0.016), limb([0.084, 1.4, 0.158], [0.082, 1.265, 0.168], 0.016, 0.011)));
    return this.part('braids', f, M.over(M.hair(color), M.cloth(tie), s => 1 - smooth(1.325, 1.33, s.y)), (_x, y) => { const k = smooth(1.46, 1.58, y); return [[B.head, k], [B.chest, 1 - k]]; }, { bump: (_x, y) => 0.004 * Math.abs(Math.sin(y * 150)), layer: 24 });
  }
  beard(color: string, len = 0.012): Part {
    this.tone = color;
    const c = this.f.clothD, chin = ellipsoid([0, 1.552 - len * 0.9, 0.122 + len * 0.15], [0.036 + len * 0.35, 0.03 + len * 1.25, 0.03 + len * 0.25]), tash = mirrorX(limb([0.003, 1.602, 0.171], [0.03, 1.592, 0.151], 0.0065, 0.005)), pl = plane([0, 1.5835, 0.17], [0, 0.98, 0.2]), side = plane([0, 1.56, 0.035], [0, 0.35, -1]);
    return this.part('beard', (x, y, z) => { const n = noise(x * 80, y * 26, z * 80) * 0.004; const jaw = Math.max(c(x, y, z) - 0.005 - len * 0.35 - n, 1.505 - y); const mouth = Math.hypot(x / 0.027, (y - 1.5885) / 0.0088) - 1; const b = Math.max(smin(jaw, chin(x, y, z) - n, 0.02), pl(x, y, z) - smooth(0.02, 0.058, Math.abs(x)) * 0.046, side(x, y, z), z > 0.13 ? -mouth * 0.0085 : -1); return len > 0.011 ? Math.min(b, tash(x, y, z) - n * 0.4) : b; }, M.hair(color), this.rigid('head'), { bump: (x, y, z) => noise(x * 230, y * 26, z * 230) * 0.0018, far: len > 0.02 });
  }
  moustache(color: string, w = 0.03): Part { this.tone = color; const f = mirrorX(limb([0.003, 1.6, 0.172], [w, 1.594 - w * 0.15, 0.156 - w * 0.25], 0.007, 0.004)); return this.part('tache', f, M.hair(color), this.rigid('head'), { far: false }); }

  // ---------- clothes
  tunic(o: { mat: Mat; hem?: number; sleeve?: number; loose?: number; flare?: number; pleats?: number; neck?: number; slope?: number; bump?: Bump; amp?: number; cuff?: number; slit?: number; name?: string; waist?: number; under?: boolean }): Part {
    const { mat, hem = 0.56, sleeve = 0.62, loose = 0.013, flare = 0.05, pleats = 11, amp = 0.012, cuff = 0.006, waist = 1.04 } = o, k = this; k.cover = Math.min(k.cover, hem);
    const u = o.under ? 0.5 : 1, lo = o.under ? 0.001 : loose, fl = flare * (o.under ? 0.42 : 1); // worn under armour, so keep it slim
    const t = k.torso(0, sleeve, waist - 0.03, o.neck, o.slope, o.under), sk = k.bell(waist, hem, 0.15 + lo, 0.108 + lo, 0.175 + lo + fl, 0.135 + lo + fl, pleats, amp * u, o.slit); const fold = M.foldBump(0.005, 9, 4);
    const legs = k.legs(), wide = (x: number, y: number, z: number, d: number) => { // the skirt lies on thighs and trousers that stick out of its plain shape
      if (d < -0.03 || d > 0.07 || y > waist - 0.02 || y < hem || Math.abs(x) > 0.34) return d; if (o.slit && z > CZ && Math.abs(Math.atan2(x / 0.17, (z - CZ) / 0.13)) * 0.17 < 0.012 + o.slit) return d; return smin(d, Math.max(legs(x, y, z) - 0.0065, hem - y), 0.012); };
    const f: Sdf = (x, y, z) => { const a = k.arm(x, y, z), g = a > 0 ? cuff * smooth(0.1, sleeve, a) : 0; const d = o.under && (a < 0.12 || y > 1.36) ? t(x, y, z) - 0.004 : t(x, y, z) - loose - g - fold(x, y, z) * smooth(0, 0.02, loose); return y > waist + 0.08 ? d : smin(d, wide(x, y, z, sk(x, y, z)), 0.022); };
    return k.part(o.name ?? 'tunic', f, mat, (x, y, z) => (y < 1.0 && Math.abs(x) < 0.34 ? k.skirt(x, y, z) : k.cloth(x, y, z)), { bump: o.bump ?? M.foldBump(0.0035, 24, 9) });
  }
  // long robe or coat skirt with wide sleeves
  sleeves(mat: Mat, r0: number, r1: number, end = 1.9, drop = 0): Part {
    const { S, E, W } = this, e2: V3 = [mix(E[0], W[0], end - 1), mix(E[1], W[1], end - 1) - drop, mix(E[2], W[2], end - 1)]; const f = mirrorX(sunion(0.03, limb(S, E, r0, mix(r0, r1, 0.5)), limb(E, e2, mix(r0, r1, 0.5), r1))); const pl = this.sleeve(end), fold = M.foldBump(0.006, 12, 12);
    return this.part('sleeves', (x, y, z) => smax(f(x, y, z) - fold(x, y, z), pl(x, y, z), 0.01), mat, this.cloth, { bump: M.foldBump(0.004, 26, 18) });
  }
  belt(mat: Mat, y = 1.045, h = 0.02, off = 0.021): Part { const c = this.f.clothD; return this.part('belt', (x, yy, z) => smax(c(x, yy, z) - off, Math.max(Math.abs(yy - y - z * 0.05) - h, Math.abs(x) - 0.3), 0.005), mat); }
  cover = 9; // lowest hem worn over the legs
  tucked = 0; // top of the boots, which trousers go into
  wrapped = 0; // top of the gaiters or bindings, which hold them tight
  tone = ''; // colour of beard or moustache
  trousers(o: { mat: Mat; loose?: number; end?: number; knee?: number; ankle?: number; bump?: Bump; top?: number; layer?: number }): Part {
    const { mat, loose = 0.012, end = 0.09, knee = 0.066, ankle = 0.055, top = 1.05 } = o, { H, K, A } = this; const l = mirrorX(sunion(0.03, limb([H[0], 0.86, H[2] + 0.012], [K[0], K[1], K[2] + 0.004], 0.088, knee), limb([K[0], K[1], K[2] + 0.004], [A[0], A[1], A[2] - 0.004], knee, ankle))); const c = this.f.clothD, fold = M.foldBump(0.007, 11, 12);
    return this.part('trousers', (x, y, z) => { if (Math.abs(x) > 0.32) return 0.1; let u = this.cover < 0.9 ? 1 - smooth(this.cover - 0.05, this.cover + 0.09, y) : 1; if (this.wrapped > end + 0.03) u *= smooth(this.wrapped - 0.02, this.wrapped + 0.09, y); const lo = mix(0.004, loose, u); const d = smin(c(x, y, z) - lo, l(x, y, z) - loose * 0.55 + (1 - u) * 0.05, 0.02) - fold(x, y, z) * clamp(loose / 0.012) * u; return Math.max(d, Math.max(end, this.tucked) - y, y - top); }, mat, this.cloth, { bump: o.bump ?? M.foldBump(0.0036, 22, 20), layer: o.layer });
  }
  // cloth or leather strips wound round the lower leg
  wraps(mat: Mat, y0 = 0.1, y1 = 0.47, off = 0.011, knit = false): Part { this.wrapped = Math.max(this.wrapped, y1); const c = this.f.clothD; return this.part('wraps', (x, y, z) => (Math.abs(x) > 0.32 ? 0.1 : Math.max(c(x, y, z) - off, y0 - y, y - y1)), mat, this.cloth, { bump: knit ? undefined : (x, y, z) => { const a = Math.atan2(Math.abs(x) - 0.17, z - 0.02), t = (y + a * 0.008) / 0.046; return 0.003 * (t - Math.floor(t)); } }); }
  shoes(mat: Mat, top = 0.1, off = 0.006, bump?: Bump): Part {
    const c = this.f.clothD, f = mirrorX(sunion(0.035, limb([0.193, 0.04, -0.01], [0.214, 0.034, 0.168], 0.044, 0.039), limb([0.196, 0.07, 0.012], [0.193, 0.11, 0.014], 0.044, 0.046))); const sole = M.hex('#1d1712');
    return this.part('shoes', (x, y, z) => { if (Math.abs(x) > 0.32) return 0.1; const d = smin(c(x, y, z) - off, f(x, y, z), 0.02); return Math.max(d, -0.002 - y, y - top); }, s => { mat(s); if (s.y < 0.016) M.paint(s, sole, 1 - smooth(0.01, 0.016, s.y)); }, this.body, { bump });
  }
  boots(mat: Mat, top = 0.42, off = 0.011): Part { this.tucked = top - 0.03; return this.shoes(mat, top, off, (x, y, z) => 0.004 * noise(x * 30, y * 55, z * 30) * smooth(0.24, 0.08, y)); }
  sandals(color = '#4a2c18'): [Mat, (s: Surf) => number] {
    return [M.leather(color), s => { const x = Math.abs(s.x), y = s.y, z = s.z; if (y > 0.24 || x > 0.32) return 0; let m = 0; for (const q of [0.03, 0.075, 0.12]) m = Math.max(m, M.band(z + (0.09 - y) * 0.6, q, q + 0.014) * (y < 0.11 ? 1 : 0)); for (const q of [0.1, 0.14, 0.185]) m = Math.max(m, M.band(y, q, q + 0.013)); m = Math.max(m, M.band(x - 0.2 + (z - 0.02) * -0.05, -0.006, 0.006) * (z > 0.04 && y > 0.05 ? 1 : 0)); return Math.max(m, 1 - smooth(0.012, 0.016, y)); }];
  }
  sole(color = '#3a2415'): Part { return this.part('sole', mirrorX((x, y, z) => { const t = clamp((z + 0.03) / 0.22), w = mix(0.036, 0.046, t); return Math.max(Math.hypot((x - mix(0.193, 0.214, t)) / w, Math.max(0, Math.abs(z - 0.075) - 0.075) / 0.045) * 0.04 - 0.04, Math.abs(y - 0.004) - 0.008); }), M.leather(color), this.body, { far: false }); }
  cloak(o: { mat: Mat; hem?: number; width?: number; pin?: Mat | null; at?: number }): Part { // pin: the brooch, at: how far right of the throat it sits
    const { mat, hem = 0.42, width = 0.2, pin = M.metal(M.GOLD, { rough: 0.3 }), at: px = 0 } = o, c = this.f.clothD, sl = this.sleeve(0.36);
    const P = this.worn.filter(p => p.name !== 'cloak' && !this.onHead(p)), under = (x: number, y: number, z: number) => { let d = 9; for (const p of P) d = Math.min(d, p.f(x, y, z)); return d; };
    const NX = 32, NY = 64, at = (i: number, j: number) => [(i / (NX - 1) - 0.5) * 0.76, 0.1 + (j / (NY - 1)) * 1.4]; let back: Float32Array | null = null; // how far everything underneath sticks out behind, so the cloth lies on top of it
    const drape = () => { let g = new Float32Array(NX * NY).fill(9); for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const [x, y] = at(i, j); if (y < hem - 0.05) continue; for (let z = -0.34; z < 0.02; ) { const d = under(x, y, z); if (d < 0.002) { g[i + j * NX] = z; break; } z += Math.max(0.004, d * 0.7); } }
      for (let j = NY - 2; j >= 0; j--) for (let i = 0; i < NX; i++) if (g[i + (j + 1) * NX] < 5) g[i + j * NX] = Math.min(g[i + j * NX], g[i + (j + 1) * NX] + 0.0025); // from there it hangs straight down
      for (let it = 0; it < 3; it++) { const n = g.slice(); for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { let m = 9, s = 0, c = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const p = Math.min(NX - 1, Math.max(0, i + a)) + Math.min(NY - 1, Math.max(0, j + b)) * NX; m = Math.min(m, g[p]); if (g[p] < 5) { s += g[p]; c++; } } n[i + j * NX] = it === 0 ? m : c > 3 ? s / c : g[i + j * NX]; } g = n; } return g; };
    const behind = (x: number, y: number) => { back ??= drape(); const u = clamp(x / 0.76 + 0.5) * (NX - 1.001), v = clamp((y - 0.1) / 1.4) * (NY - 1.001), i = u | 0, j = v | 0, p = i + j * NX, a = u - i, b = v - j, q = (n: number) => Math.min(back![n], 0.2); return mix(mix(q(p), q(p + 1), a), mix(q(p + NX), q(p + NX + 1), a), b); };
    const fold = (x: number, y: number, t: number) => { const u = x * 31 + noise(x * 5, y * 1.6, 1) * 3.2; return (Math.sin(u) + 0.35 * Math.sin(u * 2.3 + 1.1)) * mix(0.006, 0.03, smooth(0.05, 0.85, t)) + noise(x * 9, y * 5, 4) * 0.01; }; // the folds open towards the hem
    const sheet: Sdf = (x, y, z) => { const t = clamp((1.45 - y) / (1.45 - hem)), wv = fold(x, y, t), zc = Math.min(-0.088 - 0.085 * t + x * x * mix(1.3, 0.75, t) + wv, behind(x, y) - 0.017 + wv * 0.6) + 0.045 * smooth(1.35, 1.43, y); return Math.max(Math.abs(z - zc) * 0.75 - 0.0085, Math.abs(x) - width - 0.085 * t, hem + noise(x * 8, 1, 2) * 0.02 - y, y - 1.42 + Math.max(0, Math.abs(x) - 0.1) * 0.5); };
    // over the shoulders, open in front from the brooch outwards
    const cape: Sdf = (x, y, z) => { const a = Math.abs(x - px * smooth(0.02, 0.1, z)), low = mix(1.33 - 1.1 * Math.max(0, a - 0.17), 1.432 - 0.34 * a - 1.5 * a * a, smooth(-0.05, 0.06, z)), pl = 0.006 * Math.sin((y - 0.55 * a) * 95 + noise(x * 7, y * 7, 3) * 3) * smooth(-0.02, 0.06, z); const thin = 0.034 * smooth(1.42, 1.32, y) * smooth(0.0, -0.05, z) * smooth(0.23, 0.17, Math.abs(x)); /* behind, it slides under the part that hangs down */ return smax(smax(Math.min(c(x, y, z) - 0.027, z < 0.1 ? under(x, y, z) - 0.013 : 9) + thin - noise(x * 11, y * 8, z * 11) * 0.006 - pl, sl(x, y, z), 0.012), Math.max(low - y, this.neck(1.5, 0.3)(x, y, z)), 0.012); };
    const knob = ellipsoid([px, 1.438, 0.128], [0.021, 0.021, 0.016]); let kz = 0; if (pin) { kz = 0.06; while (kz < 0.2 && Math.min(c(px, 1.438, kz) - 0.027, cape(px, 1.438, kz)) < 0) kz += 0.002; } const brooch: Sdf = (x, y, z) => knob(x, y, z - kz + 0.128);
    return this.part('cloak', (x, y, z) => { const d = smin(sheet(x, y, z), cape(x, y, z), 0.04); return pin ? Math.min(d, brooch(x, y, z)) : d; }, pin ? M.over(mat, pin, s => (brooch(s.x, s.y, s.z) < 0.003 ? 1 : 0)) : mat, this.cloakW, { bump: (x, y, z) => 0.005 * noise(x * 34, y * 6, z * 20) });
  }
  // strip skirt of leather or linen, as worn under classical armour
  pteruges(mat: (id: number, s: Surf) => void, hem = 0.79, n = 26, top = 1.03): Part {
    const f = this.bell(top, hem, 0.17, 0.128, 0.2, 0.158, 0, 0); const id = (x: number, z: number) => { const a = (Math.atan2(x / 0.19, (z - CZ) / 0.15) / (Math.PI * 2) + 0.5) * n; return [a - Math.floor(a) - 0.5, Math.floor(a)]; };
    return this.part('strips', f, s => { const [a, i] = id(s.x, s.z); mat(i, s); const e = smooth(0.4, 0.5, Math.abs(a)); s.r *= 1 - e * 0.75; s.g *= 1 - e * 0.75; s.b *= 1 - e * 0.75; }, this.skirt, { bump: (x, y, z) => 0.004 * (1 - smooth(0.32, 0.5, Math.abs(id(x, z)[0]))) });
  }

  // ---------- armour
  mail(o: { hem?: number; sleeve?: number; color?: string; scale?: number } = {}): Part { return this.tunic({ name: 'mail', mat: M.mailMat(o.color), hem: o.hem ?? 0.72, sleeve: o.sleeve ?? 0.7, loose: 0.017, flare: 0.03, pleats: 9, amp: 0.006, cuff: 0.003, bump: M.mailBump(o.scale ?? 1) }); }
  scales(o: { mat: Mat; hem?: number; sleeve?: number; w?: number; h?: number }): Part { return this.tunic({ name: 'scales', mat: o.mat, hem: o.hem ?? 0.74, sleeve: o.sleeve ?? 0.4, loose: 0.02, flare: 0.035, pleats: 0, cuff: 0.004, bump: M.scaleBump(o.w, o.h) }); }
  coif(o: { mat?: Mat; bump?: Bump; open?: V3; low?: number; off?: number; layer?: number } = {}): Part {
    const c = this.f.clothD, face = ellipsoid([0, 1.625, 0.175], o.open ?? [0.053, 0.082, 0.11]), low = o.low ?? 1.4, sl = this.sleeve(0.12), off = o.off ?? 0.015;
    const drape = ellipsoid([0, 1.44, 0.03], [0.2, 0.085, 0.13]); return this.part('coif', (x, y, z) => { let a = smin(c(x, y, z) - off, Math.max(drape(x, y, z), 1.4 - y), 0.03); if (y < 1.52) a = smax(a, (Math.hypot(x / 0.162, (z - 0.02) / 0.15) - 1) * 0.15, 0.008); return smax(smax(smax(a, -face(x, y, z), 0.008), low - y, 0.005), sl(x, y, z), 0.01); }, o.mat ?? M.mailMat(), (x, y, z) => { const k = smooth(1.5, 1.56, y); return k > 0.99 ? [[B.head, 1]] : [...this.body(x, y, z).map(([b, w]): [number, number] => [b, w * (1 - k)]), [B.head, k]]; }, { bump: o.bump ?? M.mailBump(), layer: o.layer ?? 17.5 });
  }
  cuirass(o: { mat: Mat; low?: number; off?: number; soft?: boolean; bump?: Bump; sleeve?: number; neck?: number }): Part {
    const c = o.soft ? this.f.clothD : this.f.skinD, low = o.low ?? 1.01, off = o.off ?? 0.019, sl = this.sleeve(o.sleeve ?? 0.02), n = this.neck(o.neck ?? 1.475, 0.4), k = this.f.clothD;
    return this.part('cuirass', (x, y, z) => { const d = mix(c(x, y, z), k(x, y, z), o.soft ? 1 : 0.35) - off - smooth(low + 0.05, low, y) * 0.008; return smax(smax(smax(d, sl(x, y, z), 0.01), n(x, y, z), 0.008), low + Math.abs(x) * 0.06 - y, 0.006); }, o.mat, this.body, { bump: o.bump });
  }
  // roman banded armour
  bands(mat: Mat = M.steel()): Part[] {
    const c = this.f.clothD, sl = this.sleeve(0.1), n = this.neck(1.47, 0.4), hoop: Bump = (_x, y) => { const t = (y - 0.99) / 0.047; return y < 1.275 ? 0.0055 * (1 - (t - Math.floor(t))) : 0.002; }, brassM = M.brass();
    const fit = M.layers(mat, [brassM, s => { const x = Math.abs(s.x); if (s.z < 0) return Math.max(1 - smooth(0.007, 0.009, x)) * 0; const row = Math.abs(((s.y - 0.99) / 0.047) % 1 - 0.55) * 0.047; return s.y < 1.27 ? 1 - smooth(0.007, 0.009, Math.hypot(x - 0.014, row)) : 1 - smooth(0.012, 0.014, Math.hypot(x - 0.055, (s.y - 1.36) * 0.6)); }], [M.flat('#15120f', 0.9), s => (s.z > 0 && s.y < 1.45 ? 1 - smooth(0.0015, 0.003, Math.abs(s.x)) : 0)]);
    const pad: Sdf = (x, y, z) => { x = Math.abs(x); const u = (x - 0.075) * 0.86 - (y - 1.46) * 0.5; return smax(smax(c(x, y, z) - 0.034 + smooth(0.1, 0.2, u) * 0.004, Math.max(0.0 - u, u - 0.185), 0.006), 1.325 + Math.abs(z - 0.02) * 0.1 - y, 0.006); };
    return [this.part('hoops', (x, y, z) => smax(smax(smax(c(x, y, z) - 0.021, sl(x, y, z), 0.01), n(x, y, z), 0.008), 0.99 - y, 0.004), fit, this.body, { bump: hoop }), this.part('shoulders', pad, mat, this.body, { bump: x => { const t = ((Math.abs(x) - 0.075) * 0.86) / 0.042; return 0.005 * (1 - (t - Math.floor(t))); } })];
  }
  greaves(mat: Mat, o: { top?: number; back?: boolean; bump?: Bump } = {}): Part { const c = this.f.skinD, top = o.top ?? 0.53; return this.part('greaves', (x, y, z) => (Math.abs(x) > 0.32 ? 0.1 : smax(smax(c(x, y, z) - 0.012, Math.max(0.105 - y + smooth(0.02, 0.1, z) * -0.01, y - top + smooth(0.08, 0, z) * 0.05), 0.006), o.back ? -1 : 0.0 - z, 0.006)), mat, this.side('shinL', 'shinR'), { bump: o.bump }); }
  // plate for the limbs of a full harness
  plateArms(mat: Mat): Part[] {
    const { S, E, W } = this, c = this.f.clothD, elbow = mirrorX(union(ellipsoid([E[0] + 0.004, E[1] + 0.002, E[2] - 0.008], [0.056, 0.056, 0.058]))), cuff = mirrorX(limb([mix(E[0], W[0], 0.72), mix(E[1], W[1], 0.72), mix(E[2], W[2], 0.72)], [mix(E[0], W[0], 0.98), mix(E[1], W[1], 0.98), mix(E[2], W[2], 0.98)], 0.058, 0.04)); const sp = mirrorX(ellipsoid([S[0] + 0.018, S[1] - 0.006, S[2] + 0.002], [0.07, 0.076, 0.084])), end = this.sleeve(0.46);
    const lame: Bump = (x, y) => { const t = ((Math.abs(x) - 0.2) * 0.8 - (y - 1.4) * 0.6) / 0.03; return 0.003 * (1 - (t - Math.floor(t))); };
    return [this.part('arms', (x, y, z) => { const t = this.arm(x, y, z); if (t < 0.05 && !(Math.abs(x) > 0.33 && y < 1.22)) return 0.08; return smin(smax(c(x, y, z) - 0.012, t < 0 ? -0.1 : (0.18 - t) * 0.2, 0.01), Math.min(elbow(x, y, z), cuff(x, y, z)), 0.006); }, mat), this.part('pauldrons', (x, y, z) => { const u = Math.abs(x); if (u < 0.08 || y < 1.18) return 0.08; return smax(smax(smin(c(x, y, z) - 0.026, sp(x, y, z), 0.02), Math.max(0.118 - u + (y - 1.45) * 0.3, 1.335 - y - Math.max(0, u - 0.2) * 0.95), 0.008), end(x, y, z), 0.008); }, mat, this.body, { bump: lame })];
  }
  plateLegs(mat: Mat): Part[] {
    const c = this.f.clothD, { K } = this, knee = mirrorX(ellipsoid([K[0], K[1] + 0.005, K[2] + 0.022], [0.064, 0.07, 0.062])), fan = mirrorX(rot(ellipsoid([K[0] + 0.058, K[1], K[2]], [0.012, 0.05, 0.05]), K, [0, 0, 0]));
    return [this.part('legs', (x, y, z) => (Math.abs(x) > 0.32 ? 0.1 : smin(smax(c(x, y, z) - 0.013, Math.max(0.09 - y, y - 0.9), 0.006), Math.min(knee(x, y, z), fan(x, y, z)), 0.004)), mat), this.shoes(mat, 0.12, 0.012, (_x, y, z) => 0.003 * (((z * 28) % 1) + 1) * smooth(0.02, 0.05, y))];
  }
  breastplate(mat: Mat, o: { low?: number; belly?: number; ridge?: number; back?: boolean; over?: number } = {}): Part {
    const c = this.f.clothD, low = o.low ?? 1.0, bl = ellipsoid([0, 1.215, 0.052], [0.162, 0.24, 0.112 + (o.belly ?? 0)]), sl = this.sleeve(0.0), n: Sdf = (x, y, z) => (y > 1.36 ? 0.09 - Math.hypot(x * 0.96, z - 0.034) : -1);
    return this.part('breastplate', (x, y, z) => { let d = smin(c(x, y, z) - 0.02 - (o.over ?? 0), z > 0.03 ? bl(x, y, z) + Math.abs(x) * (o.ridge ?? 0.05) : 0.1, 0.03); const N = n(x, y, z), roll = Math.hypot(N, d) - 0.0095; d = Math.min(smax(smax(d, sl(x, y, z), 0.012), N, 0.008), roll); return smax(d, Math.max(low - y, y - 1.49 + Math.max(0, z - 0.04) * 0.6), 0.006); }, mat, this.body, { bump: (_x, y) => 0.002 * M.band(y, low, low + 0.018) });
  }
  fauld(mat: Mat, hem = 0.82, n = 4): Part { return this.part('fauld', this.bell(1.03, hem, 0.172, 0.13, 0.212, 0.17, 0, 0), mat, this.skirt, { bump: (_x, y) => { const t = (y - hem) / ((1.03 - hem) / n); return 0.005 * (1 - (t - Math.floor(t))); } }); }

  // ---------- headgear. most are solids around the skull, cut open over the face
  brow = plane([0, 1.69, 0.16], [0, -1, 0.42]);
  cap(o: { mat: Mat; r?: V3; c?: V3; cutFront?: number; nape?: number; bump?: Bump; name?: string; tip?: number; vis?: number }): Part {
    const r = o.r ?? [0.099, 0.118, 0.124], c = o.c ?? [0, 1.652, 0.054], e = ellipsoid(c, r), fr = o.cutFront ?? 1.688, na = o.nape ?? 1.585; const sl = (fr - na) / 0.22, pl = plane([0, na, -0.06], [0, -1, sl]);
    const tip = o.tip ? limb([0, c[1] + r[1] * 0.55, c[2]], [0, c[1] + r[1] + o.tip, c[2]], r[0] * 0.8, 0.004) : null;
    return this.part(o.name ?? 'helmet', (x, y, z) => { let d = e(x, y, z); if (tip) d = smin(d, tip(x, y, z), 0.045); return smax(d, pl(x, y, z), 0.006); }, o.mat, this.rigid('head'), { bump: o.bump });
  }
  cheeks(mat: Mat, low = 1.535): Part { const c = this.f.clothD; return this.part('cheeks', (x, y, z) => smax(c(x, y, z) - 0.013, Math.max(low + smooth(0.12, 0.04, z) * 0.02 - y, y - 1.7, 0.048 + smooth(1.6, 1.56, y) * 0.03 - z, z - 0.125 + smooth(1.6, 1.66, y) * 0.018 - smooth(1.6, 1.55, y) * 0.012, 0.03 - Math.abs(x)), 0.005), mat, this.rigid('head')); }
  neckGuard(mat: Mat, y = 1.592, r = 0.155, drop = 0.35): Part { return this.part('neckguard', (x, yy, z) => { const d = Math.hypot(x * 1.12, z - 0.03); return Math.max(Math.abs(yy - y + Math.max(0, d - 0.09) * drop) * 0.9 - 0.0055, d - r, z + 0.0 - Math.abs(x) * 0.15); }, mat, this.rigid('head')); }
  brim(mat: Mat, o: { y: number; r: V3; drop?: number; thick?: number; warp?: (a: number, d: number) => number; bump?: Bump }): Part {
    const { y, r, drop = 0.25, thick = 0.0055 } = o; return this.part('brim', (x, yy, z) => { const u = x / r[0], v = (z - HC[2]) / r[2], d = Math.hypot(u, v), a = Math.atan2(u, v), m = Math.min(r[0], r[2]); const h = y - Math.max(0, d - 0.6) * m * drop + (o.warp ? o.warp(a, d) : 0); return Math.max((Math.abs(yy - h) - thick) * 0.8, (d - 1) * m); }, mat, this.rigid('head'), { bump: o.bump });
  }
  crest(color: string, o: { a0?: number; a1?: number; r0?: number; r1?: number; w?: number; across?: boolean; holder?: Mat; stripes?: string } = {}): Part[] {
    const { a0 = 0.52, a1 = 3.7, r0 = 0.118, r1 = 0.21, w = 0.014 } = o, top = (a: number) => r0 + (r1 - r0) * (0.35 + 0.65 * smooth(-0.05, 0.6, a - a0)) * (o.across ? 0.35 + 0.65 * smooth(-0.05, 0.6, a1 - a) : 1), c = HC, hairM = M.hair(color), alt = o.stripes ? M.hair(o.stripes) : null; const co = (x: number, y: number, z: number) => { const [u, v, t] = o.across ? [x, y - c[1], z - c[2]] : [z - c[2], y - c[1], x]; let a = Math.atan2(v, u); if (a < -Math.PI / 2) a += Math.PI * 2; return { a, r: Math.hypot(u, v), t }; };
    const mat: Mat = s => { const q = co(s.x, s.y, s.z); const X = s.x, Y = s.y, Z = s.z; s.x = q.a * 0.3; s.y = q.r * 0.6; s.z = q.t; (alt && Math.floor(q.a * 5) & 1 ? alt : hairM)(s); s.x = X; s.y = Y; s.z = Z; const k = smooth(r0, r1, q.r); s.r *= 0.72 + k * 0.45; s.g *= 0.72 + k * 0.45; s.b *= 0.72 + k * 0.45; };
    const f: Sdf = (x, y, z) => { const { a, r, t } = co(x, y, z), n = noise(a * 26, r * 8, t * 60) * 0.01; return Math.max(Math.abs(t) - w - smooth(r0, r1, r) * w * 0.7, r0 - 0.012 - r, r - top(a) - n, (a0 - a) * r, (a - a1) * r); };
    const h: Sdf = (x, y, z) => { const { a, r, t } = co(x, y, z); return Math.max(Math.abs(t) - w * 0.7, Math.abs(r - r0) - 0.009, (a0 - a) * r, (a - a1) * r); };
    return [this.part('crest', f, mat, this.rigid('head'), { bump: (x, y, z) => { const q = co(x, y, z); return 0.0022 * noise(q.a * 95, q.r * 7, q.t * 220); } }), ...(o.holder ? [this.part('crestbox', h, o.holder, this.rigid('head'), { far: false })] : [])];
  }
  plume(color: string, base: V3, tip: V3, r = 0.022): Part { const m: V3 = [mix(base[0], tip[0], 0.5), Math.max(base[1], tip[1]) * 0.5 + mix(base[1], tip[1], 0.5) * 0.5 + 0.02, mix(base[2], tip[2], 0.45)]; const f = sunion(0.02, limb(base, m, r * 0.45, r), limb(m, tip, r, r * 0.4)); return this.part('plume', (x, y, z) => f(x, y, z) - noise(x * 60, y * 30, z * 60) * 0.009, M.hair(color), this.rigid('head'), { bump: (x, y, z) => noise(x * 200, y * 60, z * 200) * 0.002 }); }
  // one sheet of bronze over the whole head: almond eyes, a nose guard, and a slit from there down between the cheek pieces
  corinthian(mat: Mat): Part {
    const dome = ellipsoid([0, 1.66, 0.052], [0.1, 0.121, 0.126]), cheek = ellipsoid([0, 1.585, 0.084], [0.082, 0.115, 0.1]), eye = mirrorX(rot(ellipsoid([0.0365, 1.643, 0.16], [0.0245, 0.0138, 0.07]), [0.0365, 1.643, 0.16], [0, 0, -12]));
    const nape: Sdf = (x, y, z) => Math.max(Math.hypot(x * 1.12, z - 0.04) - 0.099 - 0.03 * smooth(1.59, 1.52, y), z - 0.05, y - 1.64);
    const hole: Sdf = (x, y, z) => { const w = 0.0125 + 0.011 * smooth(1.6, 1.632, y) + 0.009 * smooth(1.57, 1.5, y), slit = Math.max(Math.abs(x) - w, y - 1.652, 0.1 - z), nose = Math.max(Math.abs(x) - 0.0085 - 0.006 * smooth(1.6, 1.66, y), 1.598 - y); return smax(Math.min(eye(x, y, z), slit), -nose, 0.002); };
    return this.part('helmet', (x, y, z) => { const d = smin(smin(dome(x, y, z), cheek(x, y, z), 0.03), nape(x, y, z), 0.02), low = 1.489 + 0.045 * smooth(0.125, 0.065, z) - 0.018 * smooth(0.045, -0.04, z); return smax(smax(d, -hole(x, y, z), 0.003), low - y, 0.005); }, mat, this.rigid('head'), { bump: (x, y, z) => 0.002 * M.band(hole(x, y, z), 0.003, 0.011, 0.002) });
  }
  box = (c: V3, h: V3, r = 0.004) => box(c, h, r);
  at(name: string, f: Sdf, mat: Mat, bone: BoneName | Weights, o: Partial<Part> = {}): Part { return this.part(name, f, mat, typeof bone === 'function' ? bone : this.rigid(bone), o); }
}
export { box, cut, ellipsoid, fbm, inter, limb, mirrorX, plane, rot, smax, smin, sunion, torus, tube, union };
