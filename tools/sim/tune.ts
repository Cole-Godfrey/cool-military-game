// finds how strong the player's army has to be: a careless plan should win now and then, the historical one nearly always.
// usage: tsx tools/sim/tune.ts [battle[:side] ...] [-w] [-q] [-n seeds] [-k workers]     -w writes src/game/odds.json, -q only tries the odds it has
import fs from 'node:fs';
import type { Battle, Plan } from '../../src/game/battle.ts';
import { seedOf } from '../../src/game/setup.ts';
import { TROOPS } from '../../src/game/troops.ts';
import { args, chosen, type Out, Pool } from './pool.ts';

// what someone might do who has not thought about it much
export function careless(b: Battle, side: number, seed: number): Plan {
  let s = seed * 7919 + 13; const R = () => { s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9) | 0; return ((s ^ (s >>> 13)) >>> 0) / 4294967296; }; for (let i = 0; i < 5; i++) R();
  const p: Plan = {}, zones = b.sides[side].play!.zone; for (const u of b.sides[side].units) {
    if (u.fixed || R() < 0.15) continue; const T = TROOPS[u.troop], a = zones.map(z => (z[2] - z[0]) * (z[3] - z[1])), tot = a.reduce((x, y) => x + y, 0); let r = R() * tot, zi = 0; while (r > a[zi] && zi < a.length - 1) r -= a[zi++]; const z = zones[zi], light = T.ranks <= 3 && !!T.shot && !T.gun, q = R();
    p[u.id] = { x: z[0] + R() * (z[2] - z[0]), z: z[1] + R() * (z[3] - z[1]), files: u.files ? Math.max(1, Math.round(u.files * (0.7 + R() * 0.7))) : undefined, orders: { do: T.gun ? 'hold' : light && q < 0.3 ? 'skirmish' : q < 0.55 ? 'advance' : q < 0.8 ? 'charge' : 'hold', when: R() < 0.6 ? { on: 'start' } : { on: 'time', t: Math.round(R() * 50) } } };
  } return p;
}
const { a, opt, flag } = args(), N = +opt('-n', '8'), M = +opt('-r', '20'), W = +opt('-k', '12'), write = flag('-w'), quick = flag('-q'), pool = new Pool(W), file = 'src/game/odds.json', known: Record<string, number> = JSON.parse(fs.readFileSync(file, 'utf8')), todo = chosen(a);
await Promise.all(todo.map(async q => {
  const best = q.s.play!.best ?? {}, seed = (k: number) => (k ? k * 31 + 5 : seedOf(q.b, q.i)), many = async (odds: number, plans: { plan: Plan; seed: number }[]) => { const r = await Promise.all(plans.map(p => pool.run({ id: q.b.id, side: q.i, odds, ...p }))); return { r, p: r.filter(o => o.won).length / r.length }; }, B = (n: number) => Array.from({ length: n }, (_, k) => ({ plan: best, seed: seed(k) })), S = (n: number) => Array.from({ length: n }, (_, k) => ({ plan: {} as Plan, seed: seed(k) })), C = (n: number) => Array.from({ length: n }, (_, k) => ({ plan: careless(q.b, q.i, k), seed: seed(0) }));
  let odds = known[q.key] ?? 1; const trail: string[] = [];
  if (!quick) { let lo = Math.log(0.55), hi = Math.log(2.2); for (let k = 0; k < 6 && hi - lo > 0.05; k++) { const m = k ? (lo + hi) / 2 : Math.log(Math.max(0.6, Math.min(2, odds))), o = Math.exp(m), [c, b, s0] = await Promise.all([many(o, C(M)), many(o, B(N)), many(o, S(1))]); trail.push(`${o.toFixed(2)}:${b.p.toFixed(1)}/${c.p.toFixed(2)}${s0.p ? '!' : ''}`); odds = o; if (b.p >= 0.86 && c.p >= 0.04 && c.p <= 0.2 && !s0.p) break; if (b.p < 0.86) lo = m; else if (c.p > 0.12 || s0.p) hi = m; else lo = m; } }
  odds = +odds.toFixed(2); const [s, b, c] = await Promise.all([many(odds, S(quick ? 3 : N)), many(odds, B(quick ? 4 : N)), many(odds, C(quick ? 10 : M))]); known[q.key] = odds; const t = (r: Out[]) => (r.reduce((x, y) => x + y.t, 0) / r.length) | 0, why = (r: Out[]) => [...new Set(r.map(o => o.why))].join(' ');
  const bad = [s.r[0].won ? 'START WINS' : '', b.p < 0.8 ? 'BEST FAILS' : '', c.p > 0.3 ? 'EASY' : c.p === 0 ? 'HARD' : ''].filter(Boolean).join(', '); console.log(`${q.key.padEnd(16)} odds ${odds.toFixed(2)}  start ${s.p.toFixed(2)} best ${b.p.toFixed(2)} careless ${c.p.toFixed(2)}  ${t(s.r)}s/${t(b.r)}s  ${why(s.r)} | ${why(b.r)}  ${trail.join(' ')}  ${bad}`);
}));
if (write) fs.writeFileSync(file, JSON.stringify(Object.fromEntries(Object.entries(known).sort()), null, 1) + '\n'); process.exit(0);
