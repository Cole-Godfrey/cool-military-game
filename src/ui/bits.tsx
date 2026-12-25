// small shared pieces: map symbols, buttons, numbers.
import type { ComponentChildren, JSX } from 'preact';
import type { Kind } from '../sim/types.ts';

// the signs used on battle maps: a solid block for foot, a block cut corner to corner for horse, wheels and a barrel for guns
export function Sym({ kind, shot, color, off }: { kind: Kind; shot?: boolean; color: string; off?: boolean }) {
  const c = off ? '#9a9a96' : color, w = '#fff';
  return (
    <svg class="sym" viewBox="0 0 30 20" aria-hidden="true">
      {kind === 'crew' ? <><rect x="1" y="1" width="28" height="18" fill={w} stroke={c} stroke-width="2" /><path d="M6 4.5v11M13 4.5v11M9.500 10H25" stroke={c} stroke-width="3" /></>
        : kind === 'horse' ? <><rect x="1" y="1" width="28" height="18" fill={w} stroke={c} stroke-width="2" /><path d="M1 19V1h28z" fill={c} /></>
          : kind === 'elephant' ? <><rect x="1" y="1" width="28" height="18" fill={c} /><circle cx="15" cy="8.500" r="4.600" fill={w} /><path d="M15 9v8M8 15c2.500 0 4-1.500 4.500-4M22 15c-2.500 0-4-1.500-4.500-4" stroke={w} stroke-width="2.200" fill="none" /></>
            : kind === 'tank' ? <><rect x="1" y="1" width="28" height="18" fill={c} /><path d="M5 5.500h17M5 14.500h17" stroke={w} stroke-width="2.600" /><path d="M12 10h14" stroke={w} stroke-width="2" /><circle cx="12" cy="10" r="2.800" fill={w} /></>
              : <><rect x="1" y="1" width="28" height="18" fill={c} />{shot && <path d="M15 4.500v11M10.500 9L15 4.500 19.500 9" stroke={w} stroke-width="2.400" fill="none" />}</>}
    </svg>
  );
}
export const num = (n: number) => Math.round(n).toLocaleString('en-US');
export const round = (n: number) => { const k = n >= 20000 ? 500 : n >= 5000 ? 100 : n >= 1000 ? 50 : n >= 200 ? 10 : 1; return Math.round(n / k) * k; };
export const mmss = (s: number) => { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export const span = (s: number) => { const m = Math.floor(s / 60), r = Math.round(s % 60); return [m ? `${m} minute${m > 1 ? 's' : ''}` : '', r ? `${r} seconds` : ''].filter(Boolean).join(' '); };
type B = Omit<JSX.IntrinsicElements['button'], 'children'> & { children: ComponentChildren; on?: boolean; disabled?: boolean };
export const Btn = ({ children, on, class: c, ...p }: B) => <button type="button" class={`btn ${c ?? ''}`} aria-pressed={on} {...p}>{children}</button>;
export function Pick<T extends string | number>({ label, value, set, items }: { label: string; value: T; set: (v: T) => void; items: [T, string][] }) {
  return <div class="pick" role="group" aria-label={label}>{items.map(([v, n]) => <button type="button" key={v} aria-pressed={v === value} onClick={() => set(v)}>{n}</button>)}</div>;
}
