// builds the battle sounds from free recordings in raw/audio into two small files and an index.
// run: npx tsx tools/audio/bake-sfx.ts [-w]   (-w also writes every sound as a wav in tmp/snd)
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { add, air, airRound, cut, db, encode, env, eq, fade, gauss, hits, level, load, loud, noise, peak, rng, round, sec, type Snd, speed, SR, tone, trim, wav, wrap } from './dsp.ts';

const RAW = 'raw/audio', OUT = 'public/assets/snd', keepWav = process.argv.includes('-w');
const list = (d: string, re: RegExp) => readdirSync(join(RAW, d), { recursive: true }).map(String).filter(f => re.test(f)).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).map(f => join(RAW, d, f));
const R = rng(1815), pick = <T,>(a: T[]) => a[Math.floor(R() * a.length)], rnd = (a: number, b: number) => a + (b - a) * R();
const sounds: Record<string, Snd[]> = {}, loops: Record<string, Snd> = {}, empty = (s: number) => new Float32Array(sec(s));

// ---------- steel, wood and flesh
// long takes of real weapons struck together, cut into single blows. the dullest and the quietest are left out
const blows = (re: RegExp, n: number, max: number) => [...list('wow1/x', re), ...list('wow2/x', re)].flatMap(f => { const x = load(f), h = hits(x, 0.3, 0.3), p = peak(x); return h.map((t, i) => { const y = cut(x, t - 0.006, Math.min(t + max, (h[i + 1] ?? 99) - 0.04)); return { x: y, v: loud(y) / p, len: y.length }; }).filter(b => b.len > sec(0.25)).sort((a, b) => b.v - a.v).slice(0, n).map(b => trim(b.x, 0.12, -38, max)); });
const steel = blows(/(Sabre|Sword|Seax|Axe).*Blade on Blade\.wav$/, 2, 0.8), hafts = blows(/(Haft on Haft|Blade on Haft|Mace Spear Haft|Axe Norse Sword Haft).*\.wav$/i, 3, 0.45), knives = list('apparel/x/sfx', /knife-clash.*wav$/).map(f => trim(load(f), 0.15, -40, 0.6));
const soft = (x: Snd) => eq(eq(x, 'hp', 230), 'high', 5200, 0.7, -5);
sounds.clash = [...steel.slice(0, 15), ...hafts.filter((_, i) => i % 3 === 0).slice(0, 5)].map(x => level(air(soft(x), 0.16, 0.7, 3, 3200, 0), -17));
const wood = list('shield/x', /impact.*ogg$/).map(f => trim(load(f), 0.15, -38, 0.5));
sounds.shield = [...wood.slice(0, 6), ...hafts.filter((_, i) => i % 4 === 1).slice(0, 4)].map(x => level(air(eq(eq(x, 'lp', 3600), 'low', 180, 0.7, 4), 0.14, 0.6, 4, 2200, 0), -17));
const slap = list('body/x', /floor-\d+\.flac$/).map(f => trim(load(f), 0.15, -34, 0.5));
sounds.hit = slap.slice(0, 6).map((x, i) => { const n = 0.26, o = empty(n); add(o, eq(speed(x, 0.95), 'lp', 1900), 0, 1); add(o, tone(0.12, t => 150 - 500 * t, t => 0.5 * Math.exp(-t / 0.03)), 0.002, peak(x)); if (i % 2) add(o, eq(knives[i * 3], 'lp', 4000), 0, 0.12); return level(fade(o, 0.001, 0.1), -19); });
sounds.fall = slap.slice(6, 11).map((x, i) => { const o = empty(0.8); add(o, eq(speed(x, 0.62), 'lp', 850), 0, 1); add(o, eq(speed(x, 0.8), 'lp', 1500), 0.11 + R() * 0.07, 0.45); if (i > 1) for (let k = 0; k < 4; k++) add(o, eq(pick(knives), 'bp', 3200, 0.6), 0.02 + R() * 0.2, 0.12); return level(fade(o, 0.001, 0.2), -20); });
sounds.cry = list('screams/x', /slightscream-\d+\.flac$/).slice(0, 13).map((f, i) => level(air(eq(eq(speed(trim(load(f), 0.1, -34, 1.2), 0.84 + (i % 4) * 0.045), 'hp', 190), 'lp', 4600), 0.26, 1.1, 11, 2400, 3), -21));
sounds.crash = [0, 1, 2].map(i => { const o = empty(0.8); add(o, eq(speed(wood[i * 2], 0.55), 'lp', 1500), 0, 1.2); add(o, eq(speed(slap[i + 2], 0.5), 'lp', 600), 0.02, 1.4); for (let k = 0; k < 5; k++) add(o, soft(pick(steel)), 0.01 + R() * 0.16, 0.22); return level(fade(air(o, 0.18, 0.8, 5, 2000, 0), 0.001, 0.2), -15); });

// ---------- bows
const swish = list('swish/x', /swish-\d+\.wav$/).map(f => trim(load(f), 0.1, -34, 0.4));
const twang = (f = rnd(118, 165)) => { const o = empty(0.34); add(o, tone(0.3, t => f * (1 + 0.5 * Math.exp(-t / 0.012)), t => Math.exp(-t / 0.035) * (1 - Math.exp(-t / 0.0012))), 0, 0.8); add(o, tone(0.2, t => f * 2.6 * (1 + 0.3 * Math.exp(-t / 0.01)), t => Math.exp(-t / 0.02)), 0, 0.25); add(o, eq(env(noise(0.05, R), t => Math.exp(-t / 0.007)), 'bp', 1900, 0.8), 0, 1.3); add(o, eq(speed(pick(swish), rnd(1.2, 1.6)), 'bp', 1700, 0.6), 0.015, 0.7 / (peak(swish[0]) + 0.2)); return fade(o, 0.0005, 0.1); };
sounds.bow = [0, 1, 2, 3, 4].map(() => level(twang(), -21));
sounds.volley = [0, 1, 2].map(() => { const o = empty(1.35); for (let k = 0; k < 30; k++) add(o, twang(), 0.3 + gauss(R) * 0.085, rnd(0.3, 1)); add(o, env(eq(noise(1.2, R, 1), 'bp', 1500, 0.5), t => 0.9 * Math.exp(-(((t - 0.42) / 0.2) ** 2))), 0.1, 1.6); return level(fade(air(o, 0.2, 0.8, 9, 2600, 0), 0.01, 0.3), -19); });
sounds.whoosh = swish.slice(0, 5).map(x => level(eq(speed(x, 0.75), 'bp', 1300, 0.5), -24));
const knock = () => { const x = speed(pick(wood), rnd(1.5, 2)), o = fade(x.slice(0, sec(0.13)), 0.0005, 0.07); add(o, tone(0.05, () => rnd(260, 420), t => Math.exp(-t / 0.012)), 0, peak(o) * 0.5); return o; };
sounds.thunk = [0, 1, 2, 3, 4].map(() => level(eq(knock(), 'lp', 3800), -23));
sounds.thunks = [0, 1, 2].map(() => { const o = empty(1.1); for (let k = 0; k < 22; k++) { const at = 0.38 + gauss(R) * 0.13; add(o, eq(knock(), 'lp', 3400), at, rnd(0.2, 0.9)); add(o, eq(speed(pick(swish), 0.9), 'bp', 1600, 0.6), at - 0.17, 0.25); } return level(fade(o, 0.02, 0.25), -20); });

// ---------- horses and elephants
const step = load(join(RAW, 'trot/trot.ogg')), neigh = trim(load(join(RAW, 'neigh/a.ogg')), 0.08, -34, 2.2), roarE = trim(load(join(RAW, 'trumpeting/a.ogg')), 0.05, -34, 1.6);
sounds.neigh = [1, 0.9, 1.1].map((k, i) => level(air(eq(speed(neigh, k), 'hp', 260), 0.3, 1.2, 20 + i, 2600, 2), -21));
sounds.elephant = [1, 0.87].map((k, i) => level(air(eq(speed(roarE, k), 'hp', 120), 0.35, 1.6, 30 + i, 2400, 3), -17));

// ---------- voices of a crowd
const crowd = load(join(RAW, 'crowd/crowd.ogg')), cheer = trim(load(join(RAW, 'cheers/cheers.ogg')), 0.05, -34, 2.1), cries = sounds.cry;
sounds.shout = [0.93, 1.02].map((k, i) => { const o = empty(2.7); for (let j = 0; j < 4; j++) add(o, speed(cheer, k * (0.9 + j * 0.05)), 0.1 + j * 0.06, 0.4); add(o, env(cut(crowd, 3 + i * 6, 5.6 + i * 6), t => Math.min(1, t / 0.4) * Math.min(1, (2.6 - t) / 1.3)), 0, 0.7); return level(fade(air(eq(eq(o, 'hp', 150), 'lp', 4200), 0.3, 1.3, 40 + i, 2200, 3), 0.03, 0.6), -18); });
sounds.cheer = [(() => { const o = empty(5.4); for (let j = 0; j < 12; j++) add(o, speed(cheer, rnd(0.86, 1.08)), 0.05 + (j % 3) * 1.25 + R() * 0.25, rnd(0.22, 0.4)); add(o, env(cut(crowd, 8, 13.4), t => Math.min(1, t / 0.3) * Math.min(1, (5.4 - t) / 2)), 0, 0.8); return level(fade(air(eq(eq(o, 'hp', 150), 'lp', 5000), 0.28, 1.4, 44, 2400, 3), 0.02, 1.2), -17); })()];
sounds.rout = [0, 1].map(i => { const o = empty(2.4); for (let k = 0; k < 13; k++) add(o, speed(pick(cries), rnd(0.88, 1.1)), 0.05 + R() ** 1.4 * 1.5, rnd(0.25, 0.8)); add(o, env(cut(crowd, 14 + i * 4, 16.4 + i * 4), t => Math.min(1, t / 0.3) * Math.min(1, (2.4 - t) / 1.4)), 0, 0.35); return level(fade(eq(o, 'lp', 3800), 0.02, 0.6), -19); });

// ---------- powder
const shots = (f: string, n: number, at = 0.14) => { const x = load(f), p = hits(x, 0.3, 0.45); return p.slice(0, n).map((t, i) => trim(cut(x, t - 0.01, Math.min(t + 1.1, (p[i + 1] ?? 99) - 0.03)), at, -44, 1.1)); };
const powder = shots(join(RAW, 'powder/a.wav'), 6);
const flint = (x: Snd) => eq(eq(x, 'low', 130, 0.7, 5), 'high', 6000, 0.7, -4);
sounds.musket = powder.map((x, i) => level(fade(air(flint(speed(x, 0.9 + (i % 3) * 0.06)), 0.42, 1.7, 50 + i, 1900, 5), 0.0005, 0.5), -14));
sounds.salvo = [0, 1, 2].map(i => { const o = empty(1.5); for (let k = 0; k < 44; k++) { const x = flint(speed(pick(powder), rnd(0.82, 1.12))); add(o, eq(x, 'lp', rnd(2200, 7000)), 0.22 + gauss(R) * (0.06 + i * 0.03), rnd(0.15, 0.7)); } return level(fade(air(o, 0.5, 2, 60 + i, 1700, 6), 0.01, 0.8), -12); });
// firearms recorded outdoors, so they come with their own echo
const G = join(RAW, 'guns/x/Prepared SFX Library'), take = (f: string, from: number, len: number) => { const x = cut(load(join(G, f)), from - 0.02, from + len); return fade(x, 0.001, Math.min(0.5, len * 0.4)); };
const rifles = [take('Mosin Nagant/M_21P.wav', 1.03, 1.7), take('Mosin Nagant/M_21P.wav', 5.02, 1.7), take('1917/B_24P.wav', 1.31, 1.7), take('1917/B_24P.wav', 6.73, 1.7), take('Arisaka/E_25P.wav', 0.52, 1.7), take('Mosin Nagant/M_26P.wav', 6.1, 1.8), take('1917/B_16P.wav', 0.61, 1.8)];
sounds.rifle = rifles.map((x, i) => level(fade(air(eq(x, 'hp', 60), 0.18, 1.6, 70 + i, 2000, 4), 0.0005, 0.7), -15));
const mosin = rifles.slice(0, 2).map(x => cut(x, 0, 0.7)), sks = rifles.slice(2, 5).map(x => cut(x, 0, 0.6));
const burst = (n: number, gap: number, src: Snd[], k: number, seed: number) => { const o = empty(n * gap + 0.7); for (let i = 0; i < n; i++) add(o, fade(speed(pick(src), k * rnd(0.97, 1.03)).slice(0, sec(0.32)), 0.0005, 0.15), 0.004 + i * gap * rnd(0.985, 1.015), rnd(0.8, 1)); return level(fade(air(eq(o, 'hp', 80), 0.35, 1.4, seed, 2200, 5), 0.0005, 0.5), -15); };
const auto = (x: Snd, k: number, seed: number) => level(fade(air(eq(speed(x, k), 'hp', 60), 0.2, 1.6, seed, 2000, 4), 0.0005, 0.6), -15);
sounds.mg = [auto(take('AK-47/C_27P.wav', 0.27, 1.75), 0.86, 80), auto(take('AK-47/C_27P.wav', 5.74, 1.75), 0.84, 81), auto(take('AK-47/C_36P.wav', 0.63, 1.5), 0.88, 82)];
sounds.smg = [auto(take('PPSh/P_32P.wav', 4.44, 1.2), 1, 85), auto(take('PPSh/P_34P.wav', 0.72, 1.9), 1, 86), auto(take('Carl Gustav M45/G_33P.wav', 4.25, 1.2), 1.05, 87), auto(take('Carl Gustav M45/G_33P.wav', 0.29, 1.3), 1, 88)];
sounds.mg42 = [burst(14, 0.05, sks, 1.02, 83), burst(20, 0.05, sks, 1, 84)];

const bangs = Object.fromEntries(list('bang/x', /\.ogg$/).map(f => [f.replace(/.*\/|\.ogg/g, ''), load(f)])), big = load(join(RAW, 'cannon/cannon.ogg')), sea = load(list('naval/x', /[\\/]GunShot\.wav$/)[0]);
const thump = (f: number, t60: number) => tone(t60, t => f * (1 + 1.4 * Math.exp(-t / 0.03)), t => Math.exp(-t / (t60 / 4)) * (1 - Math.exp(-t / 0.002)));
const piece = (x: Snd, k: number, f: number, seed: number, wet = 0.55) => { const o = empty(2.4); add(o, speed(x, k), 0, 1 / (loud(x) * 5)); add(o, thump(f, 0.9), 0.004, 0.55); add(o, eq(speed(pick(powder), 0.7), 'lp', 5000), 0, 0.35); return level(fade(air(eq(o, 'high', 5000, 0.7, -4), wet, 2.6, seed, 1300, 7), 0.0005, 1.1), -11); };
sounds.cannon = [piece(trim(big, 0.2, -46, 2.4), 1, 52, 90), piece(trim(bangs.cannon_02, 0.2, -46, 2), 0.86, 48, 91), piece(trim(bangs.cannon_01, 0.2, -46, 2), 0.8, 56, 92), piece(trim(bangs.cannon_04, 0.2, -46, 2), 0.72, 60, 93)];
sounds.tankgun = [piece(trim(sea, 0.3, -30, 0.9), 1, 58, 94, 0.5), piece(trim(bangs.bang_07, 0.3, -40, 1), 0.85, 50, 95, 0.5)].map(x => { const o = x.slice(); add(o, eq(mosin[0], 'hp', 900), 0, 0.5); return level(o, -11); });
const chunky = load(join(RAW, 'chunky/a.mp3')), dull = load(join(RAW, 'muffled/a.wav'));
const dirt = (x: Snd, k: number, seed: number) => { const o = empty(3); add(o, speed(x, k), 0, 1 / (loud(x) * 5)); add(o, thump(44, 1.1), 0, 0.7); for (let i = 0; i < 60; i++) { const t = 0.25 + R() ** 0.7 * 1.6; add(o, eq(env(noise(0.03, R), q => Math.exp(-q / 0.008)), 'bp', rnd(500, 2600), 0.8), t, 0.12 * Math.exp(-t)); } return level(fade(air(eq(o, 'high', 5200, 0.7, -3), 0.5, 2.4, seed, 1200, 6), 0.0005, 1.2), -11); };
sounds.boom = [dirt(trim(chunky, 0.2, -40, 2.6), 1, 100), dirt(trim(bangs.bang_06, 0.2, -40, 1.3), 0.7, 101), dirt(trim(bangs.bang_09, 0.2, -40, 1.1), 0.62, 102), dirt(trim(dull, 0.2, -40, 2.4), 1.1, 103)];

// ---------- things that go on and on
const feet = [...list('steps/x', /flac.*Sand.*flac$/), ...list('steps/x', /flac.*Stone.*flac$/)].map(f => trim(load(f), 0.15, -36, 0.4)), boots = list('apparel/x/sfx', /boots-leather-step.*wav$/).map(f => trim(load(f), 0.15, -36, 0.4));
const foot = (lp: number) => eq(speed(R() < 0.75 ? pick(feet) : pick(boots), rnd(0.75, 1.1)), 'lp', lp), tread = (f: number) => tone(0.16, t => f * (1 + 0.8 * Math.exp(-t / 0.012)), t => Math.exp(-t / 0.03));
{ const n = 8, gap = 0.54, o = empty(n * gap); for (let s = 0; s < n; s++) for (let k = 0; k < 34; k++) { const at = s * gap + gauss(R) * 0.026, x = foot(rnd(1100, 4200)); wrap(o, x, at, (rnd(0.2, 0.8) * 0.25) / (peak(x) + 0.02)); if (k % 3 === 0) wrap(o, tread(rnd(58, 84)), at, 0.09); } loops.march = level(airRound(o, 0.12, 0.6, 120, 1500), -20); }
{ const o = empty(5.2); for (let k = 0; k < 330; k++) { const x = foot(rnd(900, 3600)), at = R() * 5.2; wrap(o, x, at, (rnd(0.12, 0.8) * 0.25) / (peak(x) + 0.02)); if (k % 3 === 0) wrap(o, tread(rnd(55, 80)), at, 0.08); } for (let k = 0; k < 14; k++) wrap(o, eq(pick(knives), 'bp', 3400, 0.6), R() * 5.2, 0.03); loops.tramp = level(airRound(o, 0.1, 0.5, 121, 1500), -21); }
const ride = (n: number, a: number, b: number, len: number, lp: number, low: number) => { const o = empty(len); for (let k = 0; k < n; k++) { const s = rnd(0.2, 5.2), r = rnd(a, b), x = eq(speed(cut(step, s, s + len * r + 0.1), r), 'lp', rnd(lp * 0.5, lp)); wrap(o, fade(x, 0.12, 0.12), R() * len, rnd(0.25, 0.9)); } for (let k = 0; k < n * 9; k++) wrap(o, tread(rnd(46, 74)), R() * len, low * rnd(0.3, 1)); return o; };
loops.trot = level(airRound(ride(9, 0.92, 1.1, 5.6, 3200, 0.05), 0.1, 0.6, 122, 1600), -20);
loops.gallop = level(airRound(ride(26, 1.25, 1.7, 5.6, 2600, 0.14), 0.14, 0.7, 123, 1300), -18);
{ const L = 7.5, o = empty(L); for (let k = 0; k < 64; k++) wrap(o, eq(speed(pick(steel), rnd(0.85, 1.2)), 'lp', rnd(2500, 8000)), R() * L, 0.32 * rnd(0.15, 1) ** 1.6); for (let k = 0; k < 34; k++) wrap(o, eq(speed(pick(knives), rnd(0.8, 1.1)), 'lp', rnd(3000, 7000)), R() * L, 0.3 * rnd(0.15, 1) ** 1.6); for (let k = 0; k < 60; k++) wrap(o, eq(speed(pick(wood), rnd(0.7, 1.15)), 'lp', rnd(900, 2600)), R() * L, 0.6 * rnd(0.2, 1)); for (let k = 0; k < 16; k++) wrap(o, eq(speed(pick(cries), rnd(0.8, 1.05)), 'lp', 2600), R() * L, rnd(0.15, 0.5)); for (let k = 0; k < 90; k++) { const x = foot(1500); wrap(o, x, R() * L, 0.03 / (peak(x) + 0.02)); } loops.melee = level(airRound(eq(o, 'hp', 110), 0.3, 1, 124, 2200), -19); }
// an army standing about: low talk, feet shifting, buckles
{ const L = 11, o = airRound(eq(eq(round(speed(cut(crowd, 2, 14), 0.82), L, 1.6), 'lp', 720), 'hp', 120), 0.3, 1.2, 129, 900); const p = peak(o); for (let k = 0; k < 40; k++) { const x = foot(1800); wrap(o, x, R() * L, (p * rnd(0.1, 0.4)) / (peak(x) + 0.02)); } for (let k = 0; k < 22; k++) { const x = eq(eq(speed(pick(knives), rnd(0.9, 1.3)), 'bp', 3600, 0.7), 'lp', 5200); wrap(o, x, R() * L, (p * rnd(0.05, 0.26)) / (peak(x) + 0.02)); } loops.host = level(o, -24); }
loops.roar = level(airRound(eq(eq(round(cut(crowd, 1, 14), 11, 1.4), 'hp', 130), 'lp', 3800), 0.25, 1.4, 125, 2000), -19);
{ const L = 8.5, o = empty(L); for (let k = 0; k < 120; k++) wrap(o, eq(flint(speed(pick(powder), rnd(0.7, 1.05))), 'lp', rnd(700, 2600)), R() * L, 0.5 * rnd(0.15, 1) ** 1.5); loops.fusillade = level(airRound(o, 0.7, 2.2, 126, 1100), -18); }
{ const L = 8.5, o = empty(L); for (let k = 0; k < 46; k++) wrap(o, eq(speed(pick([...mosin, ...sks]).slice(0, sec(0.5)), rnd(0.8, 1.05)), 'lp', rnd(900, 3000)), R() * L, 0.5 * rnd(0.15, 1) ** 1.5); for (let k = 0; k < 4; k++) for (let i = 0, at = R() * L, n = 4 + Math.floor(R() * 7), g = 0.11; i < n; i++) wrap(o, eq(pick(sks).slice(0, sec(0.3)), 'lp', 1600), at + i * g, 0.18); loops.rifles = level(airRound(o, 0.6, 2.2, 127, 1300), -19); }
{ const L = 15, x = empty(L + 3), a = noise(L + 3, R, 1), slow = (p: number, q: number) => (t: number) => 0.5 + 0.5 * Math.sin((TAU2 * t) / p + q); const TAU2 = Math.PI * 2; add(x, env(eq(a, 'bp', 240, 0.6), t => 0.6 + 0.4 * slow(7.5, 1)(t)), 0, 1); add(x, env(eq(a, 'bp', 620, 1.1), t => slow(5, 0.4)(t) * slow(15, 2)(t)), 0, 0.8); add(x, env(eq(a, 'bp', 1500, 1), t => (slow(3.75, 2)(t) * slow(7.5, 0)(t)) ** 1.5), 0, 0.35); loops.wind = level(round(x, L, 2.4), -22); }
{ const x = load(join(RAW, 'birds/a.wav'), 20, 62), n = sec(18); let best = 0, bv = 1e9; const h = eq(eq(x, 'hp', 1300), 'hp', 1300); for (let s = 0; s + n + sec(1.5) < h.length; s += sec(1)) { const q = h.subarray(s, s + n), v = Math.abs(Math.log(loud(q) / (rms2(q) * 4))); if (v < bv) { bv = v; best = s; } } loops.birds = level(round(h.slice(best, best + n + sec(1.5)), 18, 1.3), -26); }
function rms2(x: Snd) { let s = 0; for (const v of x) s += v * v; return Math.sqrt(s / x.length); }
loops.rain = level(round(eq(load(join(RAW, 'rain/a.ogg'), 30, 41), 'hp', 180), 9, 1.4), -22);
{ const f = load(join(RAW, 'fire/a.wav')), o = empty(6); for (let k = 0; k < 5; k++) wrap(o, eq(speed(f, rnd(0.85, 1.1)), 'hp', 220), k * 1.2, rnd(0.6, 1)); const crackle = eq(noise(6, R, 1), 'bp', 420, 0.5); for (let i = 0; i < o.length; i++) o[i] += crackle[i] * 0.02 * (1 + 0.5 * Math.sin((i / SR / 6) * Math.PI * 2 * 9)); loops.fire = level(o, -22); }
{ const L = 4, o = empty(L); const n = 96; for (let k = 0; k < n; k++) { const at = (k / n) * L, g = 0.7 + 0.3 * Math.sin(k * 2.399); wrap(o, tone(0.09, t => 62 + 26 * Math.exp(-t / 0.01), t => Math.exp(-t / 0.022)), at + gauss(R) * 0.0012, 0.5 * g); wrap(o, eq(env(noise(0.05, R), t => Math.exp(-t / 0.012)), 'bp', 420, 0.7), at, 0.5 * g); } for (let k = 0; k < 28; k++) wrap(o, eq(pick(knives), 'bp', rnd(900, 2400), 1.2), (k / 28) * L + gauss(R) * 0.01, 0.1); const hum = eq(noise(L, R, 1), 'lp', 260); for (let i = 0; i < o.length; i++) o[i] += hum[i] * 0.3; loops.engine = level(airRound(eq(o, 'lp', 2600), 0.15, 0.6, 128, 1400), -18); }
// a warm night. every cricket has its own note and beat, with a steady trill further off
{ const L = 12, o = empty(L), T = Math.PI * 2; for (let k = 0; k < 12; k++) { const f = rnd(3900, 5100), beats = Math.round(L / rnd(0.36, 0.78)), amp = rnd(0.2, 1) ** 2, n = R() < 0.6 ? 3 : 4, at = R(); for (let i = 0; i < beats; i++) if (R() > 0.07) for (let p = 0; p < n; p++) wrap(o, tone(0.019, t => f * (1 - t * 1.4), t => Math.sin((Math.PI * t) / 0.019) ** 2), ((i + at) / beats) * L + p * 0.03 + gauss(R) * 0.0012, 0.3 * amp * (0.65 + (0.35 * p) / n)); } for (let i = 0; i < o.length; i++) { const t = i / SR; o[i] += (0.03 * Math.sin(T * 3050 * t) * (0.55 + 0.45 * Math.sin(T * 47 * t)) + 0.016 * Math.sin(T * 5420 * t) * (0.5 + 0.5 * Math.sin(T * 61 * t))) * (0.7 + 0.3 * Math.sin((T * t) / 6)); } loops.crickets = level(airRound(o, 0.05, 0.5, 130, 6000), -30); }

// ---------- pack
// drop the part of a tail nobody can hear
const short = (x: Snd) => { const lim = db(-44) * peak(x), w = sec(0.02); let e = x.length; for (; e > 2 * w; e -= w) { let q = 0; for (let k = e - w; k < e; k++) q = Math.max(q, Math.abs(x[k])); if (q > lim) break; } return fade(x.slice(0, e), 0, Math.min(0.25, (e / SR) * 0.3)); };
const groups = { field: ['clash', 'shield', 'hit', 'fall', 'cry', 'crash', 'bow', 'volley', 'whoosh', 'thunk', 'thunks', 'neigh', 'elephant', 'shout', 'cheer', 'rout', 'march', 'tramp', 'trot', 'gallop', 'melee', 'roar', 'host', 'wind', 'birds', 'crickets', 'rain', 'fire'], powder: ['musket', 'salvo', 'rifle', 'smg', 'mg', 'mg42', 'cannon', 'tankgun', 'boom', 'fusillade', 'rifles', 'engine'] } as const;
const GAP = 0.12, LAP = 0.25, index: Record<string, { hits?: Record<string, [number, number][]>; loops?: Record<string, [number, number]> }> = {};
mkdirSync(OUT, { recursive: true }); if (keepWav) mkdirSync('tmp/snd', { recursive: true });
for (const [g, names] of Object.entries(groups)) {
  const parts: Snd[] = []; let at = 0; const put = (x: Snd) => { const t = at; parts.push(x, empty(GAP)); at += x.length / SR + GAP; return t; }, r3 = (v: number) => Math.round(v * 1000) / 1000, o = (index[g] = { hits: {} as Record<string, [number, number][]>, loops: {} as Record<string, [number, number]> }); put(empty(0.05));
  for (const n of names) { const s = sounds[n], l = loops[n]; if (keepWav) { s?.forEach((x, i) => writeFileSync(`tmp/snd/${n}${i}.wav`, wav([x]))); if (l) writeFileSync(`tmp/snd/${n}.wav`, wav([l])); } if (s) o.hits[n] = s.map(short).map(x => [r3(put(x)), r3(x.length / SR)]); else if (l) { const p = sec(LAP), x = new Float32Array(l.length + 2 * p); for (let i = 0; i < x.length; i++) x[i] = l[(((i - p) % l.length) + l.length) % l.length]; o.loops[n] = [r3(put(x) + LAP), l.length / SR]; } else throw new Error('no sound called ' + n); }
  const all = new Float32Array(parts.reduce((a, p) => a + p.length, 0)); let k = 0; for (const p of parts) { all.set(p, k); k += p.length; } encode([all], `${OUT}/${g}.m4a`, 80); for (const n of names) if (sounds[n]) console.log('  ' + n, o.hits[n].map(h => h[1].toFixed(2)).join(' '));
  console.log(g, (all.length / SR).toFixed(1) + ' s', names.map(n => `${n} ${sounds[n]?.length ?? 'loop'}`).join(', '));
}
writeFileSync('src/audio/index.json', JSON.stringify(index));
