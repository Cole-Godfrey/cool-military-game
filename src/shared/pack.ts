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
