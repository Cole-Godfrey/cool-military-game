// what each man of a gun crew is busy with, from the time since the shot and how much of the loading is still to do.
import { type Family, loading, UP } from '../sim/crew.ts';

export const HOLD = { none: 0, rammer: 1, match: 2, bag: 3, ball: 4, shell: 5, bomb: 6, pot: 7, bolt: 8 } as const;
// arms = clip for the upper body, t = seconds into it (below 0: it runs in a loop), legs = clip for the legs when he stands, set = how he stands and walks otherwise
export interface Job { arms: string; t: number; legs: string; hold: number; set: 'un' | 'fl' }
const loop = (arms: string, legs = 'stand', hold = 0): Job => ({ arms, t: -1, legs, hold, set: 'un' }), once = (arms: string, t: number, legs = 'guard', hold = 0): Job => ({ arms, t: Math.max(0, t), legs, hold, set: 'un' });
const idle = (hold = 0): Job => ({ arms: '', t: -1, legs: '', hold, set: 'un' }), staff = (): Job => ({ arms: '', t: -1, legs: '', hold: HOLD.rammer, set: 'fl' });

function muzzle(q: number, e: number, left: number, old: boolean): Job {
  const run = e > 0.6 && e < UP, load = loading(e, left), bang = e > -0.35 && e < 0.95; let s = 0; if (load) { const p0 = 1 - ((UP - 0.3) * (1 - left)) / Math.max(e, 0.1); s = Math.min(1, Math.max(0, (p0 - left) / Math.max(0.02, p0 - 0.3))); }
  if (q === 0) return !load || s < 0.1 ? staff() : s < 0.28 ? loop('cr_sponge', 'guard', HOLD.rammer) : s < 0.48 ? staff() : s < 0.62 ? loop('cr_ram', 'guard', HOLD.rammer) : s < 0.76 ? staff() : s < 0.96 ? loop('cr_ram', 'guard', HOLD.rammer) : staff();
  if (q === 1) return run ? loop('cr_push', 'guard') : load ? (s < 0.3 ? loop('cr_carry', 'stand', HOLD.bag) : s < 0.48 ? once('cr_put', ((s - 0.3) / 0.18) * 1.6, 'guard', s < 0.38 ? HOLD.bag : 0) : s < 0.62 ? loop('cr_carry', 'stand', HOLD.ball) : s < 0.76 ? once('cr_put', ((s - 0.62) / 0.14) * 1.6, 'guard', s < 0.69 ? HOLD.ball : 0) : idle()) : bang ? once('cr_ears', e + 0.35) : idle();
  if (q === 2) return run ? loop('cr_push', 'guard') : load ? loop('cr_vent', 'guard') : bang ? once('cr_ears', e + 0.35) : idle();
  if (q === 3) return e > -0.35 && e < 1.25 ? once('cr_fire', e + 0.35, 'guard', old ? HOLD.match : 0) : old ? loop('cr_hold', 'stand', HOLD.match) : idle();
  if (q === 4) return run ? loop('cr_push', 'guard') : bang ? once('cr_ears', e + 0.35) : left < 0.34 ? loop('cr_aim', 'guard') : idle();
  return e < 0.5 || e > 4.8 ? loop('cr_carry', 'stand', q === 5 ? HOLD.bag : HOLD.ball) : idle();
}
export function job(f: Family, q: number, e: number, left: number, old: boolean): Job | null {
  if (f === 'muzzle') return muzzle(q, e, left, old); if (f === 'nest') return null;
  if (f === 'breech') return q === 0 ? loop(e > -0.05 && e < 0.4 ? 'mg_fire' : 'mg_hold', 'kneel') : q === 1 ? once('bl_load', e, 'kneel', e > 1.5 && e < 3.2 ? HOLD.shell : 0) : q === 3 ? (e > -0.3 && e < 1 ? once('bl_call', e + 0.3, 'kneel') : loop('bl_watch', 'kneel')) : once('bl_pass', q === 2 ? e : e - 2.1 < 0 ? 9 : e - 2.1, 'kneel', (q === 2 ? e < 1.6 || e > 3.5 : e < 3.7 || e > 5.6) ? HOLD.shell : 0);
  if (f === 'bolt') return q === 0 ? (e > 0.6 && left > 0.28 ? loop('sc_wind', 'guard') : loop('cr_vent', 'guard')) : q === 1 ? (left > 0.28 ? loop('cr_carry', 'stand', HOLD.bolt) : left > 0.08 ? once('cr_put', ((0.28 - left) / 0.2) * 1.6, 'guard', left > 0.18 ? HOLD.bolt : 0) : idle()) : idle();
  if (f === 'haul') return q < 3 ? once('tr_haul', e + 0.35) : once('tr_pouch', e + 0.35, 'kneel', e > 4.3 && e < 6.4 ? HOLD.pot : 0);
  return q === 0 ? once('mo_drop', e + 0.25, 'kneel', e < -0.05 || e > 1.15 ? HOLD.bomb : 0) : q === 1 ? once('mo_sight', e + 0.25, 'kneel') : once('mo_pass', e + 0.25, 'kneel', e < 0.75 || e > 1.6 ? HOLD.bomb : 0);
}
