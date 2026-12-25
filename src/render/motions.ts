// which clips belong to which weapon, and when each part of it is on show.
import type { ClipInfo } from './crowd.ts';

export class Clips {
  id: Record<string, number> = {}; at: number[] = []; n: number[] = []; dur: number[] = []; stride: number[] = []; loop: boolean[] = [];
  constructor(c: Record<string, ClipInfo>) { for (const k in c) { this.id[k] = this.at.length; this.at.push(c[k].at); this.n.push(c[k].n); this.dur.push(c[k].dur); this.stride.push(c[k].stride || 1); this.loop.push(!!c[k].loop); } }
  get(...names: string[]): number { for (const n of names) if (n in this.id) return this.id[n]; throw new Error('no clip ' + names.join()); }
}
export interface MoveSet { idle: number; walk: number; jog: number; run: number; ready: number; near: number; hits: [number, number, number]; block: number; cheer: number; brace: number }
const HITS: Record<string, [string, string, string]> = { ss: ['ss_thrust', 'ss_thrust', 'ss_thrust'], so: ['so_thrust', 'so_thrust', 'so_thrust'], sw: ['sw_slash', 'sw_stab', 'sw_back'], s1: ['s1_slash', 's1_stab', 's1_back'], th: ['th_chop', 'th_sweep', 'th_chop'], ax: ['ax_chop', 'ax_sweep', 'ax_chop'], pa: ['pa_thrust', 'pa_high', 'pa_thrust'], pk: ['pk_thrust', 'pk_thrust', 'pk_thrust'], mk: ['mk_thrust', 'mk_thrust', 'mk_thrust'], rf: ['mk_thrust', 'mk_thrust', 'mk_thrust'], un: ['s1_stab', 's1_back', 's1_slash'], fl: ['pa_thrust', 'pa_high', 'pa_thrust'], cs: ['cs_cutR', 'cs_cutL', 'cs_cutR'], cl: ['cl_couch', 'cl_over', 'cl_couch'], cb: ['cs_cutR', 'cs_cutL', 'cs_cutR'], bw: ['s1_slash', 's1_stab', 's1_back'] };
export function moveSets(C: Clips): Record<string, MoveSet> {
  const o: Record<string, MoveSet> = {}; for (const s in HITS) { const b = s === 'so' ? 'ss' : s, ride = s[0] === 'c'; const idle = C.get(b + '_idle'); o[s] = { idle, walk: ride ? idle : C.get(b + '_walk'), jog: ride ? idle : C.get(b + '_jog'), run: ride ? (s === 'cl' ? C.get('cl_couch') : s === 'cs' ? C.get('cs_charge') : idle) : C.get(b + '_run'), ready: ride ? (s === 'cl' ? C.get('cl_couch') : idle) : s === 'rf' ? C.get('mk_ready') : C.get(s + '_ready', b + '_idle'), near: s === 'mk' || s === 'rf' ? C.get('mk_charge') : s === 'pk' ? C.get('pk_advance') : ride ? idle : C.get(b + '_walk'), hits: HITS[s].map(h => C.get(h)) as [number, number, number], block: ride ? idle : s === 'sw' || s === 'ss' || s === 'so' ? C.get('sw_block') : C.get(s + '_ready', 's1_ready'), cheer: C.get(ride ? 'cs_cheer' : b + '_cheer', s === 'ax' || s === 'pa' || s === 'pk' ? 'th_cheer' : s === 'rf' ? 'mk_cheer' : s === 'ss' || s === 'so' ? 'sw_cheer' : 's1_cheer'), brace: C.get(s + '_brace', s === 'mk' || s === 'rf' ? 'mk_ready' : s === 'pa' ? 'pa_ready' : ride ? s + '_idle' : b + '_ready', b + '_idle') }; }
  Object.assign(o.fl, { block: o.fl.idle, brace: o.fl.idle, cheer: C.get('fl_wave') }); o.cf = { ...o.cl, run: o.cl.idle, ready: o.cl.idle, near: o.cl.idle, cheer: o.cl.idle, brace: o.cl.idle }; return o; // carrying the colours, on foot and mounted
}
// parts of a model that can be hidden. each bit is one group
export const V = { first: 2, second: 4, sheath: 8, shield: 16, throw: 32, slack: 64, drawn: 128 } as const;
// people who carry only a sword, whatever their unit is armed with
export const SWORD = new Set('general frederick prince rall washington jackson hancock henry napoleon wellington campbell armistead sovcommissar saladin sobieski vizier hannibal cortes hanxin gustavus custer chard wallace bruce william harold martel napoleon menelik babur cihuacoatl darius porus spartanking alexander boudica arminius'.split(' '));
