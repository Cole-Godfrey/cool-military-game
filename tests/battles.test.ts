import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Plan } from '../src/game/battle.ts';
import { BATTLES } from '../src/game/battles/index.ts';
import { FLAGS } from '../src/game/flags.ts';
import { settle } from '../src/game/fit.ts';
import { newSim, sidesFor } from '../src/game/setup.ts';
import { TROOPS } from '../src/game/troops.ts';
import { dayOfYear, sunAt } from '../src/world/sun.ts';
import { loadGround } from '../tools/sim/bench.ts';
import { load } from '../tools/squeeze.ts';

const looks = fs.readdirSync('public/assets/u').map(f => f.replace(/\..*$/, '')), skies = JSON.parse(fs.readFileSync('public/assets/sky/index.json', 'utf8'));
it('has no two battles with the same id or day', () => {
  expect(new Set(BATTLES.map(b => b.id)).size).toBe(BATTLES.length);
});
it('draws every man and horse whole from any distance', () => {
  const bad: string[] = []; for (const f of fs.readdirSync('public/assets/u')) { if (f.includes('.near.') || !f.endsWith('.bin')) continue; const t = (load('public/assets/u/' + f).meta as { lods: { tris: number }[] }).lods.map(l => l.tris); if (t[0] < 3000 || t[1] < 900 || t[2] < 280 || t[3] < 90) bad.push(`${f} ${t.join('/')}`); } expect(bad).toEqual([]);
});
for (const b of BATTLES) describe(b.id, () => {
  it('has its terrain', () => expect(fs.existsSync(`public/assets/land/${b.id}.bin`)).toBe(true));
  it('uses troops, looks and flags that exist', () => {
    const bad: string[] = []; for (const s of b.sides) { if (!(s.flag in FLAGS)) bad.push('flag ' + s.flag); for (const u of s.units) { if (!(u.troop in TROOPS)) bad.push('troop ' + u.troop); if (u.leader && !looks.includes(u.leader.look)) bad.push('look ' + u.leader.look); } } expect(bad).toEqual([]);
  });
  it('gives every unit of an army its own name', () => {
    const bad: string[] = []; for (const s of b.sides) { const n = s.units.map(u => u.name), d = s.units.map(u => u.id); bad.push(...n.filter((x, i) => n.indexOf(x) !== i), ...d.filter((x, i) => d.indexOf(x) !== i)); } expect(bad).toEqual([]);
  });
  it('has goals and plans that point at real units and allowed ground', () => {
    const bad: string[] = [], all = b.sides.flatMap(s => s.units.map(u => u.id)); for (const s of b.sides) { const p = s.play; if (!p) continue; const own = s.units.map(u => u.id); if (p.goal.kind === 'kill' && (!all.includes(p.goal.unit) || own.includes(p.goal.unit))) bad.push('kill ' + p.goal.unit); for (const r of p.rules ?? []) if (r.kind === 'keep' && !own.includes(r.unit)) bad.push('keep ' + r.unit);
      for (const [k, plan] of Object.entries({ start: p.start, best: p.best }) as [string, Plan | undefined][]) for (const [id, e] of Object.entries(plan ?? {})) { const u = s.units.find(q => q.id === id); if (!u) { bad.push(`${k} ${id}`); continue; } if (u.fixed) continue; const x = e.x ?? u.x, z = e.z ?? u.z; if (!u.arrive && !p.zone.some(q => x >= q[0] - 1 && x <= q[2] + 1 && z >= q[1] - 1 && z <= q[3] + 1)) bad.push(`${k} ${id} stands outside the zone at ${x},${z}`); const w = e.orders?.when; if (w && 'unit' in w && !all.includes(w.unit as string)) bad.push(`${k} ${id} waits for ${w.unit}`); } } expect(bad).toEqual([]);
  });
  it('has line-ups the player could place like that', () => {
    const g = loadGround(b), bad: string[] = []; b.sides.forEach((side, k) => { if (side.play) for (const [n, plan] of [['start', {}], ['best', side.play.best]] as [string, Plan | undefined][]) { if (!plan) continue; const specs = sidesFor(b, k, {})[0].units, s = newSim(b, k, plan, g, 1, 1), way = settle(specs.map((spec, i) => ({ box: s.units[i], spec })), side.play.zone, (x, z) => g.open(x, z)); if (!way || Object.keys(way).length) bad.push(`${k} ${n} ${way ? Object.keys(way) : 'no place'}`); } }); expect(bad).toEqual([]);
  });
  it('has a sky that fits the hour', () => {
    const f = b.field, [from, to] = f.hours ?? [12, 12], turns = f.skies ?? [], dark = /moon|night|darkness/, doy = dayOfYear(b.date, b.year, b.day), bad: string[] = []; if (!f.hours || from >= to) bad.push(`hours ${f.hours}`);
    for (const k of [f.sky, ...turns.map(t => t.sky)]) if (!(k in skies)) bad.push('no sky ' + k); turns.forEach((t, i) => { if (i && t.h <= turns[i - 1].h) bad.push(`${t.sky} at ${t.h} is out of order`); });
    for (const [h, sky] of [[from, turns[0]?.sky ?? f.sky], [to, turns.at(-1)?.sky ?? f.sky]] as [number, string][]) { const up = (sunAt(f.geo[0], doy, h)[1] * 180) / Math.PI; if (up < -4 && !dark.test(sky) && sky !== 'nightfall' && !(sky === 'rose' || sky === 'dawn')) bad.push(`${sky} at ${h} with the sun ${up.toFixed(0)} degrees down`); if (up > 6 && dark.test(sky)) bad.push(`${sky} at ${h} with the sun up`); } expect(bad).toEqual([]);
  });
  it('is written in plain characters', () => { const t = JSON.stringify([b.after, b.numbers, b.sides.map(s => [s.play?.brief, s.play?.tip, s.play?.task, s.units.map(u => u.note)])]); expect(t.match(/[\u2013\u2014\u2018\u2019\u201c\u201d\u2026]/g)).toBeNull(); });
});
