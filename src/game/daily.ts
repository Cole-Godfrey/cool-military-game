// which battle belongs to which day, and what the player has done so far.
import { signal } from '@preact/signals';
import { BATTLES } from './battles/index.ts';
import type { Plan } from './battle.ts';

export const FIRST = [2026, 11, 1] as const; // puzzle number 1
export const dayNo = (d = new Date()) => Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(...FIRST)) / 864e5) + 1;
export const dateOf = (n: number) => { const d = new Date(Date.UTC(...FIRST) + (n - 1) * 864e5); return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()); };
export const msToNext = (now = new Date()) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() - now.getTime();

export interface Pick { battle: string; side: number }
// one full round uses every battle once per playable side. battles land on their own anniversary when they have one
const slots = (): Pick[] => BATTLES.flatMap(b => b.sides.map((s, i) => ({ battle: b.id, side: i, ok: !!s.play })).filter(p => p.ok)).map(({ battle, side }) => ({ battle, side }));
const shuffle = <T,>(a: T[], seed: number) => { const o = a.slice(); let s = seed | 0; const r = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };
const plans = new Map<number, Map<number, Pick>>();
function year(y: number): Map<number, Pick> {
  const got = plans.get(y); if (got) return got; const out = new Map<number, Pick>(), d0 = dayNo(new Date(y, 0, 1)), n = dayNo(new Date(y + 1, 0, 1)) - d0, B = BATTLES, main = (id: string) => { const b = B.find(q => q.id === id)!; const sides = b.sides.map((s, i) => (s.play ? i : -1)).filter(i => i >= 0); return sides[y % sides.length]; };
  for (const b of B) if (b.day) { const same = B.filter(o => o.day && o.day[0] === b.day![0] && o.day[1] === b.day![1]); if (same[y % same.length] === b) out.set(dayNo(new Date(y, b.day[0] - 1, b.day[1])), { battle: b.id, side: main(b.id) }); } // two on one day take turns
  const fixed = [...[...out.entries()].map(([k, p]): [number, string] => [k, p.battle]), ...B.filter(b => b.day).map((b): [number, string] => [dayNo(new Date(y + 1, b.day![0] - 1, b.day![1])), b.id])], near = (id: string, k: number, gap: number) => fixed.some(([q, p]) => p === id && Math.abs(q - k) < gap) || [...Array(gap).keys()].some(j => (out.get(k - j - 1) ?? (y > FIRST[0] && k - j - 1 < d0 ? year(y - 1).get(k - j - 1) : undefined))?.battle === id);
  let bag: Pick[] = [], round = 0; const gap = Math.max(1, Math.min(21, B.length >> 1)); for (let k = d0; k < d0 + n; k++) { if (out.has(k)) continue; if (bag.length < 6) bag = bag.concat(shuffle(slots(), y * 131 + round++ * 17)); let i = bag.findIndex(p => !near(p.battle, k, gap)); if (i < 0) { i = bag.length; bag = bag.concat(shuffle(slots(), y * 131 + round++ * 17)); while (i < bag.length - 1 && near(bag[i].battle, k, gap)) i++; } out.set(k, bag.splice(i, 1)[0]); }
  plans.set(y, out); return out;
}
export const pickFor = (n: number): Pick => year(dateOf(n).getFullYear()).get(n) ?? slots()[0];

// ---------- saved progress
export interface Try { won: boolean; share: number; mine: number; theirs: number; secs: number; why: string } // share = how much of the goal was reached
// won = attempt number of the first win, 0 if none. on = the day it was won, as only wins on the day itself count for a run. a battle opened before midnight and won after it still counts
export interface Rec { tries: Try[]; won: number; on?: number; plan?: Plan }
export interface Save { days: Record<string, Rec>; free: Record<string, Rec>; seen: boolean; sound: number; music: number; mute: boolean; quality: number; tags: boolean; gore: boolean }
const KEY = 'muster.v1', blank: Save = { days: {}, free: {}, seen: false, sound: 0.8, music: 0.6, mute: false, quality: 0, tags: true, gore: true };
const read = (): Save => { try { return { ...blank, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return { ...blank }; } };
export const save = signal<Save>(typeof localStorage === 'undefined' ? blank : read());
export const keep = (p: Partial<Save>) => { save.value = { ...save.value, ...p }; try { localStorage.setItem(KEY, JSON.stringify(save.value)); } catch { /* private mode */ } };
if (typeof window !== 'undefined') window.addEventListener('storage', e => { if (e.key === KEY) save.value = read(); }); // another tab of the game wrote something
export const freeKey = (p: Pick) => p.battle + ':' + p.side;
export const recOf = (day: number | null, p: Pick): Rec => (day ? save.value.days[day] : save.value.free[freeKey(p)]) ?? { tries: [], won: 0 };
export function record(day: number | null, p: Pick, t: Try, plan: Plan, opened = dayNo()): Rec { const r = recOf(day, p), n: Rec = { tries: [...r.tries, t], won: r.won || (t.won ? r.tries.length + 1 : 0), on: r.on ?? (t.won ? (dayNo() - opened > 1 ? dayNo() : opened) : undefined), plan }; if (day) keep({ days: { ...save.value.days, [day]: n } }); else keep({ free: { ...save.value.free, [freeKey(p)]: n } }); return n; }
// the line-up as it stands, so that closing the page loses nothing
export function draft(day: number | null, p: Pick, plan: Plan) { const n: Rec = { ...recOf(day, p), plan }; if (day) keep({ days: { ...save.value.days, [day]: n } }); else keep({ free: { ...save.value.free, [freeKey(p)]: n } }); }
export function stats(today = dayNo()) { const d = save.value.days, wins = Object.keys(d).map(Number).filter(k => d[k].won), days = wins.filter(k => d[k].on === k).sort((a, b) => a - b), ok = (k: number) => !!d[k]?.won && d[k].on === k; let cur = 0; for (let k = ok(today) ? today : today - 1; ok(k); k--) cur++; let best = 0, run = 0, last = -9; for (const k of days) { run = k === last + 1 ? run + 1 : 1; best = Math.max(best, run); last = k; } const played = Object.values(d).filter(r => r.tries.length).length, spread = [0, 0, 0, 0, 0, 0]; for (const k of wins) spread[Math.min(5, d[k].won - 1)]++; return { played, won: wins.length, cur, best, spread }; }
// one row per attempt, ten squares for how close it came
export function shareText(day: number | null, name: string, side: string, r: Rec, url: string) { const rows = r.tries.slice(0, 8).map(t => { const n = t.won ? 10 : Math.max(0, Math.min(9, Math.round(t.share * 10))); return (t.won ? '🟩' : '🟥').repeat(n) + '⬜'.repeat(10 - n); }); const more = r.tries.length > 8 ? `\n+${r.tries.length - 8} more` : ''; return `Muster${day ? ' ' + day : ''}: ${name}\n${side}, ${r.won ? (r.won === 1 ? 'won first time' : `won on attempt ${r.won}`) : `${r.tries.length} ${r.tries.length === 1 ? 'defeat' : 'defeats'} so far`}\n${rows.join('\n')}${more}\n${url}`; }
