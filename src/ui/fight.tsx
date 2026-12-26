import { keep, save } from '../game/daily.ts';
import { play, ui } from '../game/session.ts';
import { session } from './app.tsx';
import { Btn, Flag, lit, mmss, Mute, num, Pick, round } from './bits.tsx';
import { useCover } from './cover.ts';

export function Fight() {
  const b = ui.battle.value, U = ui.units.value, side = (mine: boolean) => { let n = 0, all = 0; for (const u of U) if (isFoe(u.side) !== mine) { all += u.n; if (!u.broken && !u.waiting) n += u.ready; else if (u.waiting) n += u.n; } return [n, all]; }, [a, an] = side(true), [f, fn] = side(false), P = play(), over = ui.phase.value === 'over', g = P.goal, t = ui.time.value, left = (g.kind === 'hold' || g.kind === 'last' ? g.t : P.time) - t, me = b.sides[ui.me.value], foe = b.sides.find((s, i) => i !== ui.me.value && s.play) ?? b.sides.find((_, i) => i !== ui.me.value)!, one = b.men, top = useCover<HTMLDivElement>('top'), bar = useCover<HTMLDivElement>('bottom');
  return (
    <>
      <div class="score" aria-live="off" ref={top}>
        <div class="us"><b><Flag name={me.flag} h={18} />{me.short}</b><span>{num(round(a * one))}</span><i><em style={{ width: `${(a / Math.max(1, an)) * 100}%`, background: lit(me.color) }} />{g.kind === 'last' && g.keep ? <s style={{ left: `${g.keep * 100}%` }} /> : null}</i></div>
        <p class="clock"><b>{mmss(left)}</b><span>{g.kind === 'hold' || g.kind === 'last' ? 'to hold' : 'left'}</span></p>
        <div class="them"><b>{foe.short}<Flag name={foe.flag} h={18} /></b><span>{num(round(f * one))}</span><i><em style={{ width: `${(f / Math.max(1, fn)) * 100}%`, background: lit(foe.color) }} /></i></div>
      </div>
      <ol class="feed" aria-live="polite">{over && ui.shown.value ? null : ui.feed.value.map(l => <li key={l.id} class={l.loud ? 'loud' : ''} style={{ '--c': lit(l.color) }}>{l.text}</li>)}</ol>
      <div class="play" ref={bar}>
        <Btn class="pause" on={ui.paused.value} aria-label={ui.paused.value ? 'Go on' : 'Pause'} onClick={() => (ui.paused.value = !ui.paused.value)}><svg viewBox="0 0 20 20" aria-hidden="true">{ui.paused.value ? <path d="M5 2.500l12 7.500-12 7.500z" /> : <path d="M4 3h4v14H4zM12 3h4v14h-4z" />}</svg></Btn>
        <Pick label="Speed" value={ui.speed.value} set={v => { ui.speed.value = v; ui.paused.value = false; }} items={[[0.5, '½×'], [1, '1×'], [2, '2×'], [4, '4×']]} />
        <Pick label="Camera" value={ui.cam.value} set={v => { if (v === 'follow' && !U.some(u => u.id === ui.sel.value && !u.gone)) ui.sel.value = U.find(u => u.mine && !u.gone)?.id ?? null; ui.cam.value = v; }} items={[['free', 'Free'], ['follow', 'Follow'], ['film', 'Film']]} />
        <Btn on={save.value.tags} onClick={() => keep({ tags: !save.value.tags })}>Signs</Btn>
        <Mute />
        {over ? <Btn onClick={() => (ui.shown.value = !ui.shown.value)}>{ui.shown.value ? 'Watch the field' : 'Result'}</Btn> : <Btn onClick={() => session.value!.again()}>{ui.replay.value ? 'Stop' : 'Start over'}</Btn>}
      </div>
    </>);
}
export const isFoe = (side: number) => { if (!side) return false; const b = ui.battle.value, o = [ui.me.value, ...b.sides.map((_, i) => i).filter(i => i !== ui.me.value)]; if (b.hostile) return b.hostile[o[0]][o[side]]; const a = b.sides[o[0]].ally; return !(a !== undefined && b.sides[o[side]].ally === a); };
