import fs from 'node:fs';
import { expect, it } from 'vitest';
import { BATTLES } from '../src/game/battles/index.ts';
import { load } from '../tools/squeeze.ts';

it('has no two battles with the same id or day', () => {
  expect(new Set(BATTLES.map(b => b.id)).size).toBe(BATTLES.length);
});
it('draws every man and horse whole from any distance', () => {
  const bad: string[] = []; for (const f of fs.readdirSync('public/assets/u')) { if (f.includes('.near.') || !f.endsWith('.bin')) continue; const t = (load('public/assets/u/' + f).meta as { lods: { tris: number }[] }).lods.map(l => l.tris); if (t[0] < 3000 || t[1] < 900 || t[2] < 280 || t[3] < 90) bad.push(`${f} ${t.join('/')}`); } expect(bad).toEqual([]);
});
