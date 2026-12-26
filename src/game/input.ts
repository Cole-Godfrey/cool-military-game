// mouse, touch and keys on the battlefield.
import type { Orders } from '../sim/types.ts';
import type { Pt } from '../render/marks.ts';
import type { Session, UnitView } from './session.ts';
import { keep, save } from './daily.ts';
import { canWiden, ui } from './session.ts';
import { TROOPS } from './troops.ts';

type Mode = 'none' | 'pan' | 'orbit' | 'unit' | 'turn' | 'left' | 'right' | 'dot';
const loose = (o: Partial<Orders> | undefined) => (o?.shape === 'loose' ? 2.1 : o?.shape === 'wall' ? 0.86 : 1);
export class Input {
  private pts = new Map<number, Pt>(); private mode: Mode = 'none'; private from: Pt = [0, 0]; private at: Pt = [0, 0]; private moved = 0; private grab: Pt = [0, 0]; private dot = -1; private job: (() => void) | null = null; private keys = new Set<string>(); private pinch: { d: number; a: number } | null = null; private off: (() => void)[] = []; private btn = 0; private sign: UnitView | null = null;
  constructor(private s: Session, private el: HTMLCanvasElement) {
    const on = <K extends string>(t: EventTarget, k: K, f: (e: any) => void, o?: AddEventListenerOptions) => { t.addEventListener(k, f, o); this.off.push(() => t.removeEventListener(k, f, o)); };
    on(el, 'pointerdown', this.down); on(el, 'pointermove', this.move); on(el, 'pointerup', this.up); on(el, 'pointercancel', this.up); on(el, 'contextmenu', e => e.preventDefault()); on(el, 'wheel', this.wheel, { passive: false }); on(window, 'keydown', this.key); on(window, 'keyup', e => this.keys.delete(e.key.toLowerCase())); on(window, 'blur', () => this.keys.clear()); s.onFrame = this.tick; s.onSign = (e, u) => (e instanceof WheelEvent ? this.wheel(e) : this.down(e, u)); // the signs over the units lie on top of the picture and hand everything on
  }
  close() { for (const f of this.off) f(); }
  private get plan() { return ui.phase.value === 'plan'; }
  // pixels from a point of the screen to the ground a unit stands on
  private gap(u: UnitView, x: number, y: number) {
    const c = Math.cos(u.yaw), s = Math.sin(u.yaw), P = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => this.s.screen(u.x + a * u.hw * c + b * u.hd * s, u.z - a * u.hw * s + b * u.hd * c, 0.3)); let d = 1e9, side = 0;
    for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4]; if (!a || !b) return 1e9; const p = b[0] - a[0], q = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * p + (y - a[1]) * q) / (p * p + q * q || 1))); d = Math.min(d, Math.hypot(a[0] + p * t - x, a[1] + q * t - y)); side += Math.sign(p * (y - a[1]) - q * (x - a[0])); } return Math.abs(side) === 4 ? 0 : d;
  }
  private get metre() { const s = this.s; return s.size[1] / (2 * s.rig.now.dist * Math.tan((s.world.frame.cam.fov * Math.PI) / 360)); } // pixels
  private down = (e: PointerEvent, sign: UnitView | null = null) => {
    (document.activeElement as HTMLElement | null)?.blur?.(); this.el.setPointerCapture(e.pointerId); const b = this.el.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; this.pts.set(e.pointerId, [x, y]); if (ui.cam.value === 'film' && ui.phase.value !== 'brief') ui.cam.value = 'free'; if (this.pts.size === 2) { this.s.settle(); this.mode = 'none'; const [p, q] = [...this.pts.values()]; this.moved = 99; this.pinch = { d: Math.hypot(p[0] - q[0], p[1] - q[1]), a: Math.atan2(q[1] - p[1], q[0] - p[0]) }; this.from = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; return; } if (this.pts.size > 2) return;
    this.from = this.at = [x, y]; this.moved = 0; this.btn = e.button; this.sign = sign; if (e.button === 2 || e.button === 1 || e.altKey || e.shiftKey) { this.mode = 'orbit'; return; } this.mode = 'pan'; if (!this.plan) return; const s = this.s, touch = e.pointerType === 'touch', R = sign ? 15 : touch ? 30 : 20, u = s.view(ui.sel.value);
    const g = s.pick(e.clientX, e.clientY), hit = sign ?? (g && s.unitAt(g[0], g[1], true));
    if (u && !u.fixed && (!sign?.mine || sign.id === u.id)) { // a handle has to be nearer than the unit it belongs to and than the one under the finger
      const h = s.handles(u), o = s.specOf(u.id).orders, disc = s.lineK * this.metre; let best = sign ? 0 : Math.min(this.gap(u, x, y), hit?.mine && hit.id !== u.id ? this.gap(hit, x, y) : 1e9);
      const grip = (p: Pt, m: Mode, dot = -1) => { const q = s.screen(p[0], p[1], 0.3), d = q ? Math.hypot(q[0] - x, q[1] - y) : 1e9, e = Math.max(0, d - disc); if (d < Math.max(R, disc) && e <= best) { best = e - 1e-3; this.mode = m; this.dot = dot; } };
      grip(h.turn, 'turn'); if (canWiden(u, o?.shape)) { grip(h.left, 'left'); grip(h.right, 'right'); } (o?.path ?? []).forEach((p, i) => grip(p, 'dot', i)); if (this.mode !== 'pan') return;
    }
    if (ui.route.value || !g) return; if (!hit?.mine) return; const was = ui.sel.value === hit.id; if (!touch || was) { this.mode = hit.fixed ? 'pan' : 'unit'; const sp = s.specOf(hit.id); this.grab = [sp.x - g[0], sp.z - g[1]]; } if (!touch && !was) { ui.sel.value = hit.id; s.mark(); s.onTap?.(0.6); }
  };
  private move = (e: PointerEvent) => {
    if (!this.pts.has(e.pointerId)) return; const b = this.el.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, dx = x - this.at[0], dy = y - this.at[1]; this.pts.set(e.pointerId, [x, y]); const s = this.s, rig = s.rig;
    if (this.pinch && this.pts.size === 2) { const [p, q] = [...this.pts.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]), a = Math.atan2(q[1] - p[1], q[0] - p[0]), c: Pt = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; let da = a - this.pinch.a; if (da > Math.PI) da -= 6.283185; if (da < -Math.PI) da += 6.283185; s.hands = performance.now(); rig.stiff = 16; rig.zoom(this.pinch.d / Math.max(20, d)); rig.turn(da, (c[1] - this.from[1]) * 0.004); this.slide(c[0] - this.from[0], 0); this.from = c; this.pinch = { d, a }; return; }
    this.at = [x, y]; this.moved = Math.max(this.moved, Math.hypot(x - this.from[0], y - this.from[1])); if (this.moved < 4) return;
    if (this.mode === 'orbit') { s.hands = performance.now(); rig.stiff = 16; rig.turn(dx * 0.0052, dy * 0.0042); return; } if (this.mode === 'pan') { this.slide(dx, dy); return; } const u = s.view(ui.sel.value); if (!u || this.mode === 'none') return; const g = s.pick(e.clientX, e.clientY); if (!g) return; const mode = this.mode;
    this.job = () => {
      const sp = s.specOf(u.id), o = sp.orders ?? {}; if (mode === 'unit') s.set(u.id, { x: g[0] + this.grab[0], z: g[1] + this.grab[1] });
      else if (mode === 'turn') { const v = s.view(u.id)!, a0 = (sp.face * Math.PI) / 180, d = (sp.x - v.x) * Math.sin(a0) + (sp.z - v.z) * Math.cos(a0), step = e.shiftKey ? 1 : 5, f = Math.round((Math.atan2(g[0] - v.x, g[1] - v.z) * 57.29578) / step) * step, a = f / 57.29578; s.set(u.id, { face: f, x: v.x + Math.sin(a) * d, z: v.z + Math.cos(a) * d }); }
      else if (mode === 'left' || mode === 'right') { const v = s.view(u.id)!, c = Math.cos(v.yaw), q = Math.sin(v.yaw), l = Math.abs((g[0] - v.x) * c - (g[1] - v.z) * q), T = TROOPS[sp.troop]; s.set(u.id, { files: Math.max(3, Math.min(u.n, Math.round((2 * Math.max(1, l - 2.6 * s.lineK)) / (T.file * loose(o))))) }); }
      else if (mode === 'dot') { const p = (o.path ?? []).slice(); p[this.dot] = g; s.set(u.id, { orders: { path: p } }); } };
  };
  private slide(dx: number, dy: number) { const s = this.s, k = (2 * s.rig.want.dist * Math.tan((s.world.frame.cam.fov * Math.PI) / 360)) / s.size[1]; if (ui.cam.value === 'follow') ui.cam.value = 'free'; s.hands = performance.now(); s.rig.stiff = 16; s.rig.pan(-dx * k, (dy * k) / Math.max(0.35, Math.sin(s.rig.want.pitch))); }
  private up = (e: PointerEvent) => {
    if (!this.pts.delete(e.pointerId)) return; if (this.pinch) { if (this.pts.size < 2) { this.pinch = null; this.mode = 'pan'; for (const p of this.pts.values()) this.at = this.from = p; } return; } const s = this.s, click = this.moved < 5 && e.type === 'pointerup', mode = this.mode, sign = this.sign; this.sign = null; this.mode = 'none'; this.job?.(); this.job = null; if (this.plan) { s.settle(); if (!click && /unit|turn|left|right|dot/.test(mode)) s.onTap?.(1); } if (!click) return; const g = s.pick(e.clientX, e.clientY);
    if (this.plan) { const u = s.view(ui.sel.value); if (mode === 'dot' && u) { const p = (s.specOf(u.id).orders?.path ?? []).filter((_, i) => i !== this.dot); s.set(u.id, { orders: { path: p } }); return; } const to: Pt | null = sign ? [sign.x, sign.z] : g; if (!to) return; if (u && !u.fixed && (ui.route.value || this.btn === 2)) { s.addPoint(u.id, to); s.onTap?.(0.8); return; } const h = sign ?? s.unitAt(to[0], to[1], true); if (h && !h.mine) return; ui.sel.value = h ? h.id : null; s.mark(); return; }
    if ((ui.phase.value === 'fight' || ui.phase.value === 'over') && (g || sign)) { const h = sign ?? s.unitAt(g![0], g![1], false, 2); if (h) { ui.sel.value = h.id; ui.cam.value = 'follow'; } }
  };
  private wheel = (e: WheelEvent) => { e.preventDefault(); if (ui.cam.value === 'film' && ui.phase.value !== 'brief') ui.cam.value = 'free'; const k = Math.exp(Math.max(-60, Math.min(60, e.deltaY * (e.deltaMode ? 16 : 1))) * (e.ctrlKey ? 0.011 : 0.0024)), g = this.s.pick(e.clientX, e.clientY); this.s.hands = performance.now(); this.s.rig.stiff = 12; this.s.rig.zoom(k, ui.cam.value === 'free' && g ? g : undefined); };
  private key = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase(), ph = ui.phase.value; if ((e.metaKey || e.ctrlKey) && k === 'z' && !e.shiftKey && ph === 'plan') { this.s.undo(); e.preventDefault(); return; } if (e.metaKey || e.ctrlKey || (e.target as HTMLElement).closest?.('input,select,textarea,dialog')) return; const live = ph === 'fight' || ph === 'over'; if (k === ' ') { if (live) { ui.paused.value = !ui.paused.value; e.preventDefault(); } return; } if (k === 'm') { keep({ mute: !save.value.mute }); return; } if (live && (k === '1' || k === '2' || k === '3')) { ui.speed.value = [1, 2, 4][+k - 1]; ui.paused.value = false; return; }
    if (ph === 'plan') { if (k === 'escape') { if (ui.route.value) ui.route.value = false; else ui.sel.value = null; this.s.mark(); return; } if (k === 'n') { const l = ui.units.value.filter(u => u.mine); const i = l.findIndex(u => u.id === ui.sel.value); ui.sel.value = l[(i + (e.shiftKey ? l.length - 1 : 1)) % l.length].id; this.s.mark(); e.preventDefault(); return; } if ((k === 'backspace' || k === 'delete') && ui.sel.value) { const p = this.s.specOf(ui.sel.value).orders?.path ?? []; if (p.length) this.s.set(ui.sel.value, { orders: { path: p.slice(0, -1) } }); return; } }
    if (/^(w|a|s|d|q|e|arrow\w+|\+|-|=)$/.test(k)) { this.keys.add(k); if (k.startsWith('arrow')) e.preventDefault(); }
  };
  private tick = (dt: number) => { if (this.job) { const j = this.job; this.job = null; j(); } if (!this.keys.size || ui.phase.value === 'brief' || ui.phase.value === 'load') return; const K = this.keys, r = this.s.rig, v = dt * (14 + r.want.dist * 0.75), h = (a: string, b: string) => (K.has(a) || K.has(b) ? 1 : 0); if (ui.cam.value !== 'free' && ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].some(k => K.has(k))) ui.cam.value = 'free'; this.s.hands = performance.now(); r.stiff = 9; r.pan((h('d', 'arrowright') - h('a', 'arrowleft')) * v, (h('w', 'arrowup') - h('s', 'arrowdown')) * v); r.turn((h('q', 'q') - h('e', 'e')) * dt * 1.6, 0); if (h('+', '=') || h('-', '-')) r.zoom(Math.exp((h('-', '-') - h('+', '=')) * dt * 1.6)); };
}
