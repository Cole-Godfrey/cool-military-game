// turns poly haven sky panoramas into small images plus the light they cast.
// usage: tsx tools/world/bake-sky.ts [name ...]
import fs from 'node:fs';
import sharp from 'sharp';
import { grab, pool } from './fetch.ts';

export const SKIES: Record<string, string> = {
  clear: 'syferfontein_18d_clear_puresky', noon: 'pizzo_pernice_puresky', hot: 'rustig_koppie_puresky', cumulus: 'kloofendal_48d_partly_cloudy_puresky', bright: 'kloofendal_38d_partly_cloudy_puresky', summer: 'sunflowers_puresky', gusty: 'table_mountain_2_puresky',
  afternoon: 'qwantani_late_afternoon_puresky', gold: 'wasteland_clouds_puresky', evening: 'evening_road_01_puresky', ember: 'industrial_sunset_02_puresky', dusk: 'kloppenheim_06_puresky', dawn: 'qwantani_dawn_puresky', sunrise: 'qwantani_sunrise_puresky', rose: 'belfast_sunset_puresky',
  overcast: 'kloofendal_overcast_puresky', grey: 'mud_road_puresky', storm: 'overcast_soil_puresky', broken: 'kloppenheim_03_puresky', mist: 'kloofendal_28d_misty_puresky', fog: 'kloofendal_misty_morning_puresky', winter: 'snow_field_puresky', frost: 'snow_field_2_puresky', cirrus: 'rocky_ridge_puresky',
  moon: 'qwantani_moonrise_puresky', darkness: 'kloppenheim_07_puresky', high: 'kloofendal_43d_clear_puresky', sunset: 'qwantani_sunset_puresky', nightfall: 'qwantani_dusk_2_puresky', night: 'qwantani_night_puresky',
};
function hdr(b: Buffer): { w: number; h: number; d: Float32Array } {
  let p = 0; const line = () => { let e = p; while (b[e] !== 10) e++; const s = b.toString('latin1', p, e); p = e + 1; return s; }; let s = line(); while (s !== '') s = line(); const m = /-Y (\d+) \+X (\d+)/.exec(line())!, h = +m[1], w = +m[2], d = new Float32Array(w * h * 3), row = new Uint8Array(w * 4);
  for (let y = 0; y < h; y++) { if (b[p] !== 2 || b[p + 1] !== 2) throw new Error('flat hdr'); p += 4; for (let c = 0; c < 4; c++) for (let x = 0; x < w; ) { const n = b[p++]; if (n > 128) { const v = b[p++]; for (let k = 0; k < n - 128; k++) row[c * w + x++] = v; } else for (let k = 0; k < n; k++) row[c * w + x++] = b[p++]; } for (let x = 0; x < w; x++) { const e = row[3 * w + x], f = e ? 2 ** (e - 136) : 0, o = (y * w + x) * 3; for (let c = 0; c < 3; c++) d[o + c] = row[c * w + x] * f; } }
  return { w, h, d };
}
// a low sun is mostly hidden in these pictures, so its light is put back by hand. ev: how bright the picture is shown, calm: how much of the light's tint to drop
const TUNE: Record<string, { ev?: number; sun?: [number, number, number]; el?: number; keep?: boolean; calm?: number; wb?: [number, number, number]; stars?: number; pic?: number; soft?: number; tint?: [number, number, number] }> = { // soft: holds back everything much brighter than the middle of the sky, such as the glare round the moon
  moon: { soft: 0.5, ev: 0.085, sun: [0.15, 0.19, 0.25], el: 36, calm: 0.35, wb: [1, 1, 1], stars: 1, pic: 0.6 }, darkness: { ev: 0.125, sun: [0.1, 0.12, 0.15], el: 40, calm: 0.5, wb: [0.9, 1, 1.14], stars: 0.7, pic: 0.33 }, // pic: the picture itself against the light it gives
  sunset: { ev: 0.5, sun: [1.35, 0.78, 0.44], el: 6 }, nightfall: { soft: 3, ev: 0.24, sun: [0.12, 0.13, 0.17], el: 20, calm: 0.35 }, night: { soft: 0.6, tint: [0.62, 0.86, 1.4], ev: 0.14, sun: [0.12, 0.15, 0.2], el: 40, calm: 0.4, wb: [0.97, 1, 1.05], stars: 1, pic: 0.34 },
  gold: { ev: 0.5, sun: [2.1, 1.22, 0.55], el: 13 }, evening: { ev: 0.5, sun: [1.5, 0.98, 0.56], el: 14 }, ember: { ev: 0.42, sun: [1.7, 0.72, 0.3], el: 9, calm: 0.5 }, dusk: { ev: 0.42, sun: [1.05, 0.62, 0.4], el: 11 }, dawn: { ev: 0.46, sun: [1.25, 0.8, 0.52], el: 11 }, sunrise: { ev: 0.46, sun: [1.5, 0.88, 0.5], el: 11 }, rose: { ev: 0.62, sun: [1.1, 0.62, 0.44], el: 10 }, cirrus: { ev: 0.52, sun: [1.9, 1.35, 0.8], el: 13 },
  mist: { ev: 0.62, sun: [0.5, 0.44, 0.34], el: 28 }, fog: { ev: 0.62 }, winter: { ev: 0.66, sun: [0.42, 0.38, 0.32], el: 16 }, frost: { ev: 0.6, sun: [1.1, 0.92, 0.7], el: 14 }, overcast: { ev: 0.66, sun: [0.2, 0.19, 0.17], el: 45 }, grey: { ev: 0.62, sun: [0.12, 0.12, 0.12], el: 45 }, storm: { ev: 0.62, sun: [0.3, 0.28, 0.24], el: 32 }, broken: { ev: 0.8, sun: [1.3, 1.18, 1.0], el: 42 }, bright: { ev: 0.85 }, afternoon: { ev: 0.9 }, gusty: { ev: 0.9 }, summer: { ev: 0.95 },
};
const RANGE = 14, GAMMA = 2.6, names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(SKIES), file = 'public/assets/sky/index.json'; fs.mkdirSync('public/assets/sky', { recursive: true });
const index = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
await pool(names, 4, async n => {
  const id = SKIES[n], { w, h, d } = hdr(await grab(`https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/2k/${id}_2k.hdr`, `raw/ph/hdr/${id}_2k.hdr`)), H = h / 2;
  const soft = TUNE[n]?.soft; if (soft) { const l: number[] = []; for (let i = 0; i < w * H; i += 37) l.push(d[i * 3] * 0.21 + d[i * 3 + 1] * 0.72 + d[i * 3 + 2] * 0.07); l.sort((a, b) => a - b); const m = l[l.length >> 1] * soft; for (let i = 0; i < w * H; i++) { const k = 1 / (1 + (d[i * 3] * 0.21 + d[i * 3 + 1] * 0.72 + d[i * 3 + 2] * 0.07) / m); for (let c = 0; c < 3; c++) d[i * 3 + c] *= k * (TUNE[n].tint?.[c] ?? 1); } }
  // brightest spot, then the light above the surrounding sky counts as sun
  let bx = 0, by = 0, bv = 0; const lum = (o: number) => d[o] * 0.21 + d[o + 1] * 0.72 + d[o + 2] * 0.07; for (let y = 2; y < H; y++) for (let x = 0; x < w; x++) { const v = lum((y * w + x) * 3); if (v > bv) { bv = v; bx = x; by = y; } }
  const dir = (x: number, y: number) => { const t = ((y + 0.5) / h) * Math.PI, a = ((x + 0.5) / w) * 2 * Math.PI; return [Math.sin(t) * Math.sin(a), Math.cos(t), -Math.sin(t) * Math.cos(a)]; }; const all: number[] = []; for (let y = 0; y < H; y += 8) for (let x = 0; x < w; x += 8) all.push(lum((y * w + x) * 3)); all.sort((a, b) => a - b); const med = all[all.length >> 1], S = dir(bx, by);
  const sun = [0, 0, 0], sh = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]], c0 = [0, 0, 0]; let wx = 0, wy = 0, wz = 0, sw = 0; const clip = med * RANGE * 0.5;
  for (let y = 0; y < H; y++) { const dw = Math.sin(((y + 0.5) / h) * Math.PI) * (Math.PI / h) * ((2 * Math.PI) / w); for (let x = 0; x < w; x++) { const o = (y * w + x) * 3, D = dir(x, y), l = lum(o), k = l > clip ? clip / l : 1, near = D[0] * S[0] + D[1] * S[1] + D[2] * S[2] > 0.94; for (let c = 0; c < 3; c++) { const v = d[o + c]; if (near) sun[c] += v * (1 - k) * dw; const q = v * k; sh[0][c] += q * dw * 0.282095; sh[1][c] += q * dw * 0.488603 * D[1]; sh[2][c] += q * dw * 0.488603 * D[2]; sh[3][c] += q * dw * 0.488603 * D[0]; c0[c] += q * dw; } if (near && k < 1) { const e = l * (1 - k) * dw; wx += D[0] * e; wy += D[1] * e; wz += D[2] * e; sw += e; } } }
  const sd = sw ? [wx, wy, wz].map(v => v / Math.hypot(wx, wy, wz)) : S;
  // irradiance over pi for a normal n is a0 + a1 . n
  const amb = sh.map((v, i) => v.map(e => (e * (i ? 0.488603 * 2 / 3 : 0.282095) )));
  const up = [0, 1, 2].map(c => amb[0][c] + amb[1][c]), sunE = sun.map(v => v / Math.PI), tot = [0, 1, 2].map(c => up[c] + sunE[c] * Math.max(sd[1], 0.12)), g = 1 / (tot[0] * 0.21 + tot[1] * 0.72 + tot[2] * 0.07);
  const peak = med * RANGE, out = new Uint8Array(w * H * 3); for (let i = 0; i < w * H * 3; i++) out[i] = Math.round(Math.min(1, Math.max(0, d[i] / peak)) ** (1 / GAMMA) * 255 + (Math.random() - 0.5) * 0.9);
  const img = await sharp(Buffer.from(out.buffer), { raw: { width: w, height: H, channels: 3 } }).avif({ quality: 80, chromaSubsampling: '4:4:4', effort: 5 }).toBuffer(); fs.writeFileSync(`public/assets/sky/${n}.avif`, img);
  // light just above the horizon tints the haze
  const hz = [0, 0, 0]; for (let y = Math.floor(H * 0.93); y < H - 4; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) hz[c] += Math.min(d[(y * w + x) * 3 + c], clip); const hn = w * (H - 4 - Math.floor(H * 0.93));
  const T = TUNE[n] ?? {}, ev = T.ev ?? 1, e = Math.max(Math.asin(sd[1]), ((T.el ?? 0) * Math.PI) / 180), hl = Math.hypot(sd[0], sd[2]) || 1, D = T.el ? [(sd[0] / hl) * Math.cos(e), Math.sin(e), (sd[2] / hl) * Math.cos(e)] : sd; const q = (a: number[]) => a.map(v => +(v * g * ev).toFixed(4)), sc = T.sun ?? q(sunE);
  // part of the colour cast is taken out, as a camera would
  const E = [0, 1, 2].map(c => up[c] * g * ev + sc[c] * D[1]), L = E[0] * 0.21 + E[1] * 0.72 + E[2] * 0.07, wb = E.map(v => (L / v) ** 0.72), wl = wb[0] * 0.21 + wb[1] * 0.72 + wb[2] * 0.07;
  if (T.wb) wb.splice(0, 3, ...T.wb.map(v => v * wl)); index[n] = { gain: +(peak * g * ev * (T.pic ?? 1)).toFixed(4), gamma: GAMMA, sun: D.map(v => +v.toFixed(4)), sunCol: sc, sh: amb.map(v => { const g = v[0] * 0.21 + v[1] * 0.72 + v[2] * 0.07, k = T.calm ?? 0; return q(v.map(e => e + (g - e) * k)); }), haze: q(hz.map(v => v / hn)), wb: wb.map(v => +(v / wl).toFixed(3)), disc: T.sun ? 0 : 1, ...(T.stars ? { stars: T.stars } : {}) }; console.log(n.padEnd(10), 'sun height', ((Math.asin(sd[1]) * 180) / Math.PI).toFixed(0), 'sun', index[n].sunCol.join(' '), 'sky', q(up).join(' '), 'wb', index[n].wb.join(' '), (img.length / 1024) | 0, 'KB');
});
fs.writeFileSync(file, JSON.stringify(Object.fromEntries(Object.entries(index).sort()), null, 0).replace(/\},"/g, '},\n"'));
