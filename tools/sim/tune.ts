// finds how strong the player's army should be so that the historical plan usually wins and a careless one usually loses.
// usage: tsx tools/sim/tune.ts [battle[:side] ...] [-w] [-n seeds] [-k workers]     -w writes src/game/odds.json
import fs from 'node:fs';
import { isMainThread, parentPort, Worker } from 'node:worker_threads';
import { BATTLES } from '../../src/game/battles/index.ts';
import type { Battle, Plan } from '../../src/game/battle.ts';
import { newSim, seedOf } from '../../src/game/setup.ts';
import { TROOPS } from '../../src/game/troops.ts';
import { loadGround } from './bench.ts';
import type { Ground } from '../../src/sim/ground.ts';

interface Job { id: string; side: number; odds: number; kind: 'start' | 'best' | 'random'; seed: number; n: number }
interface Out extends Job { won: boolean; why: string; t: number }

// what someone might do who has not thought about it much
function careless(b: Battle, side: number, seed: number): Plan {
  let s = seed * 7919 + 13; const R = () => { s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9) | 0; return ((s ^ (s >>> 13)) >>> 0) / 4294967296; }; for (let i = 0; i < 5; i++) R();
  const p: Plan = {}, zones = b.sides[side].play!.zone; for (const u of b.sides[side].units) {
    if (u.fixed || R() < 0.15) continue; const T = TROOPS[u.troop], a = zones.map(z => (z[2] - z[0]) * (z[3] - z[1])), tot = a.reduce((x, y) => x + y, 0); let r = R() * tot, zi = 0; while (r > a[zi] && zi < a.length - 1) r -= a[zi++]; const z = zones[zi], light = T.ranks <= 3 && !!T.shot && !T.gun, q = R();
    p[u.id] = { x: z[0] + R() * (z[2] - z[0]), z: z[1] + R() * (z[3] - z[1]), files: u.files ? Math.max(1, Math.round(u.files * (0.7 + R() * 0.7))) : undefined, orders: { do: T.gun ? 'hold' : light && q < 0.3 ? 'skirmish' : q < 0.55 ? 'advance' : q < 0.8 ? 'charge' : 'hold', when: R() < 0.6 ? { on: 'start' } : { on: 'time', t: Math.round(R() * 50) } } };
  } return p;
}

if (!isMainThread) {
  const G = new Map<string, Ground>(); parentPort!.on('message', (j: Job) => {
    const b = BATTLES.find(x => x.id === j.id)!; if (!G.has(j.id)) G.set(j.id, loadGround(b)); const side = b.sides[j.side], plan = j.kind === 'best' ? side.play!.best ?? {} : j.kind === 'random' ? careless(b, j.side, j.seed) : {};
    const s = newSim(b, j.side, plan, G.get(j.id)!, j.seed === 0 ? seedOf(b, j.side) : j.kind === 'random' ? seedOf(b, j.side) : j.seed * 31 + 5, j.odds); while (!s.done && s.tick < 30 * 700) { s.step(); s.ev.length = 0; }
    parentPort!.postMessage({ ...j, won: s.reason[0] === '+', why: s.reason, t: s.tick / 30 } satisfies Out);
  });
} else {
  const a = process.argv.slice(2), opt = (k: string, d: string) => { const i = a.indexOf(k); return i < 0 ? d : a.splice(i, 2)[1]; }, N = +opt('-n', '8'), W = +opt('-k', '11'), write = a.includes('-w') && !!a.splice(a.indexOf('-w'), 1); const file = 'src/game/odds.json', known: Record<string, number> = JSON.parse(fs.readFileSync(file, 'utf8'));
  const todo = BATTLES.flatMap(b => b.sides.map((s, i) => ({ b, i, s }))).filter(q => q.s.play && (!a.length || a.includes(q.b.id) || a.includes(q.b.id + ':' + q.i)));
  const pool = Array.from({ length: W }, () => new Worker(new URL('./tune.ts', import.meta.url), { execArgv: ['--import', 'tsx'] })), idle = [...pool], queue: { j: Job; ok: (o: Out) => void }[] = [], pump = () => { while (idle.length && queue.length) { const w = idle.pop()!, q = queue.shift()!; w.once('message', (o: Out) => { idle.push(w); q.ok(o); pump(); }); w.postMessage(q.j); } }, run = (j: Job) => new Promise<Out>(ok => { queue.push({ j, ok }); pump(); });
  for (const w of pool) w.on('error', e => { console.error(e); process.exit(1); });
  const rate = async (q: (typeof todo)[0], odds: number, kind: Job['kind'], n: number) => { const r = await Promise.all(Array.from({ length: n }, (_, k) => run({ id: q.b.id, side: q.i, odds, kind, seed: k, n }))); return { r, p: r.filter(o => o.won).length / n }; };
  await Promise.all(todo.map(async q => {
    const key = q.b.id + ':' + q.i; let lo = Math.log(0.5), hi = Math.log(2), mid = Math.log(known[key] ?? 1); let last = mid; const trail: string[] = [];
    // the lowest odds at which the historical plan wins about nine times in ten
    for (let k = 0; k < 6; k++) { const { p } = await rate(q, Math.exp(mid), 'best', N); trail.push(`${Math.exp(mid).toFixed(2)}→${p.toFixed(2)}`); last = mid; if (p >= 0.86 && p <= 0.95) break; if (p > 0.9) hi = mid; else lo = mid; if (hi - lo < 0.05) break; mid = k === 0 && known[key] ? mid + (p > 0.9 ? -0.12 : 0.12) : (lo + hi) / 2; mid = Math.max(lo + 0.01, Math.min(hi - 0.01, mid)); }
    const odds = +Math.exp(last > hi ? hi : last).toFixed(3); const [st, be, ra] = await Promise.all([rate(q, odds, 'start', N), rate(q, odds, 'best', N), rate(q, odds, 'random', 16)]); known[key] = odds; const m = (o: Out[]) => (o.reduce((x, y) => x + y.t, 0) / o.length) | 0;
    console.log(`${key.padEnd(16)} odds ${odds.toFixed(2)}  start ${st.p.toFixed(2)}${st.r[0].won ? '!' : ' '} best ${be.p.toFixed(2)}${be.r[0].won ? ' ' : '!'} random ${ra.p.toFixed(2)}  ${m(st.r)}s/${m(be.r)}s  ${[...new Set(st.r.map(o => o.why))].join(' ')} | ${[...new Set(be.r.map(o => o.why))].join(' ')} | ${trail.join(' ')}`);
  }));
  if (write) fs.writeFileSync(file, JSON.stringify(Object.fromEntries(Object.entries(known).sort()), null, 1) + '\n'); process.exit(0);
}
