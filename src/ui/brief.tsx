import { useLayoutEffect } from 'preact/hooks';
import { dateOf, recOf } from '../game/daily.ts';
import { play, ui } from '../game/session.ts';
import { TROOPS } from '../game/troops.ts';
import { longDate, longest, session, sheet, today, toToday } from './app.tsx';
import { Btn, Flag, Mute, num, round, portion, span, Sym } from './bits.tsx';
import { useCover } from './cover.ts';

export function Head() {
  const day = ui.day.value; return (
    <header class="head">
      <p class="mark">Muster</p>
      <nav><button type="button" class="link" onClick={() => (sheet.value = 'battles')}>Battles</button><button type="button" class="link" onClick={() => (sheet.value = 'help')}>How to play</button><button type="button" class="link" onClick={() => (sheet.value = 'settings')}>Settings</button></nav>
      <Mute />
      <span class="when">{day ? longDate(dateOf(day)) : 'Free play'}{day !== today.value && <>. <button type="button" class="link" onClick={toToday}>Go to today's battle</button></>}</span>
    </header>);
}
const groups = (i: number) => { const s = ui.battle.value.sides[i], g = new Map<string, { kind: any; shot: boolean; n: number; late: boolean; name: string }>(); for (const u of s.units) { const T = TROOPS[u.troop], shot = !!T.shot && !T.shot.close && T.kind === 'foot', name = T.kind === 'crew' ? 'Artillery' : T.kind === 'horse' ? 'Cavalry' : T.kind === 'elephant' ? 'Elephants' : T.kind === 'tank' ? 'Tanks' : shot ? 'Shooters' : 'Foot', k = name + (u.arrive ? 1 : 0), o = g.get(k) ?? { kind: T.kind, shot, n: 0, late: !!u.arrive, name }; o.n += u.men + (u.leader ? 1 : 0); if (!(u.hidden && i !== ui.me.value)) g.set(k, o); } return [...g.values()]; };
export function Forces() {
  const b = ui.battle.value, me = ui.me.value, order = [me, ...b.sides.map((_, i) => i).filter(i => i !== me)]; return (
    <div class="forces">{order.map(i => { const s = b.sides[i], g = groups(i); return (
      <section key={i}><h3><Flag name={s.flag} h={18} />{s.name}</h3><ul>{g.map(q => <li key={q.name + q.late}><Sym kind={q.kind} shot={q.shot} color={s.color} /><b>{q.kind === 'tank' || q.kind === 'elephant' ? num(q.n) : num(round(q.n * b.men))}</b> <span>{q.name.toLowerCase()}{q.late ? ', later' : ''}</span></li>)}</ul></section>); })}</div>);
}
export function Brief() {
  const b = ui.battle.value, p = play(), rec = recOf(ui.day.value, { battle: b.id, side: ui.me.value }), n = rec.tries.length, box = useCover<HTMLElement>('left');
  useLayoutEffect(() => { const e = box.current!, fit = () => { delete e.dataset.fit; for (const k of ['1', '2', '3']) if (e.scrollHeight > e.clientHeight + 1) e.dataset.fit = k; }; fit(); document.fonts.ready.then(fit); addEventListener('resize', fit); return () => removeEventListener('resize', fit); });
  return (
    <main class="panel brief" ref={box}>
      <Head />
      <h1 class="title" style={{ '--len': longest(b.name), '--all': b.name.length }}>{b.name}</h1>
      <p class="where">{b.date}. {b.place}.</p>
      <div class="task"><p>You fight as {p.who}.</p><h2>{p.task}</h2><p>{p.goal.kind === 'hold' || p.goal.kind === 'last' ? `Hold on for ${span(p.goal.t)}${p.goal.kind === 'last' && p.goal.keep ? ` with at least ${portion(p.goal.keep)} of your men still fighting` : ''}.` : `You have ${span(p.time)}.`}</p></div>
      <p class="text">{p.brief}</p>
      <Forces />
      <p class="note">{b.men > 1 ? `Each figure on the field stands for about ${b.men} soldiers.` : 'Every figure on the field is one soldier.'}</p>
      <div class="foot"><Btn class="main" onClick={() => session.value!.toPlan()}>{rec.won ? 'Fight it again' : n || Object.keys(rec.plan ?? {}).length ? 'Back to your line' : 'Set up your line'}</Btn>{n > 0 && <p>{rec.won ? `Won on attempt ${rec.won}.` : `${n} ${n === 1 ? 'attempt' : 'attempts'} so far.`}</p>}</div>
    </main>);
}
