// small shared pieces: map symbols, buttons, numbers.
import type { ComponentChildren, JSX } from 'preact';
import { keep, save } from '../game/daily.ts';
import { flagUrl } from '../game/flags.ts';
import type { Kind } from '../sim/types.ts';

// dark or light lettering, whichever reads better on a colour
const lum = (c: number[]) => { const [r, g, b] = c.map(q => { const v = q / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }, rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
export const on = (hex: string) => (lum(rgb(hex)) > 0.262 ? '#16181b' : '#fff');
// an army's colour, light enough to see on the dark panels
export const lit = (hex: string) => { let c = rgb(hex); while (lum(c) < 0.15) c = c.map(v => v + (255 - v) * 0.08); return `rgb(${c.map(Math.round).join()})`; };
export const Flag = ({ name, h }: { name: string; h: number }) => <img class="flag" src={flagUrl(name, Math.round(h * 2))} height={h} alt="" />;

// the signs used on battle maps: a solid block for foot, a block cut corner to corner for horse, wheels and a barrel for guns
export function Sym({ kind, shot, color, off }: { kind: Kind; shot?: boolean; color: string; off?: boolean }) {
  const c = off ? '#9a9a96' : color, w = '#fff', k = on(c);
  return (
    <svg class="sym" viewBox="0 0 30 20" aria-hidden="true">
      {kind === 'crew' ? <><rect x="1" y="1" width="28" height="18" fill={w} stroke={c} stroke-width="2" /><path d="M6 4.5v11M13 4.5v11M9.500 10H25" stroke={c} stroke-width="3" /></>
        : kind === 'horse' ? <><rect x="1" y="1" width="28" height="18" fill={w} stroke={c} stroke-width="2" /><path d="M1 19V1h28z" fill={c} /></>
          : kind === 'elephant' ? <><rect x="1" y="1" width="28" height="18" fill={c} /><circle cx="15" cy="8.500" r="4.600" fill={k} /><path d="M15 9v8M8 15c2.500 0 4-1.500 4.500-4M22 15c-2.500 0-4-1.500-4.500-4" stroke={k} stroke-width="2.200" fill="none" /></>
            : kind === 'tank' ? <><rect x="1" y="1" width="28" height="18" fill={c} /><path d="M5 5.500h17M5 14.500h17" stroke={k} stroke-width="2.600" /><path d="M12 10h14" stroke={k} stroke-width="2" /><circle cx="12" cy="10" r="2.800" fill={k} /></>
              : <><rect x="1" y="1" width="28" height="18" fill={c} />{shot && <path d="M15 4.500v11M10.500 9L15 4.500 19.500 9" stroke={k} stroke-width="2.400" fill="none" />}</>}
    </svg>
  );
}
export const num = (n: number) => Math.round(n).toLocaleString('en-US');
export const round = (n: number) => { const k = n >= 20000 ? 500 : n >= 5000 ? 100 : n >= 1000 ? 50 : n >= 200 ? 10 : 1; return Math.round(n / k) * k; };
export const mmss = (s: number) => { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export const portion = (k: number) => ([[1 / 4, 'a quarter'], [1 / 3, 'a third'], [1 / 2, 'half'], [2 / 3, 'two thirds']] as const).find(([v]) => Math.abs(v - k) < 0.03)?.[1] ?? `${Math.round(k * 100)}%`;
export const span = (s: number) => { const m = Math.floor(s / 60), r = Math.round(s % 60); return [m ? `${m} minute${m > 1 ? 's' : ''}` : '', r ? `${r} seconds` : ''].filter(Boolean).join(' '); };
type B = Omit<JSX.IntrinsicElements['button'], 'children'> & { children: ComponentChildren; on?: boolean; disabled?: boolean };
export const Btn = ({ children, on, class: c, ...p }: B) => <button type="button" class={`btn ${c ?? ''}`} aria-pressed={on} {...p}>{children}</button>;
// sound on or off. the volumes in the settings are kept
export function Mute({ c = '' }: { c?: string }) { const off = save.value.mute; return <Btn class={`icon ${c}`} on={off} aria-label={off ? 'Turn the sound on' : 'Turn the sound off'} title={off ? 'Sound on' : 'Sound off'} onClick={() => keep({ mute: !off })}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 7.500h3.500L11 3.500v13L6.500 12.500H3z" fill="currentColor" />{off ? <path d="M13.500 7.500l4.500 5M18 7.500l-4.500 5" stroke="currentColor" stroke-width="1.800" /> : <path d="M13.300 7.300a4 4 0 0 1 0 5.400M15.600 5a7.200 7.200 0 0 1 0 10" stroke="currentColor" stroke-width="1.800" fill="none" />}</svg></Btn>; }
export function Pick<T extends string | number>({ label, value, set, items }: { label: string; value: T; set: (v: T) => void; items: [T, string][] }) {
  return <div class="pick" role="group" aria-label={label}>{items.map(([v, n]) => <button type="button" key={v} aria-pressed={v === value} onClick={() => set(v)}>{n}</button>)}</div>;
}
