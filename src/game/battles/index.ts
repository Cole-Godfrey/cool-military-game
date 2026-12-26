import type { Battle, Plan } from '../battle.ts';
import PLANS from '../plans.json' with { type: 'json' };
import { alesia, cannae, carrhae, gaugamela, jingxing, leuctra, teutoburg, thermopylae, trasimene, watling, zama } from './ancient.ts';
import { alamo, austerlitz, breitenfeld, bunkerhill, chacabuco, cowpens, culloden, leuthen, naseby, neworleans, plassey, pyramids, rocroi, trenton, vienna, waterloo } from './early.ts';
import { hydaspes } from './greek.ts';
import { adwa, balaclava, bastogne, beersheba, cambrai, edsonsridge, foxhill, isandlwana, littlebighorn, omaha, rorkesdrift, snipe, stalingrad } from './late.ts';
import { marathon } from './marathon.ts';
import { agincourt, ainjalut, bannockburn, hakata, hastings, hattin, mohi, nagashino, otumba, panipat, peipus, sekigahara, stirling, tours } from './medieval.ts';
import { gettysburg, prokhorovka } from './modern.ts';

export const BATTLES: Battle[] = [
  marathon, thermopylae, leuctra, gaugamela, hydaspes, trasimene, cannae, jingxing, zama, carrhae, alesia, teutoburg, watling,
  tours, hastings, hattin, mohi, peipus, ainjalut, hakata, stirling, bannockburn, agincourt, otumba, panipat, nagashino, sekigahara,
  breitenfeld, rocroi, naseby, vienna, culloden, plassey, leuthen, bunkerhill, trenton, cowpens, pyramids, austerlitz, neworleans, waterloo, chacabuco, alamo,
  balaclava, gettysburg, littlebighorn, isandlwana, rorkesdrift, adwa, beersheba, cambrai, edsonsridge, stalingrad, snipe, prokhorovka, omaha, bastogne, foxhill,
];
// the historical plans, polished by tools/sim/balance.ts until they work
for (const b of BATTLES) b.sides.forEach((s, i) => { const p = (PLANS as unknown as Record<string, Plan>)[b.id + ':' + i]; if (p && s.play) { s.play.past ??= s.play.best; s.play.best = p; } });
