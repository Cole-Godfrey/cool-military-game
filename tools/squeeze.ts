// writes and reads the game's binary files in their squeezed form.
import fs from 'node:fs';
import zlib from 'node:zlib';
import { type AnyArray, packz, unpackzNow } from '../src/shared/pack.ts';

export function save(file: string, meta: unknown, arrays: Record<string, AnyArray>, wide: Record<string, number> = {}): number { const o = packz(meta, arrays, b => zlib.deflateRawSync(b, { level: 9 }), wide); fs.writeFileSync(file, o); return o.length; }
export function load<M = any>(file: string): { meta: M; a: Record<string, any> } { const q = fs.readFileSync(file); return unpackzNow<M>(q.buffer.slice(q.byteOffset, q.byteOffset + q.length) as ArrayBuffer, b => zlib.inflateRawSync(b)); }
// a soldier's close-up model goes into a file of its own, which the page fetches once the battle is on screen
export function saveLook(name: string, meta: Record<string, unknown>, a: Record<string, AnyArray>): [number, number] {
  const near: Record<string, AnyArray> = {}, rest: Record<string, AnyArray> = {}; for (const k in a) (k.endsWith('0') ? near : rest)[k] = a[k]; const m = { ...meta, has: [...new Set(a.vis0 as Uint8Array)].sort() }; return [save(`${name}.bin`, m, rest), save(`${name}.near.bin`, m, near)];
}
