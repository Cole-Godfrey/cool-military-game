import type { Battle, Plan } from '../battle.ts';
import PLANS from '../plans.json' with { type: 'json' };
import { alesia, cannae, carrhae, gaugamela, jingxing, leuctra, teutoburg, thermopylae, trasimene, watling, zama } from './ancient.ts';
import { alamo, austerlitz, breitenfeld, bunkerhill, cowpens, culloden, leuthen, neworleans, pyramids, rocroi, trenton, vienna, waterloo } from './early.ts';
import { hydaspes } from './greek.ts';
import { adwa, balaclava, bastogne, beersheba, cambrai, isandlwana, littlebighorn, rorkesdrift, snipe, stalingrad } from './late.ts';
import { marathon } from './marathon.ts';
import { agincourt, ainjalut, bannockburn, hastings, hattin, mohi, nagashino, otumba, panipat, peipus, sekigahara, stirling, tours } from './medieval.ts';
import { gettysburg, prokhorovka } from './modern.ts';

export const BATTLES: Battle[] = [
  marathon, thermopylae, leuctra, gaugamela, hydaspes, trasimene, cannae, jingxing, zama, carrhae, alesia, teutoburg, watling,
  tours, hastings, hattin, mohi, peipus, ainjalut, stirling, bannockburn, agincourt, otumba, panipat, nagashino, sekigahara,
  breitenfeld, rocroi, vienna, culloden, leuthen, bunkerhill, trenton, cowpens, pyramids, austerlitz, neworleans, waterloo, alamo,
  balaclava, gettysburg, littlebighorn, isandlwana, rorkesdrift, adwa, beersheba, cambrai, stalingrad, snipe, prokhorovka, bastogne,
];
// the historical plans, polished by tools/sim/balance.ts until they work
for (const b of BATTLES) b.sides.forEach((s, i) => { const p = (PLANS as unknown as Record<string, Plan>)[b.id + ':' + i]; if (p && s.play) { s.play.past = s.play.best; s.play.best = p; } });
