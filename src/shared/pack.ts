// tiny binary container: a json header plus aligned typed arrays.
const TYPES = { f32: Float32Array, u32: Uint32Array, i32: Int32Array, u16: Uint16Array, i16: Int16Array, u8: Uint8Array, i8: Int8Array } as const;
type TypeName = keyof typeof TYPES;
export type AnyArray = Float32Array | Uint32Array | Int32Array | Uint16Array | Int16Array | Uint8Array | Int8Array;

export function pack(meta: unknown, arrays: Record<string, AnyArray>): Uint8Array {
  const table: Record<string, [TypeName, number, number]> = {};
  let off = 0;
  for (const [k, a] of Object.entries(arrays)) {
    const t = (Object.keys(TYPES) as TypeName[]).find(n => a instanceof TYPES[n])!;
    table[k] = [t, off, a.length]; off += (a.byteLength + 3) & ~3;
  }
  let head = JSON.stringify({ meta, table }); while ((new TextEncoder().encode(head).length + 4) % 4) head += ' ';
  const h = new TextEncoder().encode(head);
  const out = new Uint8Array(4 + h.length + off);
  new DataView(out.buffer).setUint32(0, h.length, true); out.set(h, 4);
  for (const [k, a] of Object.entries(arrays)) out.set(new Uint8Array(a.buffer, a.byteOffset, a.byteLength), 4 + h.length + table[k][1]);
  return out;
}

export function unpack<M = any>(buf: ArrayBuffer): { meta: M; a: Record<string, any> } {
  const n = new DataView(buf).getUint32(0, true);
  const { meta, table } = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
  const a: Record<string, AnyArray> = {};
  for (const [k, [t, off, len]] of Object.entries(table as Record<string, [TypeName, number, number]>)) a[k] = new TYPES[t](buf, 4 + n + off, len) as AnyArray;
  return { meta, a };
}

// ---------- the same, squeezed. pictures are stored as they are (names starting with img), all other numbers are deflated together
const WIDE: Record<string, number> = { pos: 3, nrm: 3, uv: 2, bi: 4, bw: 4 }; // how many numbers belong to one corner of a mesh
type Entry = [type: TypeName, off: number, length: number, apart?: number];
// each number as the difference from the one before it, first bytes together, then second bytes. deflate finds more to save that way
function apart(v: AnyArray, n: number): Uint8Array {
  const B = v.BYTES_PER_ELEMENT, L = v.length, o = new Uint8Array(L * B);
  for (let i = 0; i < L; i++) { let d = (v[i] - (i >= n ? v[i - n] : 0)) | 0; if (B === 2) d = (d << 16) >> 16; if (B > 1) d = (d << 1) ^ (d >> 31); for (let b = 0; b < B; b++) o[i + b * L] = (d >>> (8 * b)) & 255; } return o;
}
function together(o: Uint8Array, v: AnyArray, n: number) {
  const B = v.BYTES_PER_ELEMENT, L = v.length;
  for (let i = 0; i < L; i++) { let d = 0; for (let b = 0; b < B; b++) d |= o[i + b * L] << (8 * b); if (B > 1) d = (d >>> 1) ^ -(d & 1); v[i] = d + (i >= n ? v[i - n] : 0); }
}
// wide: for arrays whose neighbours in kind sit further apart, like the same joint one frame earlier
export function packz(meta: unknown, arrays: Record<string, AnyArray>, squeeze: (b: Uint8Array) => Uint8Array, wide: Record<string, number> = {}): Uint8Array {
  const table: Record<string, Entry> = {}, pics: Uint8Array[] = [], nums: Uint8Array[] = []; let po = 0, no = 0; const bytes = (a: AnyArray) => new Uint8Array(a.buffer, a.byteOffset, a.byteLength), join = (l: Uint8Array[]) => { const o = new Uint8Array(l.reduce((s, b) => s + ((b.length + 3) & ~3), 0)); let at = 0; for (const b of l) { o.set(b, at); at += (b.length + 3) & ~3; } return o; };
  for (const [k, a] of Object.entries(arrays)) {
    const t = (Object.keys(TYPES) as TypeName[]).find(n => a instanceof TYPES[n])!, raw = bytes(a); if (k.startsWith('img')) { table[k] = [t, po, a.length]; pics.push(raw); po += (raw.length + 3) & ~3; continue; }
    const n = wide[k] ?? WIDE[k.replace(/\d+$/, '')] ?? 1, d = t === 'f32' ? raw : apart(a, n), use = squeeze(d).length < squeeze(raw).length; table[k] = [t, no, a.length, use ? n : 0]; nums.push(use ? d : raw); no += (raw.length + 3) & ~3;
  }
  const z = squeeze(join(nums)), p = join(pics); let head = JSON.stringify({ meta, table, z: [p.length, z.length] }); while ((new TextEncoder().encode(head).length + 4) % 4) head += ' ';
  const h = new TextEncoder().encode(head), out = new Uint8Array(4 + h.length + p.length + z.length); new DataView(out.buffer).setUint32(0, h.length, true); out.set(h, 4); out.set(p, 4 + h.length); out.set(z, 4 + h.length + p.length); return out;
}
interface Head<M> { meta: M; table: Record<string, Entry>; z?: [number, number] }
const headOf = <M>(buf: ArrayBuffer): [number, Head<M>] => { const n = new DataView(buf).getUint32(0, true); return [4 + n, JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)))]; };
// opens both kinds
export async function unpackz<M = any>(buf: ArrayBuffer): Promise<{ meta: M; a: Record<string, any> }> {
  const [base, h] = headOf<M>(buf); return h.z ? lay(buf, base, h, await new Response(new Blob([new Uint8Array(buf, base + h.z[0], h.z[1])]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()) : unpack<M>(buf);
}
// the same without waiting, for scripts that bring their own inflate
export function unpackzNow<M = any>(buf: ArrayBuffer, inflate: (b: Uint8Array) => Uint8Array): { meta: M; a: Record<string, any> } {
  const [base, h] = headOf<M>(buf); if (!h.z) return unpack<M>(buf); const o = inflate(new Uint8Array(buf, base + h.z[0], h.z[1])); return lay(buf, base, h, o.buffer.slice(o.byteOffset, o.byteOffset + o.byteLength) as ArrayBuffer);
}
function lay<M>(buf: ArrayBuffer, base: number, { meta, table }: Head<M>, nums: ArrayBuffer): { meta: M; a: Record<string, any> } {
  const a: Record<string, AnyArray> = {};
  for (const [k, [t, off, len, far]] of Object.entries(table)) { if (far === undefined) a[k] = new TYPES[t](buf, base + off, len) as AnyArray; else { const v = (far ? new TYPES[t](len) : new TYPES[t](nums, off, len)) as AnyArray; if (far) together(new Uint8Array(nums, off, v.byteLength), v, far); a[k] = v; } }
  return { meta, a };
}
