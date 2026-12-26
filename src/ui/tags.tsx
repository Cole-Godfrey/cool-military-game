import { useEffect, useRef } from 'preact/hooks';
import { save } from '../game/daily.ts';
import { type Session, ui, type UnitView } from '../game/session.ts';
import { session } from './app.tsx';
import { mmss, Sym } from './bits.tsx';

type Box = [left: number, top: number, right: number, bottom: number];
const wide = (u: UnitView) => (u.name.length + (u.arrive ? 9 : 0)) * 3.5 + 9; // half the width of its name
const hits = (a: Box, b: Box) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

// put every sign over its unit. where two would cover each other the further one moves up, names give way first, and nothing covers the chosen unit, its handles and its route
function place(s: Session, box: HTMLElement, lift: number[]) {
  const units = ui.units.value, plan = ui.phase.value === 'plan', near = s.lineK < 1.5, taken: Box[] = [], sel = plan ? units.find(u => u.mine && u.id === ui.sel.value) : null, shown: { el: HTMLElement; u: UnitView; x: number; y: number }[] = [];
  for (let i = 0; i < box.children.length; i++) {
    const el = box.children[i] as HTMLElement, u = units[i], p = u && !u.gone && !u.waiting ? s.screen(u.x, u.z, (plan ? 3.4 : 3.2) + (u.kind === 'horse' ? 0.8 : u.kind === 'elephant' ? 1.6 : 0)) : null;
    if (!p || p[0] < -60 || p[1] < -40 || p[0] > s.size[0] + 60 || p[1] > s.size[1] + 40) { el.hidden = true; lift[i] = 0; continue; } el.hidden = false; shown.push({ el, u, x: p[0], y: p[1] });
  }
  if (sel && !sel.fixed) { const h = s.handles(sel); for (const g of [h.turn, h.left, h.right, ...(s.specOf(sel.id).orders?.path ?? [])]) { const p = s.screen(g[0], g[1], 0.3); if (p) taken.push([p[0] - 16, p[1] - 12, p[0] + 16, p[1] + 12]); }
    const c = Math.cos(sel.yaw), q = Math.sin(sel.yaw), n = Math.min(12, Math.ceil(sel.hw / (5 * s.lineK))), m = Math.min(5, Math.floor(sel.hd / (4 * s.lineK)));
    for (let i = -n; i <= n; i++) for (let j = -m; j <= m; j++) { const a = (sel.hw * i) / n, b = m ? (sel.hd * j) / m : 0, p = s.screen(sel.x + a * c + b * q, sel.z - a * q + b * c, 0.3); if (p) taken.push([p[0] - 9, p[1] - 8, p[0] + 9, p[1] + 8]); } }
  shown.sort((a, b) => b.y - a.y);
  for (const q of shown) {
    let up = 0; const w = q.u === sel ? wide(q.u) : 14, h = q.u === sel ? 43 : 19, at = (): Box => [q.x - w, q.y - up - h, q.x + w, q.y - up + 6]; for (let k = 0; k < 8; k++) { const t = taken.find(b => hits(at(), b)); if (!t) break; up = q.y + 7 - t[1]; } if (up > 20 && sel && q.u !== sel) { const a = up; up = -27; if (taken.some(b => hits(at(), b))) up = a; } taken.push(at()); // below its unit when there is no room above
    const i = q.u.i; lift[i] = (lift[i] ?? 0) + (up - (lift[i] ?? 0)) * 0.25; q.y -= lift[i]; q.el.style.transform = `translate(${q.x.toFixed(1)}px, ${q.y.toFixed(1)}px)`;
  }
  if (plan) shown.sort((a, b) => +(b.u.id === ui.sel.value) - +(a.u.id === ui.sel.value) || +b.u.mine - +a.u.mine);
  for (const q of shown) { let name = plan && (near || (q.u.mine && q.u.id === ui.sel.value)); if (name) { const w = wide(q.u), b: Box = [q.x - w, q.y - 43, q.x + w, q.y - 21]; if (q.u.id !== ui.sel.value && taken.some(t => hits(b, t))) name = false; else taken.push(b); } q.el.classList.toggle('named', name); }
}
// the little signs that float over each unit
export function Tags() {
  const box = useRef<HTMLDivElement>(null), ph = ui.phase.value, s = session.value;
  useEffect(() => { if (!s) return; const lift: number[] = []; s.onTags = () => { if (box.current) place(s, box.current, lift); }; return () => { s.onTags = null; }; }, [s]);
  if (ph === 'brief' || ph === 'load' || (ph !== 'plan' && !save.value.tags)) return null;
  const press = (u: UnitView) => { if (ph !== 'plan') { ui.sel.value = u.id; ui.cam.value = 'follow'; } else if (u.mine) ui.sel.value = u.id; };
  const pass = (e: PointerEvent | WheelEvent) => { const el = (e.target as HTMLElement).closest('.tag'), u = ui.units.value[el ? [...box.current!.children].indexOf(el) : -1]; if (u) s?.onSign?.(e, u); };
  return (
    <div class="tags" ref={box} onPointerDown={pass} onWheel={pass} onContextMenu={e => e.preventDefault()}>{ui.units.value.map(u => (
      <button type="button" key={u.i} tabIndex={-1} class={`tag${u.broken ? ' broke' : ''}${u.mine && ui.sel.value === u.id ? ' on' : ''}`} onClick={e => { if (!e.detail) press(u); }} aria-label={u.name}>
        <Sym kind={u.kind} shot={u.shot} color={u.color} off={u.broken} />{ph !== 'plan' && !u.broken && <i class={u.mor < 38 ? 'low' : ''} style={{ width: `${Math.max(0, u.ready / u.n) * 100}%` }} />}<b>{u.name}{ph === 'plan' && u.arrive ? `, at ${mmss(u.arrive)}` : ''}</b>
      </button>))}</div>);
}
