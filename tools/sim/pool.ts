// plays many battles at once on every core.
import { isMainThread, parentPort, Worker } from 'node:worker_threads';
import { BATTLES } from '../../src/game/battles/index.ts';
import type { Plan } from '../../src/game/battle.ts';
import { type Pt, settle } from '../../src/game/fit.ts';
import { applyPlan, newSim, sidesFor } from '../../src/game/setup.ts';
import type { Ground } from '../../src/sim/ground.ts';
import { loadGround } from './bench.ts';

export interface Job { id: string; side: number; odds: number; plan: Plan; seed: number }
export interface Fit { plan: Plan | null; moved: string[] } // the same plan with every unit in a place the player could put it
export interface Out { won: boolean; why: string; t: number; mine: number; theirs: number; progress: number }
if (!isMainThread) {
  const G = new Map<string, Ground>(); parentPort!.on('message', (j: Job & { fit?: boolean }) => {
    const b = BATTLES.find(x => x.id === j.id)!; if (!G.has(j.id)) G.set(j.id, loadGround(b)); const g = G.get(j.id)!;
    if (j.fit) {
      const specs = sidesFor(b, j.side, {})[0].units, plan: Plan = structuredClone(j.plan), moved = new Set<string>(); let way: Record<string, Pt> | null = {};
      for (let k = 0; k < 8; k++) { // places are rounded to whole metres, which can push a unit back into its neighbour
        const s = newSim(b, j.side, plan, g, 1, 1); way = settle(specs.map((spec, i) => ({ box: s.units[i], spec })), b.sides[j.side].play!.zone, (x, z) => g.open(x, z)); if (!way || !Object.keys(way).length) break;
        for (const id in way) { const q = applyPlan(specs.find(u => u.id === id)!, plan[id]), far = 1 + k * 0.35; moved.add(id); plan[id] = { ...plan[id], x: Math.round(q.x + way[id][0] * far), z: Math.round(q.z + way[id][1] * far) }; }
      }
      parentPort!.postMessage({ plan: way && plan, moved: [...moved] } satisfies Fit); return;
    }
    const s = newSim(b, j.side, j.plan, g, j.seed, j.odds); while (!s.done && s.tick < 30 * 700) { s.step(); s.ev.length = 0; }
    let a = 0, an = 0, e = 0, en = 0; for (const u of s.units) { const up = u.alive - u.fleeing; if (u.side > 0 && s.hostile[0][u.side]) { e += up; en += u.n0; } else { a += up; an += u.n0; } } parentPort!.postMessage({ won: s.reason[0] === '+', why: s.reason, t: s.tick / 30, mine: a / an, theirs: e / en, progress: s.progress } satisfies Out);
  });
}
export class Pool {
  private idle: Worker[]; private all: Worker[]; private queue: { j: Job & { fit?: boolean }; ok: (o: any) => void }[] = [];
  constructor(n: number) { this.all = Array.from({ length: n }, () => new Worker(new URL('./pool.ts', import.meta.url), { execArgv: ['--import', 'tsx'] })); this.idle = [...this.all]; for (const w of this.all) w.on('error', e => { console.error(e); process.exit(1); }); }
  private pump() { while (this.idle.length && this.queue.length) { const w = this.idle.pop()!, q = this.queue.shift()!; w.once('message', (o: unknown) => { this.idle.push(w); q.ok(o); this.pump(); }); w.postMessage(q.j); } }
  run(j: Job) { return new Promise<Out>(ok => { this.queue.push({ j, ok }); this.pump(); }); }
  settle(id: string, side: number, plan: Plan) { return new Promise<Fit>(ok => { this.queue.unshift({ j: { id, side, plan, odds: 1, seed: 1, fit: true }, ok }); this.pump(); }); }
}
export const args = () => { const a = process.argv.slice(2); return { a, opt: (k: string, d: string) => { const i = a.indexOf(k); return i < 0 ? d : a.splice(i, 2)[1]; }, flag: (k: string) => a.includes(k) && !!a.splice(a.indexOf(k), 1) }; };
export const chosen = (a: string[]) => BATTLES.flatMap(b => b.sides.map((s, i) => ({ b, i, s, key: b.id + ':' + i }))).filter(q => q.s.play && (!a.length || a.includes(q.b.id) || a.includes(q.key))).sort((x, y) => a.findIndex(k => k === x.key || k === x.b.id) - a.findIndex(k => k === y.key || k === y.b.id)); // in the order they were asked for
