// real elevation around each battlefield, turned so the player looks up the map and shrunk to game scale.
// usage: tsx tools/world/bake-land.ts [battle ...]
import fs from 'node:fs';
import sharp from 'sharp';
import { pack } from '../../src/shared/pack.ts';
import { BATTLES } from '../../src/game/battles/index.ts';
import { grab, pool } from './fetch.ts';

const tiles = new Map<string, Promise<Uint8Array>>();
const tile = (z: number, x: number, y: number) => { const k = `${z}/${x}/${y}`; if (!tiles.has(k)) tiles.set(k, grab(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${k}.png`, `raw/dem/${z}_${x}_${y}.png`).then(async b => new Uint8Array(await sharp(b).removeAlpha().raw().toBuffer()))); return tiles.get(k)!; };
async function heights(lat: number, lon: number, bearing: number, scale: number, span: number, n: number): Promise<Float32Array> {
  const cell = (span * scale) / (n - 1), z = Math.min(14, Math.max(6, Math.ceil(Math.log2((156543 * Math.cos((lat * Math.PI) / 180)) / (cell * 0.75))))), N = 2 ** z, a = (bearing * Math.PI) / 180, S = Math.sin(a), C = Math.cos(a), px = new Float64Array(n * n * 2), need = new Set<string>();
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (i / (n - 1) - 0.5) * span * scale, y = (j / (n - 1) - 0.5) * span * scale, e = -x * C + y * S, no = x * S + y * C, la = lat + no / 111320, lo = lon + e / (111320 * Math.cos((lat * Math.PI) / 180)), u = ((lo + 180) / 360) * N * 256, r = (la * Math.PI) / 180, v = ((1 - Math.asinh(Math.tan(r)) / Math.PI) / 2) * N * 256; px[(i + j * n) * 2] = u; px[(i + j * n) * 2 + 1] = v; for (const [p, q] of [[0, 0], [1, 1]]) need.add(`${Math.floor((u - 0.5 + p) / 256)}/${Math.floor((v - 0.5 + q) / 256)}`), need.add(`${Math.floor((u - 0.5 + p) / 256)}/${Math.floor((v - 0.5 + 1 - q) / 256)}`); }
  const T = new Map<string, Uint8Array>(); await pool([...need], 12, async k => { const [x, y] = k.split('/').map(Number); T.set(k, await tile(z, x, y)); }); const at = (x: number, y: number) => { const t = T.get(`${x >> 8}/${y >> 8}`)!, o = ((x & 255) + (y & 255) * 256) * 3; return t[o] * 256 + t[o + 1] + t[o + 2] / 256 - 32768; };
  const out = new Float32Array(n * n); for (let i = 0; i < n * n; i++) { const u = px[i * 2] - 0.5, v = px[i * 2 + 1] - 0.5, x = Math.floor(u), y = Math.floor(v), f = u - x, g = v - y; out[i] = (at(x, y) * (1 - f) + at(x + 1, y) * f) * (1 - g) + (at(x, y + 1) * (1 - f) + at(x + 1, y + 1) * f) * g; }
  // radar heights are grainy, so soften them a little
  for (let k = 0; k < 2; k++) { const s = out.slice(); for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { const p = i + j * n; out[p] = (s[p] * 4 + (s[p - 1] + s[p + 1] + s[p - n] + s[p + n]) * 2 + s[p - n - 1] + s[p - n + 1] + s[p + n - 1] + s[p + n + 1]) / 16; } } return out;
}
fs.mkdirSync('public/assets/land', { recursive: true }); const names = process.argv.slice(2);
for (const b of BATTLES) {
  if (names.length ? !names.includes(b.id) : fs.existsSync(`public/assets/land/${b.id}.bin`)) continue; const [lat, lon, bearing, scale] = b.field.geo, ns = b.field.size * 1.5, fs_ = 7000, nn = 161, fn = 257; const [near, far] = await Promise.all([heights(lat, lon, bearing, scale, ns, nn), heights(lat, lon, bearing, scale, fs_, fn)]);
  const base = near[(nn * nn) >> 1], top = Math.max(...far.map(v => Math.abs(v - base)), ...near.map(v => Math.abs(v - base))) / scale, unit = Math.max(top / 32000, 0.002), q = (a: Float32Array) => Int16Array.from(a, v => Math.round((v - base) / scale / unit)); fs.writeFileSync(`public/assets/land/${b.id}.bin`, pack({ nn, fn, ns, fs: fs_, unit }, { near: q(near), far: q(far) })); const r = (a: Float32Array) => `${Math.min(...a).toFixed(0)}..${Math.max(...a).toFixed(0)} m`; console.log(b.id.padEnd(14), 'field', r(near), 'around', r(far));
}
