import { useEffect, useRef } from 'preact/hooks';
import { canWiden, play, ui, type UnitView } from '../game/session.ts';
import { GUNS } from '../game/guns.ts';
import { TROOPS } from '../game/troops.ts';
import type { Order, Orders, Shape, When } from '../sim/types.ts';
import { session, sheet } from './app.tsx';
import { Btn, mmss, Mute, num, Pick, round, Sym } from './bits.tsx';
import { useCover } from './cover.ts';

const ORDER: Record<Order, string> = { hold: 'Hold', advance: 'Advance', charge: 'Charge', skirmish: 'Skirmish' };
const TELL: Record<Order, string> = { hold: 'Stand and fight whoever comes. With a route, go there first and then stand.', advance: 'March at the enemy in good order. Shooters stop to shoot when they are in range.', charge: 'March, then run the last stretch and hit hard. Tiring.', skirmish: 'Keep a distance, shoot, and fall back when the enemy gets close.' };
const SHAPE: Record<Shape, [string, string]> = { line: ['Line', 'The usual ranks and files.'], deep: ['Column', 'Narrow and deep.'], loose: ['Loose', 'Wide gaps. Fewer hit by arrows and shot, weaker hand to hand.'], square: ['Square', 'Faces every way. Cavalry can\'t break in, but it is an easy target.'], wedge: ['Wedge', 'A point to break through with.'], wall: ['Shield wall', 'Packed tight. Hard to break and slow to move.'] };
const shapesOf = (u: UnitView, given?: Shape[]): Shape[] => { if (given) return given; const T = TROOPS[session.value!.specOf(u.id).troop]; if (T.kind === 'horse') return ['line', 'wedge', 'loose']; if (T.kind !== 'foot') return []; if (T.shot && !T.shot.close) return T.shot.kind === 'ball' ? ['line', 'square', 'loose'] : ['line', 'loose']; return T.shield > 0.3 ? ['line', 'wall', 'loose', 'wedge'] : T.melee.reach > 3 ? ['line', 'square'] : ['line', 'loose', 'wedge']; };
const short = (o: Partial<Orders> | undefined): string => { const w = o?.when, d = ORDER[o?.do ?? 'hold']; if (!w || w.on === 'start') return d; if (w.on === 'time') return `${d} after ${w.t} s`; if (w.on === 'near') return `${d} at ${w.d} m`; return `${d} on signal`; };

export function Plan() {
  const p = play(), units = ui.units.value.filter(u => u.mine), sel = units.find(u => u.id === ui.sel.value) ?? null, strip = useRef<HTMLDivElement>(null), top = useCover<HTMLDivElement>('top'), dock = useCover<HTMLDivElement>('bottom'); void ui.plan.value;
  useEffect(() => session.value?.home(), []);
  useEffect(() => { strip.current?.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); const t = setTimeout(() => session.value?.show(session.value.view(ui.sel.value)), 60); return () => clearTimeout(t); }, [ui.sel.value]);
  return (
    <>
      <div class="top" ref={top}>
        <div class="goal"><h1>{ui.battle.value.name}</h1><p>{p.task}</p></div>
        <div class="tools">{ui.undo.value > 0 && <Btn class="icon" aria-label="Undo" title="Undo" onClick={() => session.value!.undo()}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8 3.500L3.500 8 8 12.500M3.500 8H12a4.500 4.500 0 0 1 0 9H7" stroke="currentColor" stroke-width="1.900" fill="none" /></svg></Btn>}<Btn onClick={() => { session.value!.clearPlan(); }}>Reset<span class="wide"> line</span></Btn><Btn onClick={() => (ui.phase.value = 'brief')}>Briefing</Btn><Btn class="wide" onClick={() => (sheet.value = 'help')}>Help</Btn><Mute c="wide" /></div>
      </div>
      <div class="dock" ref={dock}>
        {sel ? <Card u={sel} /> : <p class="hint">{session.value!.asleep() ? 'Everyone has orders to hold, so nobody will attack. Pick a unit and tell it to advance.' : 'Pick a unit to move it or change its orders. Drag the ground to look around.'}</p>}
        <div class="row">
          <div class="roster" ref={strip} role="group" aria-label="Your units">{units.map(u => { const s = session.value!.specOf(u.id); return <button type="button" key={u.id} aria-pressed={u.id === ui.sel.value} onClick={() => { const on = u.id !== ui.sel.value; ui.sel.value = on ? u.id : null; ui.route.value = false; }} onDblClick={() => session.value!.focus(u)}><Sym kind={u.kind} shot={u.shot} color={u.color} /><b>{u.name}</b><span>{u.waiting ? 'Arrives later' : short(s.orders)}</span></button>; })}</div>
          <Btn class="main" onClick={() => session.value!.begin()}>Start the battle</Btn>
        </div>
      </div>
    </>);
}
function Card({ u }: { u: UnitView }) {
  const box = useCover<HTMLElement>('card'), s = session.value!, sp = s.specOf(u.id), o: Partial<Orders> = sp.orders ?? {}, T = TROOPS[sp.troop], act = o.do ?? 'hold', when: When = o.when ?? { on: 'start' }, set = (q: Partial<Orders>) => s.set(u.id, { orders: q }), shapes = shapesOf(u, sp.shapes), mates = ui.units.value.filter(q => q.mine && q.id !== u.id), shooter = !!T.shot && !T.shot.close, men = ui.battle.value.men, range = Math.round(shooter ? T.shot!.range : T.gun ? GUNS[T.gun].range : 0);
  const same = T.name.toLowerCase() === u.name.toLowerCase(), all = num(round(u.n * men)), strength = T.kind === 'crew' ? `${all} gunners with ${lower(T.name)}` : T.kind === 'tank' || T.kind === 'elephant' ? `${u.n} ${lower(T.name)}` : `${all} ${same ? 'strong' : lower(T.name)}`;
  const orders: Order[] = T.kind === 'crew' ? ['hold'] : shooter ? ['hold', 'advance', 'charge', 'skirmish'] : ['hold', 'advance', 'charge'];
  return (
    <section class="card" aria-label={u.name} ref={box}>
      <div class="who"><div class="name"><h2>{u.name}</h2><button type="button" class="link" onClick={() => { ui.sel.value = null; ui.route.value = false; }}>Close</button></div><p>{strength}{u.leader ? `, led by ${u.leader}` : ''}.{u.arrive ? ` Arrives ${mmss(u.arrive)} into the battle.` : ''} {u.note}</p>{!u.fixed && <p class="files">{sp.files && T.kind !== 'crew' ? `${sp.files} wide, ${Math.ceil(u.n / sp.files)} deep. ` : ''}Pull the handle in front to turn it{canWiden(u, o.shape) ? ', the ones on its flanks to make it wider or narrower' : ''}.</p>}{u.fixed && <p class="files">This unit has to stay where it is.</p>}</div>
      <div class="set">
        {orders.length > 1 && <div class="field-row"><h3>Orders</h3><Pick label="Orders" value={act} set={v => set({ do: v })} items={orders.map(k => [k, ORDER[k]])} /><p>{TELL[act]}</p></div>}
        {shapes.length > 1 && <div class="field-row"><h3>Formation</h3><Pick label="Formation" value={o.shape ?? 'line'} set={v => set({ shape: v })} items={shapes.map(k => [k, SHAPE[k][0]])} /><p>{SHAPE[o.shape ?? 'line'][1]}</p></div>}
        {T.kind !== 'crew' && (act !== 'hold' || (o.path ?? []).length > 0) && <div class="field-row"><h3>Move off</h3><Pick label="Move off" value={when.on} set={v => set({ when: v === 'start' ? { on: 'start' } : v === 'time' ? { on: 'time', t: 15 } : v === 'near' ? { on: 'near', d: 40 } : { on: 'unit', id: mates[0]?.id ?? '', what: 'fights' } })} items={[['start', 'At once'], ['time', 'After a wait'], ['near', 'When the enemy is near'], ...(mates.length ? [['unit', 'On a signal'] as ['unit', string]] : [])]} />
          {when.on === 'time' && <Slide label="Wait" min={5} max={120} step={5} value={when.t} unit="s" set={t => set({ when: { on: 'time', t } })} />}
          {when.on === 'near' && <Slide label="Distance" min={10} max={150} step={5} value={when.d} unit="m" set={d => set({ when: { on: 'near', d } })} />}
          {when.on === 'unit' && <p class="sig">When <select aria-label="Unit" value={when.id} onChange={e => set({ when: { ...when, id: e.currentTarget.value } })}>{mates.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select> <select aria-label="Event" value={when.what} onChange={e => set({ when: { ...when, what: e.currentTarget.value as any } })}><option value="fights">starts fighting</option><option value="moves">moves off</option><option value="arrives">reaches the end of its route</option><option value="breaks">breaks</option></select></p>}</div>}
        {(shooter || T.gun) && <div class="field-row"><h3>Open fire</h3><Slide label="Open fire at" min={10} max={range} step={5} value={o.hold || range} unit="m" set={d => set({ hold: d > range - 5 ? 0 : d })} />{(T.low ?? 0) >= (T.gun ? 1 : 2) && <p>Until it fires or moves, the enemy cannot see it from more than 70 m away.</p>}</div>}
        {T.kind !== 'crew' && <div class="field-row"><h3>Route</h3><div class="pick"><button type="button" aria-pressed={ui.route.value} onClick={() => (ui.route.value = !ui.route.value)}>{ui.route.value ? 'Done' : 'Draw a route'}</button>{(o.path ?? []).length > 0 && <button type="button" onClick={() => set({ path: [] })}>Clear</button>}</div><p>{ui.route.value ? <><span class="mouse">Click the ground to add points. Click a point to remove it.</span><span class="touch">Tap the ground to add points. Tap a point to remove it.</span></> : (o.path ?? []).length ? (act === 'hold' ? 'The unit follows the arrow, then stands.' : 'The unit follows the arrow first.') : act === 'hold' ? 'Without one, the unit stays where it is.' : 'Without one, the unit goes straight for the enemy.'}</p></div>}
      </div>
    </section>);
}
// 'Heavy guns' reads better in small letters inside a sentence, 'Persian archers' doesn't
const COMMON = /^(Anti-tank|Archers|Auxiliaries|Bombards|Conquistadors|Crossbowmen|Cavalrymen|Cuirassiers|Dismounted|Dragoons|Druzhina|Eagle|Field|Grenadiers|Hastati|Heavy|Hoplites|Horse|Housecarls|Hypaspists|Jaguar|Janissaries|Javelin|Knights|Lancers|Legionaries|Levy|Light|Machine|Matchlockmen|Men|Militia|Mountain|Mounted|Musketeers|Pack|Pancerni|Paratroopers|Phalanx|Pike|Pikemen|Principes|Regimental|Regular|Samurai|Scorpions|Sipahis|Tercio|Teppo|Triarii|Velites|Volksgrenadiers|Voltigeurs|War|Winged|Yari|Young)( [a-z(]|$)/;
const lower = (s: string) => (COMMON.test(s) ? s[0].toLowerCase() + s.slice(1) : s);
const Slide = ({ label, min, max, step, value, unit, set }: { label: string; min: number; max: number; step: number; value: number; unit: string; set: (v: number) => void }) => <label class="slide"><input type="range" aria-label={label} min={min} max={max} step={step} value={value} onInput={e => set(+e.currentTarget.value)} /><output>{value} {unit}</output></label>;
