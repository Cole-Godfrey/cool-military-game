// packs the building materials (poly haven, cc0) the same way as the ground: colour, normal + height, occlusion + roughness.
// usage: tsx tools/world/bake-mats.ts [name ...]
import fs from 'node:fs';
import sharp from 'sharp';
import { grab, pool } from './fetch.ts';

// name: [scan, take the colour out (0..1), mean brightness to aim for]
const M: Record<string, [string, number, number]> = {
  planks: ['old_planks_02', 0.35, 122], timber: ['rough_wood', 0.3, 128], log: ['pine_bark', 0.5, 96], drystone: ['stacked_stone_wall', 0.8, 122], rubble: ['old_stone_wall', 0.45, 132], block: ['medieval_blocks_03', 0.7, 132], brick: ['medieval_red_brick', 0, 108],
  plaster: ['white_rough_plaster', 0.3, 190], adobe: ['clay_plaster', 0.2, 140], tile: ['roof_09', 0.1, 118], shingle: ['roof_slates_02', 0.6, 112], thatch: ['thatch_roof_angled', 0.3, 126], canvas: ['rough_linen', 1, 170], sack: ['hessian_230', 0.4, 140],
  iron: ['rusty_metal_04', 0.7, 92], paint: ['green_metal_rust', 1, 128], rock: ['rock_surface', 0.85, 128], wicker: ['bamboo_wall', 0.4, 118], patched: ['wall_bricks_plaster', 0.1, 128], debris: ['concrete_debris', 0.1, 128],
};
const S = 512; fs.mkdirSync('public/assets/mat', { recursive: true }); const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(M); let sum = 0; const means: Record<string, number[]> = {}, lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const raw = (b: Buffer, ch: 1 | 3) => { const s = sharp(b).resize(S, S).removeAlpha(); return (ch === 1 ? s.greyscale().toColourspace('b-w') : s.toColourspace('srgb')).raw().toBuffer(); };
await pool(names, 6, async n => {
  const [id, grey, aim] = M[n], u = (k: string) => `https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/${id}/${id}_${k}_1k.jpg`, g = (k: string) => grab(u(k), `raw/ph/tex/${id}_${k}.jpg`);
  const [c, nn, r, a, d] = await Promise.all([g('diff').catch(() => g('col')), g('nor_gl'), g('rough'), g('ao').catch(() => Buffer.alloc(0)), g('disp').catch(() => g('rough'))]).then(async f => Promise.all([raw(f[0], 3), raw(f[1], 3), raw(f[2], 1), f[3].length ? raw(f[3], 1) : Buffer.alloc(S * S, 255), raw(f[4], 1)]));
  let m = 0; for (let i = 0; i < S * S; i++) { const l = c[i * 3] * 0.3 + c[i * 3 + 1] * 0.59 + c[i * 3 + 2] * 0.11; for (let k = 0; k < 3; k++) c[i * 3 + k] = c[i * 3 + k] * (1 - grey) + l * grey; m += l; } const gain = aim / (m / S / S); let lo = 255, hi = 0; const h = new Uint32Array(256); for (let i = 0; i < S * S; i++) h[d[i]]++; let acc = 0; for (let v = 0; v < 256; v++) { acc += h[v]; if (acc > S * S * 0.01 && lo === 255) lo = v; if (acc < S * S * 0.99) hi = v; }
  const A = Buffer.alloc(S * S * 9); for (let i = 0; i < S * S; i++) { for (let k = 0; k < 3; k++) A[i * 3 + k] = Math.min(255, c[i * 3 + k] * gain); for (let k = 0; k < 3; k++) (means[n] ??= [0, 0, 0])[k] += lin(A[i * 3 + k] / 255) / S / S; const o = (S * S + i) * 3; A[o] = nn[i * 3]; A[o + 1] = nn[i * 3 + 1]; A[o + 2] = Math.max(0, Math.min(255, ((d[i] - lo) / Math.max(1, hi - lo)) * 255)); const q = (S * S * 2 + i) * 3; A[q] = a[i]; A[q + 1] = r[i]; }
  const img = await sharp(A, { raw: { width: S, height: S * 3, channels: 3 } }).avif({ quality: 50, chromaSubsampling: '4:2:0', effort: 5 }).toBuffer(); fs.writeFileSync(`public/assets/mat/${n}.avif`, img); sum += img.length; console.log(n.padEnd(10), (img.length / 1024) | 0, 'KB');
});
console.log('total', (sum / 1024) | 0, 'KB'); const f = 'src/render/mats.json', old = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {}; for (const n in means) old[n] = means[n].map(v => +v.toFixed(4)); if (means.brick) old.brick = [0.201, 0.088, 0.05]; /* the bricks alone, without the pale mortar */ fs.writeFileSync(f, JSON.stringify(old, null, 1) + '\n');
