// tells the camera which edges of the screen are behind panels, so what it looks at stays in the open part.
import { useLayoutEffect, useRef } from 'preact/hooks';
import { session } from './app.tsx';

type Edge = 'left' | 'top' | 'bottom' | 'card'; // card: part of the bottom panel, except on a phone held sideways, where it stands on the left
const all = new Map<HTMLElement, Edge>();
function measure() {
  const s = session.value; if (!s) return; const W = innerWidth, H = innerHeight, c = [0, 0, 0, 0];
  for (const [e, k] of all) { if (!e.offsetWidth) continue; /* hidden */ if (k === 'card') { if (getComputedStyle(e).position === 'absolute') c[0] = Math.max(c[0], e.getBoundingClientRect().right); continue; } const w = e.offsetWidth, x = e.offsetLeft, y = e.offsetTop; if (k === 'left' && w < W * 0.8) c[0] = Math.max(c[0], x + w); else if (k === 'top') c[1] = Math.max(c[1], y + e.offsetHeight); else c[3] = Math.max(c[3], H - y); }
  s.cover = c;
}
export function useCover<T extends HTMLElement>(edge: Edge) {
  const ref = useRef<T>(null), s = session.value;
  useLayoutEffect(() => { const e = ref.current; if (!e) return; const ro = new ResizeObserver(measure); all.set(e, edge); ro.observe(e); measure(); return () => { ro.disconnect(); all.delete(e); measure(); }; }, [s]);
  return ref;
}
