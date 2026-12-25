// packs cc0 ground scans (poly haven, ambientcg) into one image each: colour, then normal + height, then occlusion + roughness.
// usage: tsx tools/world/bake-ground.ts [name ...]
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';
import { grab, pool } from './fetch.ts';

// name: [source, asset, metres covered by one repeat]
const G: Record<string, [string, string]> = {
  lawn: ['a', 'Grass004'], meadow: ['a', 'Ground037'], turf: ['a', 'Grass001'], moss: ['p', 'forrest_ground_01'], drygrass: ['p', 'grass_path_2'], steppe: ['p', 'park_dirt'], brush: ['p', 'aerial_grass_rock'],
  dirt: ['p', 'brown_mud_dry'], mud: ['p', 'brown_mud_03'], soil: ['p', 'brown_mud_02'], plough: ['p', 'dry_mud_field_001'], track: ['p', 'dirt_floor'], pale: ['p', 'dirt_aerial_03'], stony: ['p', 'rocky_trail'], pebbles: ['p', 'rocks_ground_01'],
  sand: ['p', 'aerial_beach_01'], beach: ['p', 'coast_sand_01'], desert: ['p', 'dry_ground_rocks'], gravel: ['p', 'gravelly_sand'], redsoil: ['p', 'red_dirt_mud_01'], laterite: ['p', 'red_laterite_soil_stones'], cracked: ['p', 'mud_cracked_dry_03'],
  leaves: ['p', 'leaves_forest_ground'], litter: ['p', 'forest_leaves_03'], snow: ['p', 'snow_02'], slush: ['p', 'snow_field_aerial'], burnt: ['p', 'burned_ground_01'], ice: ['a', 'Ice003'], cliff: ['p', 'rock_face_03'], crag: ['p', 'aerial_rocks_02'], limestone: ['p', 'rock_boulder_dry'], redrock: ['p', 'rock_face'], debris: ['p', 'concrete_debris'], cobble: ['p', 'cobblestone_embedded_asphalt'],
};
const S = 1024; fs.mkdirSync('public/assets/ground', { recursive: true }); const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(G); const raw = (b: Buffer, ch: 1 | 3) => { const s = sharp(b).resize(S, S).removeAlpha(); return (ch === 1 ? s.greyscale().toColourspace('b-w') : s.toColourspace('srgb')).raw().toBuffer(); };
await pool(names, 5, async n => {
  const [src, id] = G[n]; let f: Record<string, Buffer>;
  if (src === 'p') { const u = (k: string) => `https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/${id}/${id}_${k}_1k.jpg`; const g = (k: string) => grab(u(k), `raw/ph/tex/${id}_${k}.jpg`); const [c, nn, r, a, d] = await Promise.all([g('diff').catch(() => g('col')), g('nor_gl'), g('rough'), g('ao').catch(() => Buffer.alloc(0)), g('disp').catch(() => g('rough'))]); f = { c, n: nn, r, a, d }; }
  else { const z = `raw/acg/${id}/x.zip`, dir = `raw/acg/${id}/x`; await grab(`https://ambientcg.com/get?file=${id}_1K-JPG.zip`, z); if (!fs.existsSync(dir)) { fs.mkdirSync(dir); execFileSync('unzip', ['-q', '-o', z, '-d', dir]); } const g = (k: string) => { const p = `${dir}/${id}_1K-JPG_${k}.jpg`; return fs.existsSync(p) ? fs.readFileSync(p) : Buffer.alloc(0); }; f = { c: g('Color'), n: g('NormalGL'), r: g('Roughness'), a: g('AmbientOcclusion'), d: g('Displacement') }; }
  const [c, nn, r, a, d] = await Promise.all([raw(f.c, 3), raw(f.n, 3), raw(f.r, 1), f.a.length ? raw(f.a, 1) : Buffer.alloc(S * S, 255), raw(f.d, 1)]); let lo = 255, hi = 0; const hist = new Uint32Array(256); for (let i = 0; i < S * S; i++) hist[d[i]]++; let acc = 0; for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc > S * S * 0.01 && lo === 255) lo = v; if (acc < S * S * 0.99) hi = v; }
  // even out broad light and dark patches, they give the repeat away
  const B = 32, lo3 = new Float32Array(B * B * 3); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const q = ((x * B) >> 10) + ((y * B) >> 10) * B; for (let k = 0; k < 3; k++) lo3[q * 3 + k] += c[(x + y * S) * 3 + k] / 1024; }
  for (let it = 0; it < 5; it++) { const t = lo3.slice(); for (let y = 0; y < B; y++) for (let x = 0; x < B; x++) for (let k = 0; k < 3; k++) { let v = 0; for (const [a2, b2] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) v += t[(((x + a2 + B) % B) + ((y + b2 + B) % B) * B) * 3 + k]; lo3[(x + y * B) * 3 + k] = v / 5; } } const mean = [0, 1, 2].map(k => { let v = 0; for (let i = 0; i < B * B; i++) v += lo3[i * 3 + k]; return v / B / B; });
  const flat = (x: number, y: number, k: number) => { const fx = (x / S) * B - 0.5 + B, fy = (y / S) * B - 0.5 + B, i = Math.floor(fx), j = Math.floor(fy), u = fx - i, w = fy - j, g = (p: number, q: number) => lo3[((p % B) + (q % B) * B) * 3 + k]; return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - w) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * w; };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) for (let k = 0; k < 3; k++) { const i = (x + y * S) * 3 + k; c[i] = Math.max(0, Math.min(255, c[i] * (1 + 0.85 * (mean[k] / Math.max(8, flat(x, y, k)) - 1)))); }
  const A = Buffer.alloc(S * S * 9); let m = [0, 0, 0]; for (let i = 0; i < S * S; i++) { for (let k = 0; k < 3; k++) { A[i * 3 + k] = c[i * 3 + k]; m[k] += c[i * 3 + k]; } const o = (S * S + i) * 3; A[o] = nn[i * 3]; A[o + 1] = nn[i * 3 + 1]; A[o + 2] = Math.max(0, Math.min(255, ((d[i] - lo) / Math.max(1, hi - lo)) * 255)); const q = (S * S * 2 + i) * 3; A[q] = a[i]; A[q + 1] = r[i]; }
  const img = await sharp(A, { raw: { width: S, height: S * 3, channels: 3 } }).avif({ quality: 48, chromaSubsampling: '4:2:0', effort: 4 }).toBuffer(); fs.writeFileSync(`public/assets/ground/${n}.avif`, img); console.log(n.padEnd(10), (img.length / 1024) | 0, 'KB', 'mean', m.map(v => (v / S / S) | 0).join(' '));
});
