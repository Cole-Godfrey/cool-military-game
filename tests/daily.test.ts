import { expect, test } from 'vitest';
import { BATTLES } from '../src/game/battles/index.ts';
import { dateOf, dayNo, pickFor } from '../src/game/daily.ts';

const days = Array.from({ length: 1100 }, (_, i) => i + 1);

test('a battle stays away for three weeks', () => {
  const last = new Map<string, number>();
  for (const n of days) { const b = pickFor(n).battle, l = last.get(b); if (l) expect(n - l, `${b} on ${dateOf(n).toDateString()}`).toBeGreaterThanOrEqual(21); last.set(b, n); }
});

test('every playable side comes up', () => {
  const seen = new Set(days.map(n => { const p = pickFor(n); return p.battle + p.side; }));
  expect(seen.size).toBe(BATTLES.flatMap(b => b.sides.filter(s => s.play)).length);
});

test('anniversaries fall on their day', () => {
  expect(pickFor(dayNo(new Date(2026, 11, 25))).battle).toBe('bastogne');
  expect(pickFor(dayNo(new Date(2027, 5, 18))).battle).toBe('waterloo');
  const oct = [2027, 2028].map(y => pickFor(dayNo(new Date(y, 9, 25))).battle).sort();
  expect(oct).toEqual(['agincourt', 'balaclava']);
});
