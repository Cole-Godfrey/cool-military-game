import { expect, it } from 'vitest';
import { BATTLES } from '../src/game/battles/index.ts';
import { newSim, seedOf } from '../src/game/setup.ts';
import { loadGround } from '../tools/sim/bench.ts';

const play = (id: string, side: number, ticks: number) => { const b = BATTLES.find(x => x.id === id)!, s = newSim(b, side, b.sides[side].play!.best ?? {}, loadGround(b), seedOf(b, side)); while (!s.done && s.tick < ticks) { s.step(); s.ev.length = 0; } let h = 7; for (let i = 0; i < s.n; i++) h = (Math.imul(h, 31) + ((s.x[i] * 1000) | 0) + s.st[i]) | 0; return [s.tick, s.reason, h]; };
it('plays the same plan the same way every time', () => { for (const [id, side] of [['marathon', 0], ['hydaspes', 1], ['gettysburg', 1]] as const) expect(play(id, side, 1500)).toEqual(play(id, side, 1500)); }, 60000);
it('leaves the written battles untouched', () => { const was = JSON.stringify(BATTLES); play('cannae', 0, 1500); expect(JSON.stringify(BATTLES)).toBe(was); }, 60000);
