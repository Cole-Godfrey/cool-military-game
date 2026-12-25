// plays battles without a screen and prints how they went.
// usage: tsx tools/sim/bench.ts [battle[:side] ...] [-n seeds] [-p start|best|both] [-v]
import fs from 'node:fs';
import { BATTLES } from '../../src/game/battles/index.ts';
import type { Battle, Plan } from '../../src/game/battle.ts';
import { fieldOf, groundOf, newSim } from '../../src/game/setup.ts';
import { unpack } from '../../src/shared/pack.ts';
import type { Ground } from '../../src/sim/ground.ts';
import { HZ, type Sim } from '../../src/sim/sim.ts';

export function loadGround(b: Battle): Ground { const f = `public/assets/land/${b.id}.bin`; let land = null; if (fs.existsSync(f)) { const q = fs.readFileSync(f), { meta, a } = unpack<any>(q.buffer.slice(q.byteOffset, q.byteOffset + q.length)); land = { ...meta, ...a }; } return groundOf(fieldOf(b, land)); }
export const alive = (s: Sim, mine: boolean) => { let a = 0, n = 0; for (const u of s.units) if ((s.hostile[0][u.side] || u.side < 0) !== mine) { a += u.alive; n += u.n0; } return [a, n] as const; };
export function play(b: Battle, side: number, plan: Plan, g: Ground, seed: number) { const s = newSim(b, side, plan, g, seed); let first = 0; while (!s.done && s.tick < HZ * 900) { s.step(); s.ev.length = 0; if (!first && s.units.some(u => u.foughtAt > 0)) first = s.tick; } return { s, first }; }
if (process.argv[1]?.endsWith('bench.ts')) {
  const a = process.argv.slice(2), opt = (k: string, d: string) => { const i = a.indexOf(k); return i < 0 ? d : a.splice(i, 2)[1]; }, n = +opt('-n', '3'), which = opt('-p', 'both'), v = a.includes('-v') && a.splice(a.indexOf('-v'), 1); const list = a.length ? a : BATTLES.map(b => b.id);
  for (const q of list) { const [id, sd] = q.split(':'), b = BATTLES.find(x => x.id === id)!; const g = loadGround(b); b.sides.forEach((side, si) => { if (!side.play || (sd !== undefined && +sd !== si)) return; for (const p of ['start', 'best'].filter(x => which === 'both' || which === x)) { if (p === 'best' && !side.play.best) continue; let won = 0; const out: string[] = []; const t0 = performance.now(); let ticks = 0; for (let k = 0; k < n; k++) { const { s, first } = play(b, si, p === 'best' ? side.play.best! : {}, g, 1 + k * 7); ticks += s.tick; if (s.reason[0] === '+') won++; const [m, mn] = alive(s, true), [e, en] = alive(s, false); out.push(`${s.reason} ${(s.tick / HZ) | 0}s (met ${(first / HZ) | 0}s) us ${mn - m}/${mn} them ${en - e}/${en}`); if (v) for (const u of s.units) out.push(`      ${u.side} ${u.spec.id.padEnd(12)} ${String(u.alive).padStart(4)}/${String(u.n0).padEnd(4)} fled ${String(u.fleeing).padEnd(4)} kills ${String(u.kills).padEnd(4)} mor ${u.mor.toFixed(0).padStart(3)} ${u.broken ? 'broke ' + ((u.brokeAt / HZ) | 0) + 's' : ''}`); } console.log(`${id}:${si} ${p.padEnd(5)} won ${won}/${n}  ${((performance.now() - t0) / ticks).toFixed(2)} ms/tick\n   ` + out.join('\n   ')); } }); }
}
