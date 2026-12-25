// builds soldier models. usage: tsx bake-looks.ts [-q] [-j jobs] [name|group ...]   groups: horses elephants ancient medieval early modern
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import { build, toPack } from './build.ts';
import { LODS, soldier, type Look } from './outfit.ts';
import { save, saveLook } from '../squeeze.ts';
import { HLODS, horse, TACK, type Tack } from './horse.ts';
import { BEASTS, elephant, ELODS, type Rig2 } from './elephant.ts';

const GROUPS: Record<string, () => Promise<Record<string, Look | Tack>>> = {
  horses: async () => TACK,
  elephants: async () => BEASTS as any,
  ancient: async () => (await import('./looks-ancient.ts')).ancient(),
  medieval: async () => (await import('./looks-medieval.ts')).medieval(),
  early: async () => (await import('./looks-early.ts')).early(),
  modern: async () => (await import('./looks-modern.ts')).modern(),
};
const args = process.argv.slice(2), quick = args.includes('-q'), ji = args.indexOf('-j'), jobs = ji >= 0 ? +args[ji + 1] : 9, names = args.filter((a, i) => !a.startsWith('-') && i !== ji + 1 || (ji < 0 && !a.startsWith('-')));
const out = quick ? 'tmp/q' : 'public/assets/u'; fs.mkdirSync(out, { recursive: true });
const all: Record<string, string> = {}; const sets: Record<string, Record<string, Look | Tack>> = {};
for (const g in GROUPS) { try { sets[g] = await GROUPS[g](); } catch (e: any) { if (e.code === 'ERR_MODULE_NOT_FOUND') continue; throw e; } for (const n in sets[g]) all[n] = g; }
if (names[0] === '-one' || process.env.ONE) {
  const n = process.env.ONE!; const t = Date.now(), hs = all[n] === 'horses', el = all[n] === 'elephants', L = hs ? HLODS : el ? ELODS : LODS, l = await build(el ? elephant(sets.elephants[n] as Rig2) : hs ? await horse(sets.horses[n] as Tack) : await soldier(sets[all[n]][n] as Look), quick ? [{ ...L[0], tex: 512 }] : L); const { meta, a } = toPack(l, { name: n }); if (quick) save(`${out}/${n}.bin`, meta, a); else saveLook(`${out}/${n}`, meta, a); console.log(n.padEnd(14), l.map(x => x.idx.length / 3).join('/'), (l.reduce((s, x) => s + x.img.length, 0) / 1024) | 0, 'KB img', ((Date.now() - t) / 1000).toFixed(1) + 's');
} else {
  const todo = names.length ? names.flatMap(n => (sets[n] ? Object.keys(sets[n]) : [n])) : Object.keys(all); const bad = todo.filter(n => !all[n]); if (bad.length) throw new Error('unknown ' + bad); let fail = 0;
  const run = async () => { for (let n; (n = todo.shift()); ) await new Promise<void>(res => { const p = spawn(process.execPath, [...process.execArgv, process.argv[1], ...(quick ? ['-q'] : [])], { env: { ...process.env, ONE: n }, stdio: ['ignore', 'pipe', 'pipe'] }); let o = ''; p.stdout.on('data', d => (o += d)); p.stderr.on('data', d => (o += d)); p.on('close', c => { if (c) { fail++; console.log('FAILED', n, o.slice(-1500)); } else process.stdout.write(o); res(); }); }); };
  const t = Date.now(); await Promise.all(Array.from({ length: jobs }, run)); console.log('done in', ((Date.now() - t) / 1000) | 0, 's', fail ? fail + ' failed' : '');
}
