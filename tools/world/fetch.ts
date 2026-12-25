// small download helper with a cache in raw/
import fs from 'node:fs';
import path from 'node:path';
export async function grab(url: string, file: string): Promise<Buffer> {
  if (fs.existsSync(file) && fs.statSync(file).size) return fs.readFileSync(file);
  for (let k = 0; ; k++) { const r = await fetch(url).catch(() => null); if (r?.ok) { const b = Buffer.from(await r.arrayBuffer()); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, b); return b; } if (k > 3) throw new Error(`${r?.status ?? 'no answer'} ${url}`); await new Promise(f => setTimeout(f, 500 * (k + 1))); }
}
export async function pool<T>(items: T[], n: number, f: (t: T, i: number) => Promise<void>) { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; await f(items[k], k); } })); }
