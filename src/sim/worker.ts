// runs the battle away from the page so a heavy fight never drops a frame.
import { BATTLES } from '../game/battles/index.ts';
import type { Plan } from '../game/battle.ts';
import { fieldOf, groundOf, newSim } from '../game/setup.ts';
import { unpackz } from '../shared/pack.ts';
import type { Field } from '../world/field.ts';
import type { Ground } from './ground.ts';
import { GSTATE, type Sim, SNAP, USTATE } from './sim.ts';

export type ToWorker = { t: 'field'; id: string } | { t: 'start'; me: number; plan: Plan; seed: number; run: number } | { t: 'run'; ticks: number; run: number; back: Float32Array[] };
export interface Tick { tick: number; snap: Float32Array; ev: Float32Array; units: Float32Array; guns: Float32Array; done: number; reason: string; progress: number; exited: number }
export type FromWorker = { t: 'field'; field: Field } | { t: 'ticks'; run: number; list: Tick[] } | { t: 'error'; why: string };

let ground: Ground | null = null, battle = BATTLES[0], sim: Sim | null = null, run = 0; const spare: Float32Array[] = []; const post = (m: FromWorker, tr: Transferable[] = []) => (self as unknown as Worker).postMessage(m, tr);
const buf = (n: number) => { const i = spare.findIndex(b => b.length === n); return i < 0 ? new Float32Array(n) : spare.splice(i, 1)[0]; };
function shot(s: Sim): Tick { const snap = buf(s.n * SNAP), units = buf(s.units.length * USTATE), guns = buf(s.guns.length * GSTATE); s.snapshot(snap); s.unitState(units); s.gunState(guns); const ev = Float32Array.from(s.ev); s.ev.length = 0; return { tick: s.tick, snap, ev, units, guns, done: s.done, reason: s.reason, progress: s.progress, exited: s.exited[0] }; }
self.onmessage = async (e: MessageEvent<ToWorker>) => {
  const m = e.data; try {
    if (m.t === 'field') {
      battle = BATTLES.find(b => b.id === m.id)!; let land = null; const r = await fetch(`/assets/land/${m.id}.bin`); if (r.ok && !(r.headers.get('content-type') ?? '').includes('html')) { const { meta, a } = await unpackz(await r.arrayBuffer()); land = { ...meta, ...a }; }
      const f = fieldOf(battle, land); ground = groundOf(f); post({ t: 'field', field: f }, [f.h.buffer, f.far.buffer, f.splat.buffer, f.grass.buffer]);
    } else if (m.t === 'start') { run = m.run; sim = newSim(battle, m.me, m.plan, ground!, m.seed); }
    else if (sim && m.run === run) { for (const b of m.back) if (spare.length < 24) spare.push(b); const list: Tick[] = [], tr: Transferable[] = []; for (let k = 0; k < m.ticks; k++) { sim.step(); const q = shot(sim); list.push(q); tr.push(q.snap.buffer, q.ev.buffer, q.units.buffer, q.guns.buffer); } post({ t: 'ticks', run, list }, tr); }
  } catch (err) { post({ t: 'error', why: String((err as Error).stack ?? err) }); }
};
