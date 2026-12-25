// makes every battle winnable but not easy: improves the model plan by playing it, then finds how strong the player's army has to be.
// usage: tsx tools/sim/balance.ts [battle[:side] ...] [-g rounds of coaching, 0 only looks for the strength] [-k workers] [-p sides at once] [-q only check]
// writes src/game/plans.json and src/game/odds.json after every side
import fs from 'node:fs';
import type { Battle, Plan } from '../../src/game/battle.ts';
import { seedOf } from '../../src/game/setup.ts';
import { TROOPS } from '../../src/game/troops.ts';
import { args, chosen, type Out, Pool } from './pool.ts';

const { a, opt, flag } = args(), rounds = +opt('-g', '4'), W = +opt('-k', '9'), many = +opt('-p', '3'), quick = flag('-q'), pool = new Pool(W), PF = 'src/game/plans.json', OF = 'src/game/odds.json';
const book: Record<string, Plan> = JSON.parse(fs.readFileSync(PF, 'utf8')), odds: Record<string, number> = JSON.parse(fs.readFileSync(OF, 'utf8'));
const save = () => { const sorted = <T>(o: Record<string, T>) => Object.fromEntries(Object.entries(o).sort()); fs.writeFileSync(PF, JSON.stringify(sorted(book)).replace(/("[a-z0-9]+:\d":)/g, '\n$1') + '\n'); fs.writeFileSync(OF, JSON.stringify(sorted(odds), null, 1) + '\n'); };
const dice = (seed: number) => { let s = seed * 7919 + 13; const R = () => { s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9) | 0; return ((s ^ (s >>> 13)) >>> 0) / 4294967296; }; for (let i = 0; i < 5; i++) R(); return R; };

// what someone might do who has not thought about it much
export function careless(b: Battle, side: number, seed: number): Plan {
  const R = dice(seed), p: Plan = {}, zones = b.sides[side].play!.zone; for (const u of b.sides[side].units) {
    if (u.fixed || R() < 0.15) continue; const T = TROOPS[u.troop], a = zones.map(z => (z[2] - z[0]) * (z[3] - z[1])), tot = a.reduce((x, y) => x + y, 0); let r = R() * tot, zi = 0; while (r > a[zi] && zi < a.length - 1) r -= a[zi++]; const z = zones[zi], light = T.ranks <= 3 && !!T.shot && !T.gun, q = R();
    p[u.id] = { x: z[0] + R() * (z[2] - z[0]), z: z[1] + R() * (z[3] - z[1]), files: u.files ? Math.max(1, Math.round(u.files * (0.7 + R() * 0.7))) : undefined, orders: { do: T.gun ? 'hold' : light && q < 0.3 ? 'skirmish' : q < 0.55 ? 'advance' : q < 0.8 ? 'charge' : 'hold', when: R() < 0.6 ? { on: 'start' } : { on: 'time', t: Math.round(R() * 50) } } };
  } return p;
}

// the first things anyone tries: everybody stands, everybody marches, everybody runs
const simple = (b: Battle, side: number, d: 'hold' | 'advance' | 'charge'): Plan => Object.fromEntries(b.sides[side].units.filter(u => !u.fixed && !TROOPS[u.troop].gun).map(u => [u.id, { orders: { do: d } }]));

async function side(q: ReturnType<typeof chosen>[number]) {
  const play = q.s.play!, st = play.start ?? {}, units = q.s.units, R = dice(units.length * 31 + q.b.id.length + q.i), G = () => (R() + R() + R() - 1.5) * 1.15, round = Math.round, seed = (k: number) => (k ? k * 31 + 5 : seedOf(q.b, q.i)), t0 = Date.now();
  const inZone = (x: number, z: number) => { let b = [x, z], d = 1e9; for (const [x0, z0, x1, z1] of play.zone) { const X = Math.max(x0 + 6, Math.min(x1 - 6, x)), Z = Math.max(z0 + 3, Math.min(z1 - 3, z)), e = (X - x) ** 2 + (Z - z) ** 2; if (e < d) { d = e; b = [X, Z]; } } return b; };
  const mutate = (p: Plan, k: number): Plan => { const o = structuredClone(p); for (const u of units) { if (u.fixed) continue; const e = (o[u.id] ??= {}); if (R() < 0.45 * k) { const [x, z] = inZone((e.x ?? st[u.id]?.x ?? u.x) + G() * 26 * k, (e.z ?? st[u.id]?.z ?? u.z) + G() * 20 * k); e.x = round(x); e.z = round(z); } if (u.files && R() < 0.3 * k) e.files = Math.max(3, Math.min(u.men, round((e.files ?? st[u.id]?.files ?? u.files) * Math.exp(G() * 0.3 * k)))); const w = e.orders?.when; if (e.orders && w && (w.on === 'time' || w.on === 'near' || w.on === 'start') && R() < 0.4 * k) { if (w.on === 'time') e.orders.when = { on: 'time', t: Math.max(0, round(w.t * Math.exp(G() * 0.5) + G() * 5)) }; else if (w.on === 'near') e.orders.when = { on: 'near', d: Math.max(10, round(w.d * Math.exp(G() * 0.3))) }; else if (R() < 0.25) e.orders.when = { on: 'time', t: round(R() * 20) }; } if (e.orders?.path?.length && R() < 0.4 * k) e.orders.path = e.orders.path.map(([x, z]) => [round(x + G() * 14 * k), round(z + G() * 14 * k)]); if (e.orders && R() < 0.07 * k) e.orders.do = e.orders.do === 'advance' ? 'charge' : e.orders.do === 'charge' ? 'advance' : e.orders.do; } return o; };
  const play1 = (plan: Plan, k: number, od: number) => pool.run({ id: q.b.id, side: q.i, odds: od, plan, seed: seed(k) }), value = (r: Out[]) => r.reduce((t, o) => t + (o.won ? 2 : 0) + o.progress + (o.mine - o.theirs) * 0.6 - (o.won ? o.t / 1500 : 0), 0) / r.length, share = (r: Out[]) => r.filter(o => o.won).length / r.length;
  const score = async (p: Plan, n: number, od: number) => { const r = await Promise.all(Array.from({ length: n }, (_, k) => play1(p, k, od))); return { p, won: share(r), v: value(r), first: r[0].won, r }; }, rough = async (od: number, n: number) => share(await Promise.all(Array.from({ length: n }, (_, k) => play1(careless(q.b, q.i, k), 0, od)))), L = Math.log, E = Math.exp;
  let plan = book[q.key] ?? play.best!, od = odds[q.key] ?? 1;
  if (!quick) {
    let lo = L(0.5), hi = L(2.3), m = L(od); for (let k = 0; k < 4; k++) { const s = await score(plan, 4, E(m)); if (s.won >= 0.5) hi = m; else lo = m; m = (lo + hi) / 2; } od = E(m); // where the model plan wins about half the time
    let best = await score(plan, 6, od); const train = async (n: number) => { for (let g = 0; g < n; g++) { const k = g < 1 ? 1.2 : g < 3 ? 0.9 : 0.6, tries = await Promise.all(Array.from({ length: 12 }, () => score(mutate(best.p, k), 2, od))); tries.sort((x, y) => y.v - x.v); const top = await Promise.all(tries.slice(0, 2).map(t => score(t.p, 6, od))); top.sort((x, y) => y.v - x.v); if (top[0].v > best.v) best = top[0]; if (best.won > 0.8) { od *= 0.92; best = await score(best.p, 6, od); } } };
    const weakest = async (p: Plan) => { lo = L(od * 0.85); hi = L(Math.min(2.6, od * 1.9)); let ok = false; for (let k = 0; k < 4; k++) { m = (lo + hi) / 2; const s = await score(p, 8, E(m)); if (s.won >= 0.86 && s.first) { hi = m; ok = true; } else lo = m; } return ok ? E(hi) : 9; }; let need = await weakest(plan), luck = need > 3 ? 1 : await rough(need, 24); // the weakest army the model plan still wins with
    for (let again = 0; again < (rounds ? 3 : 0) && (luck > 0.2 || need > 2); again++) { od = need > 3 ? Math.min(2.2, od * 1.15) : need * 0.84; best = await score(plan, 6, od); await train(rounds); const n = await weakest(best.p); if (n < need) { need = n; plan = best.p; luck = await rough(need, 24); } } // luck should not be enough, so find a better plan for a weaker army
    if (need > 3) need = Math.min(2.6, od * 1.9);
    let want = need; if ((await rough(need, 16)) < 0.05) { lo = L(need); hi = L(need * 1.6); for (let k = 0; k < 3; k++) { m = (lo + hi) / 2; if ((await rough(E(m), 16)) > 0.1) hi = m; else lo = m; } want = E(lo); }
    // a hair more or less can turn one particular battle, so look around for a strength where the model plan wins and the first things anyone tries don't
    const low = Math.ceil(need * 100) / 100, mid = Math.max(low, +want.toFixed(2)), near = Array.from({ length: 25 }, (_, k) => +(mid + (k & 1 ? 1 : -1) * ((k + 1) >> 1) * 0.01).toFixed(2)).filter(v => v >= low - 0.021); let pick = mid, bp = -1;
    for (let k = 0; k < near.length && bp < 9; k += 5) { const l = await Promise.all(near.slice(k, k + 5).map(async v => { const [m, ...o] = await Promise.all([play1(plan, 0, v), play1({}, 0, v), play1(simple(q.b, q.i, 'advance'), 0, v), play1(simple(q.b, q.i, 'charge'), 0, v), play1(simple(q.b, q.i, 'hold'), 0, v)]); return [v, m.won ? 6 - (o[0].won ? 4 : 0) + o.slice(1).filter(x => !x.won).length : 0]; })); for (const [v, p] of l) if (p > bp) { bp = p; pick = v; } } od = pick; if (plan !== play.best || book[q.key]) book[q.key] = plan; odds[q.key] = od; save();
  }
  const [b, c, s, ...tries] = await Promise.all([score(plan, 8, od), rough(od, 24), play1({}, 0, od), ...(['hold', 'advance', 'charge'] as const).map(d => play1(simple(q.b, q.i, d), 0, od))]); const bad = [s.won ? 'START WINS' : '', !b.first ? 'MODEL FAILS' : b.won < 0.75 ? 'model shaky' : '', c > 0.25 ? 'EASY' : c === 0 ? 'HARD' : ''].filter(Boolean).join(', ');
  console.log(`${q.key.padEnd(16)} odds ${od.toFixed(2)}  model ${b.won.toFixed(2)} careless ${c.toFixed(2)} start ${s.why.padEnd(6)} all ${tries.map((t, k) => (t.won ? 'HAC'[k] : '-')).join('')}  ${b.r[0].t.toFixed(0)}s/${s.t.toFixed(0)}s  ${[...new Set(b.r.map(o => o.why))].join(' ')}  ${bad}  [${((Date.now() - t0) / 1000) | 0}s]`);
}
const todo = chosen(a); let at = 0; await Promise.all(Array.from({ length: many }, async () => { while (at < todo.length) { const q = todo[at++]; if (q.s.play!.best || book[q.key]) await side(q); } })); process.exit(0);
