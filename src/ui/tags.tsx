import { useEffect, useRef } from 'preact/hooks';
import { save } from '../game/daily.ts';
import { ui } from '../game/session.ts';
import { session } from './app.tsx';
import { Sym } from './bits.tsx';

// the little signs that float over each unit
export function Tags() {
  const box = useRef<HTMLDivElement>(null), ph = ui.phase.value, s = session.value;
  useEffect(() => { if (!s) return; s.onTags = () => { const el = box.current; if (!el) return; const us = ui.units.value, plan = ui.phase.value === 'plan', near = s.lineK < 1.5; for (let i = 0; i < el.children.length; i++) { const c = el.children[i] as HTMLElement, u = us[i]; if (!u || u.gone || u.waiting) { c.hidden = true; continue; } let p: [number, number] | null = null; if (plan) p = s.screen(u.x, u.z, 3.4 + (u.kind === 'horse' ? 0.8 : 0)); else { const a = s.world.army, j = u.first; void j; void a; p = s.screen(u.x, u.z, 3.2 + (u.kind === 'horse' ? 0.8 : 0)); } if (!p || p[0] < -60 || p[1] < -40 || p[0] > s.size[0] + 60 || p[1] > s.size[1] + 40) { c.hidden = true; continue; } c.hidden = false; c.style.transform = `translate(${p[0].toFixed(1)}px, ${p[1].toFixed(1)}px)`; c.classList.toggle('named', plan && (near || u.id === ui.sel.value)); } }; return () => { s.onTags = null; }; }, [s]);
  if (ph === 'brief' || ph === 'load' || (ph !== 'plan' && !save.value.tags)) return null;
  return (
    <div class="tags" ref={box}>{ui.units.value.map(u => { const k = Math.max(0, u.ready / u.n), low = u.mor < 38; return (
      <button type="button" key={u.i} tabIndex={-1} class={`tag${u.broken ? ' broke' : ''}${ui.sel.value === u.id ? ' on' : ''}`} onClick={() => { if (ph === 'plan') { if (u.mine) ui.sel.value = u.id; } else { ui.sel.value = u.id; ui.cam.value = 'follow'; } }} aria-label={u.name}>
        <Sym kind={u.kind} shot={u.shot} color={u.color} off={u.broken} />{ph !== 'plan' && !u.broken && <i class={low ? 'low' : ''} style={{ width: `${k * 100}%` }} />}<b>{u.name}</b>
      </button>); })}</div>);
}
