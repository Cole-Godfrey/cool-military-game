import type { ComponentChildren } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { keep, save } from '../game/daily.ts';
import { sheet } from './app.tsx';
import { Btn, Pick } from './bits.tsx';

export function Dialog({ title, children }: { title: string; children: ComponentChildren }) {
  const el = useRef<HTMLDialogElement>(null), shut = () => (sheet.value = ''); useEffect(() => { el.current?.showModal(); return () => el.current?.close(); }, []);
  return <dialog class="sheet" autofocus ref={el} aria-label={title} onClose={shut} onCancel={shut} onClick={e => { if (e.target === el.current) shut(); }}><div><header><h2>{title}</h2><Btn onClick={shut}>Close</Btn></header>{children}</div></dialog>;
}
export function Help() {
  return (
    <Dialog title="How to play">
      <ul class="help">
        <li><h3>One battle a day</h3><p>Everyone gets the same field, the same armies and the same task. The same line always fights the same way, so if you lose, change something.</p></li>
        <li><h3>Draw up your line</h3><p>Drag a unit to move it. The handle in front turns it, the ones on its flanks make it wider or narrower. It has to stay inside the dashed ground.</p></li>
        <li><h3>Give orders</h3><p>Tell each unit what to do, when to move off, and which way to go. Nobody shoots through their own men, so keep the ground in front of your guns clear. Once the battle starts you can only watch. While nobody moves or shoots, the clock runs faster.</p></li>
        <li><h3>Think about nerve</h3><p>Armies break long before they are wiped out. Being hit from the side or behind, seeing friends run, or losing a commander will all do it.</p></li>
      </ul>
      <table class="keys touch"><tbody><tr><th scope="row">Look around</th><td>Drag the ground</td></tr><tr><th scope="row">Turn the camera</th><td>Twist two fingers</td></tr><tr><th scope="row">Zoom</th><td>Pinch</td></tr><tr><th scope="row">Move a unit</th><td>Tap it, then drag it</td></tr></tbody></table>
      <table class="keys mouse"><tbody><tr><th scope="row">Look around</th><td>Drag the ground, or W A S D</td></tr><tr><th scope="row">Turn the camera</th><td>Drag with the right button, or Q and E</td></tr><tr><th scope="row">Zoom</th><td>Scroll or pinch</td></tr><tr><th scope="row">Add a route point</th><td>Right-click with a unit chosen</td></tr><tr><th scope="row">Undo</th><td>Ctrl or Cmd and Z</td></tr><tr><th scope="row">Next unit</th><td>N</td></tr><tr><th scope="row">Pause</th><td>Space</td></tr><tr><th scope="row">Speed</th><td>1, 2 and 3</td></tr><tr><th scope="row">Sound on or off</th><td>M</td></tr></tbody></table>
      <p class="note">Made with free work by many other people. <a href="credits.txt" target="_blank" rel="noreferrer">Credits</a></p>
    </Dialog>);
}
export function Settings() {
  const s = save.value; return (
    <Dialog title="Settings">
      <div class="opts">
        <label>Sound<input type="range" min={0} max={1} step={0.05} value={s.sound} onInput={e => keep({ sound: +e.currentTarget.value })} /></label>
        <label>Music<input type="range" min={0} max={1} step={0.05} value={s.music} onInput={e => keep({ music: +e.currentTarget.value })} /></label>
        <div><span>Picture</span><Pick label="Picture" value={s.quality} set={v => keep({ quality: v })} items={[[0, 'Automatic'], [0.4, 'Fast'], [0.7, 'Good'], [1, 'Best']]} /></div>
        <div><span>Blood</span><Pick label="Blood" value={s.gore ? 1 : 0} set={v => keep({ gore: !!v })} items={[[1, 'On'], [0, 'Off']]} /></div>
        <p class="note">Picture changes take effect when the next battle loads.</p>
      </div>
    </Dialog>);
}
