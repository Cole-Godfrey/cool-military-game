import { effect, signal } from '@preact/signals';
import { useEffect, useRef } from 'preact/hooks';
import { dayNo, dateOf, keep, type Pick, pickFor, recOf, save } from '../game/daily.ts';
import { Sound } from '../audio/sound.ts';
import { Input } from '../game/input.ts';
import { play, Session, ui } from '../game/session.ts';
import { Battles } from './battles.tsx';
import { on } from './bits.tsx';
import { Brief } from './brief.tsx';
import { Fight } from './fight.tsx';
import { Help, Settings } from './help.tsx';
import { Plan } from './plan.tsx';
import { Result } from './result.tsx';
import { Tags } from './tags.tsx';

export const route = signal<{ pick: Pick; day: number | null; n: number }>(first());
export const sheet = signal<'' | 'battles' | 'help' | 'settings'>('');
export const session = signal<Session | null>(null);
export const longDate = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
function first() { const q = new URLSearchParams(location.search), b = q.get('battle'), t = dayNo(), d = q.get('day'); if (b) return { pick: { battle: b, side: +(q.get('side') ?? 0) }, day: null, n: 0 }; const day = d ? Math.max(1, Math.min(t, +d)) : t; return { pick: pickFor(day), day, n: 0 }; }
export const today = signal(dayNo()), toToday = () => go(pickFor(today.value), today.value);
// the page may stay open past midnight. a briefing nobody has acted on turns to the new battle, anything else waits for the player
setInterval(() => { const n = dayNo(), old = today.value, r = route.value; if (n === old) return; today.value = n; if (r.day === old && ui.phase.value === 'brief' && !sheet.value && !recOf(old, r.pick).tries.length) toToday(); }, 1000);
export const go = (pick: Pick, day: number | null) => { sheet.value = ''; ui.phase.value = 'load'; ui.load.value = 0; route.value = { pick, day, n: route.value.n + 1 }; };

export function App() {
  const r = route.value, b = ui.battle.value, color = b.sides[ui.me.value]?.color ?? '#c9372c', ph = ui.phase.value;
  return (
    <div class="app" style={{ '--army': color, '--on': on(color) }}>
      <Field key={r.n} />
      {ph === 'load' && <Loading />}
      {ph !== 'load' && <Tags />}
      {ph === 'brief' && <Brief />}
      {ph === 'plan' && <Plan />}
      {(ph === 'fight' || ph === 'over') && <Fight />}
      {ph === 'over' && ui.shown.value && <Result />}
      {sheet.value === 'battles' && <Battles />}
      {sheet.value === 'help' && <Help />}
      {sheet.value === 'settings' && <Settings />}
    </div>
  );
}
// phones take the graphics card away from tabs left in the background. load the battle again and go back to the line-up. if that doesn't last, try a simpler picture
let lostAt = -1e9, back = false;
function lost(e: Event) {
  e.preventDefault(); const again = () => { const soon = performance.now() - lostAt < 15000; if (soon && save.value.quality === 0.4) { ui.phase.value = 'load'; ui.error.value = 'lost'; return; } if (soon) keep({ quality: 0.4 }); lostAt = performance.now(); back = ui.phase.value !== 'brief' && ui.phase.value !== 'load'; go(route.value.pick, route.value.day); };
  if (document.hidden) document.addEventListener('visibilitychange', again, { once: true }); else again();
}
function Field() {
  const el = useRef<HTMLCanvasElement>(null);
  useEffect(() => { const s = new Session(el.current!), i = new Input(s, el.current!), a = new Sound(s); session.value = s; if (import.meta.env.DEV) Object.assign(window, { __s: s, __ui: ui, __play: play, __snd: a }); s.open(route.value.pick, route.value.day).then(() => { a.open(); if (back) s.toPlan(); back = false; (window as any).__ready = true; }, e => { ui.error.value = String(e?.message ?? e); console.error(e); }); const stop = effect(() => { const v = ui.sel.value; void v; s.mark(); }); const c = el.current!; c.addEventListener('webglcontextlost', lost); return () => { c.removeEventListener('webglcontextlost', lost); stop(); i.close(); a.close(); s.close(); session.value = null; }; }, []);
  return <canvas class="field" ref={el} />;
}
function Loading() {
  const b = ui.battle.value, day = ui.day.value; return (
    <div class="load">
      <div>
        <h1 class="title" style={{ '--len': longest(b.name) }}>{b.name}</h1>
        <p>{b.date}. {b.place}.</p>
        {ui.error.value ? <p class="err">{ui.error.value === 'lost' ? 'Your graphics card gave up on this battle.' : 'This battle could not be loaded. Your browser needs WebGL 2.'} <button type="button" class="link" onClick={() => location.reload()}>Try again</button></p> : <div class="bar" role="progressbar" aria-label="Loading" aria-valuenow={Math.round(ui.load.value * 100)}><i style={{ width: `${ui.load.value * 100}%` }} /></div>}
      </div>
      <p class="mark">Muster{day ? `, ${longDate(dateOf(day))}` : ''}</p>
    </div>);
}
export const longest = (s: string) => Math.max(...s.split(' ').map(w => w.length), Math.ceil(s.length / 2) - 1);
