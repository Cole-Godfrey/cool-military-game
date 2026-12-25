import { useState } from 'preact/hooks';
import { BATTLES } from '../game/battles/index.ts';
import { dateOf, dayNo, freeKey, pickFor, save } from '../game/daily.ts';
import { ui } from '../game/session.ts';
import { go, longDate } from './app.tsx';
import { Flag, on } from './bits.tsx';
import { Dialog } from './help.tsx';

export function Battles() {
  const t = dayNo(), S = save.value, [tab, set] = useState<'past' | 'all'>('past'), days = [...Array(Math.min(60, t))].map((_, i) => t - i), seen = new Set(days.map(d => pickFor(d).battle)), open = BATTLES.filter(b => seen.has(b.id)).sort((a, b) => a.year - b.year);
  return (
    <Dialog title="Battles">
      <div class="pick" role="group" aria-label="Show"><button type="button" aria-pressed={tab === 'past'} onClick={() => set('past')}>By day</button><button type="button" aria-pressed={tab === 'all'} onClick={() => set('all')}>By year fought</button></div>
      {tab === 'past' ? <><p class="text">Only a battle won on its own day counts towards your run.</p><ul class="days">{days.map(d => { const p = pickFor(d), b = BATTLES.find(q => q.id === p.battle)!, s = b.sides[p.side], r = S.days[d]; return (
        <li key={d}><button type="button" onClick={() => go(p, d)} aria-current={ui.day.value === d}><Flag name={s.flag} h={30} /><b>{b.name}</b><span>{s.short}</span><time>{d === t ? 'Today' : longDate(dateOf(d)).replace(/ \d+$/, '')}</time><em>{r?.won ? `Won, ${r.won === 1 ? 'first try' : `${r.won} tries`}` : r?.tries.length ? `${r.tries.length} lost` : ''}</em></button></li>); })}</ul></>
        : <><p class="text">Every battle that has come up so far, from either side. These don't count towards your run.</p><ul class="days all">{open.map(b => <li key={b.id}><div><b>{b.name}</b><span>{b.date}</span>{b.sides.map((s, i) => s.play && <button type="button" key={i} class="sidebtn" style={{ background: s.color, color: on(s.color) }} onClick={() => go({ battle: b.id, side: i }, null)}>{s.short}{S.free[freeKey({ battle: b.id, side: i })]?.won ? ', won' : ''}</button>)}</div></li>)}</ul></>}
    </Dialog>);
}
