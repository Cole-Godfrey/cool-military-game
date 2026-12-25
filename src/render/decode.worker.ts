// opens soldier files away from the page's own thread: unpacks the shapes and turns the picture into two textures.
import { unpackz } from '../shared/pack.ts';

export interface RawLod { tris: number; size: number; pos: Float32Array; uv: Uint16Array; bi: Uint8Array; bw: Uint8Array; vis: Uint8Array; idx: Uint16Array | Uint32Array; colour: Uint8Array; normal: Uint8Array }
async function read(url: string): Promise<{ meta: any; lods: RawLod[] }> {
  const r = await fetch(url); if (!r.ok) throw new Error(`${r.status} ${url}`); const { meta, a } = await unpackz(await r.arrayBuffer()), lods: RawLod[] = [];
  for (let i = 0; i < meta.lods.length; i++) {
    if (!a['pos' + i]) continue; const S = meta.lods[i].tex, bmp = await createImageBitmap(new Blob([a['img' + i]], { type: 'image/avif' }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), cx = new OffscreenCanvas(S, S * 3).getContext('2d', { willReadFrequently: true })!; cx.drawImage(bmp, 0, 0); bmp.close();
    const s = cx.getImageData(0, 0, S, S * 3).data, n = S * S, A = new Uint8Array(n * 4), N = new Uint8Array(n * 4);
    for (let p = 0; p < n; p++) {
      const o = p * 4, q = o + n * 4, k = o + n * 8; A[o] = s[o]; A[o + 1] = s[o + 1]; A[o + 2] = s[o + 2]; A[o + 3] = s[k]; // colour, tint or metal
      const x = s[q] - 127.5, y = s[q + 1] - 127.5, z = s[q + 2] - 127.5, l = Math.sqrt(x * x + y * y + z * z) || 1, h = Math.sqrt(Math.max(8 * (y / l) + 8, 1e-4)); // two-channel normal with its blind spot pointing straight down
      N[o] = Math.round((x / l / h + 0.5) * 255); N[o + 1] = Math.round((z / l / h + 0.5) * 255); N[o + 2] = s[k + 1]; N[o + 3] = s[k + 2];
    }
    const own = <T extends { slice(): T; buffer: ArrayBufferLike; byteLength: number }>(v: T): T => (v.buffer.byteLength === v.byteLength ? v : v.slice()); // a copy with nothing else in its memory, so it can be handed over
    lods.push({ tris: a['idx' + i].length / 3, size: S, pos: meta.ps ? Float32Array.from(a['pos' + i] as Int16Array, v => v * meta.ps) : own(a['pos' + i]), uv: own(a['uv' + i]), bi: own(a['bi' + i]), bw: own(a['bw' + i]), vis: own(a['vis' + i]), idx: own(a['idx' + i]), colour: A, normal: N });
  }
  return { meta, lods };
}
self.onmessage = async (e: MessageEvent<{ id: number; url: string }>) => {
  const { id, url } = e.data; try { const o = await read(url); (self as any).postMessage({ id, ...o }, [...new Set(o.lods.flatMap(l => [l.pos, l.uv, l.bi, l.bw, l.vis, l.idx, l.colour, l.normal].map(v => v.buffer)))]); } catch (err) { (self as any).postMessage({ id, error: String((err as Error).message ?? err) }); }
};
