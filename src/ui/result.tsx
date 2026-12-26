import { useEffect, useState } from 'preact/hooks';
import { msToNext, shareText, stats } from '../game/daily.ts';
import { type Count, type Outcome, play, ui } from '../game/session.ts';
import { session, sheet, today, toToday } from './app.tsx';
import { Btn, Flag, mmss, num, round, span, Sym } from './bits.tsx';
import { useCover } from './cover.ts';

const why = (won: boolean, w: string): string => { const b = ui.battle.value, s = b.sides.flatMap(q => q.units).find(u => u.id === (w.split(':')[1] ?? (play().goal as any).unit)); if (won) return w === 'rout' ? 'The enemy army has broken and is running.' : w === 'kill' ? `${s?.leader?.name ?? 'Their commander'} has fallen.` : w === 'zone' ? 'The ground is yours.' : w === 'exit' ? 'Enough of your army got away.' : 'You held out until the end.'; return w === 'army' ? 'Your army has broken.' : w === 'zone' ? 'You lost the ground you had to hold.' : w === 'time' ? 'Time ran out.' : w === 'bar' ? 'Too many of them got away.' : w.startsWith('lost') ? (s?.leader ? `${s.leader.name} has fallen.` : `${s?.name ?? 'A key unit'} was destroyed.`) : 'The day is lost.'; };
const Row = ({ name, c, k, flag }: { name: string; c: Count; k: number; flag: string }) => <tr><th scope="row"><Flag name={flag} h={18} />{name}</th><td>{num(round(c.n * k))}</td><td>{num(round(c.dead * k))}</td><td>{num(round(c.fled * k))}</td></tr>;

// which part of the line held and which didn't
const Units = ({ o }: { o: Outcome }) => { const k = ui.battle.value.men, n = (v: number) => num(round(v * k)); return <table class="tally each"><thead><tr><th scope="col">Your units</th><th scope="col">Lost</th><th scope="col">Killed</th><th scope="col">Broke</th></tr></thead><tbody>{o.units.filter(u => u.mine).map(u => <tr key={u.id}><th scope="row"><Sym kind={u.kind} shot={u.shot} color={u.color} />{u.name}</th><td>{n(u.lost)}</td><td>{n(u.kills)}</td><td>{u.waiting ? 'not there' : o.broke[u.id] !== undefined ? mmss(o.broke[u.id]) : 'held'}</td></tr>)}</tbody></table>; };
async function copy(text: string) { try { await navigator.clipboard.writeText(text); return true; } catch { const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select(); const ok = document.execCommand('copy'); t.remove(); return ok; } }

export function Result() {
  const o = ui.out.value, box = useCover<HTMLElement>('left'); if (!o) return null; const b = ui.battle.value, me = b.sides[ui.me.value], foe = b.sides.find((s, i) => i !== ui.me.value && s.play) ?? b.sides.find((_, i) => i !== ui.me.value)!, day = ui.day.value, now = day === today.value, s = stats(), P = play(), n = o.rec.tries.length, known = o.rec.won > 0 || n >= 3 || o.replay, [said, say] = useState('');
  const share = async () => { const url = location.origin + location.pathname + (day && !now ? `?day=${day}` : ''), text = shareText(day, b.name, me.short, o.rec, url); try { if (navigator.share && /Mobi|Android|iPhone|iPad/.test(navigator.userAgent)) { await navigator.share({ text }); return; } say((await copy(text)) ? 'Copied' : 'Could not copy'); } catch { say(''); return; } setTimeout(() => say(''), 1800); };
  return (
    <main class={`panel result ${o.won ? 'won' : 'lost'}`} ref={box}>
      <h1 class="title" style={{ '--len': 7 }}>{o.replay ? 'As it was' : o.won ? 'Victory' : 'Defeat'}</h1>
      <p class="where">{o.replay ? `This is roughly how ${P.who.split(',')[0]} fought it.` : why(o.won, o.why)}</p>
      <table class="tally"><thead><tr><th scope="col">After {span(o.secs)}</th><th scope="col">Began</th><th scope="col">Fell</th><th scope="col">Ran</th></tr></thead><tbody><Row name={me.short} c={o.mine} k={b.men} flag={me.flag} /><Row name={foe.short} c={o.theirs} k={b.men} flag={foe.flag} /></tbody></table>
      {!o.replay && <Tries />}
      {!o.won && !o.replay && n >= 2 && <div class="tip"><h2>What they knew then</h2><p>{P.tip}</p></div>}
      {!o.won && !o.replay && <Units o={o} />}
      <div class="foot">
        <Btn class="main" onClick={() => session.value!.again()}>{o.won || o.replay ? 'Back to the line' : 'Change your line and try again'}</Btn>
        {!o.replay && n > 0 && <Btn onClick={share}>{said || 'Share'}</Btn>}
        {known && P.best && !o.replay && <Btn onClick={() => session.value!.begin(P.best, true)}>Watch how it was done</Btn>}
      </div>
      {(o.rec.won > 0 || o.replay) && <div class="after"><h2>What really happened</h2><p>{b.after}</p><p>{b.numbers}</p></div>}
      {(o.won || o.replay) && <Units o={o} />}
      {o.rec.won > 0 && <div class="next">{day && <p><b>{s.won}</b> {s.won === 1 ? 'battle' : 'battles'} won, <b>{s.cur}</b> {s.cur === 1 ? 'day' : 'days'} in a row, best run <b>{s.best}</b>.</p>}{now ? <Countdown /> : <button type="button" class="link" onClick={toToday}>Go to today's battle</button>}<button type="button" class="link" onClick={() => (sheet.value = 'battles')}>Fight an earlier battle</button></div>}
    </main>);
}
export function Tries() { const r = ui.out.value!.rec; return <ol class="tries" aria-label="Your attempts">{r.tries.slice(-8).map((t, i) => { const n = t.won ? 10 : Math.max(0, Math.min(9, Math.round(t.share * 10))); return <li key={i} class={t.won ? 'won' : ''} aria-label={t.won ? 'Won' : `Lost, ${n * 10}% of the way`}>{[...Array(10)].map((_, k) => <i key={k} class={k < n ? 'on' : ''} />)}</li>; })}</ol>; }
function Countdown() { const [ms, set] = useState(msToNext()); useEffect(() => { const t = setInterval(() => set(msToNext()), 1000); return () => clearInterval(t); }, []); const s = Math.floor(ms / 1000), p = (n: number) => String(n).padStart(2, '0'); return <p>Next battle in <b>{Math.floor(s / 3600)}:{p(Math.floor(s / 60) % 60)}:{p(s % 60)}</b>.</p>; }
