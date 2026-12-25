// wraps a list of clothes and gear into a full soldier model.
import { B, type BoneName } from '../../src/shared/rig.ts';
import { bodyField, skinTexture, texel, type Face, type Near } from './bodyfield.ts';
import type { Lod, Model, Part } from './build.ts';
import type { Prop } from './arms.ts';
import { Kit } from './wear.ts';
import { smooth, v3, type V3 } from './sdf.ts';
import { rollPart } from './uniforms.ts';

export interface Look { face: Face; skin?: string; tone?: V3; parts: (k: Kit) => (Part | Part[])[]; props?: Prop[] }
export const LODS: Lod[] = [{ tris: 5200, tex: 1024, cell: 0.0075 }, { tris: 1500, tex: 512, cell: 0.0075 }, { tris: 420, tex: 256, cell: 0.015 }, { tris: 130, tex: 128, cell: 0.02 }];

export async function soldier(l: Look): Promise<Model> {
  const f = await bodyField(l.face), k = new Kit(f), tex = await skinTexture(l.skin ?? l.face), near: Near = { u: 0, v: 0, bi: [], bw: [], dist: 0 };
  return {
    parts: [...l.parts(k).flat(), ...(l.props ?? []).flatMap(p => ((p as any).roll ? [rollPart(k, (p as any).roll)] : []))], props: lod => (l.props ?? []).flatMap(p => p(lod)),
    propAt: b => v3(f.human.joints[B[b as BoneName]]), boneIndex: b => B[b as BoneName],
    skin: (x, y, z, out) => { f.nearest(x, y, z, near); texel(tex, near.u, near.v, out); if (l.tone) for (let i = 0; i < 3; i++) out[i] *= l.tone[i]; return null; },
    warp: (x, y, z) => { const h = 1 + 0.75 * smooth(1.5, 1.56, y) * (Math.abs(x) < 0.3 ? 1 : 0); return [x * h, 1.5 + (y - 1.5) * h, z * h]; },
    box: [[-0.68, -0.02, -0.42], [0.68, 2.25, 0.46]],
  };
}
