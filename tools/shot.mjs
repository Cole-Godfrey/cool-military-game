// usage: node tools/shot.mjs <url> <out.png> [--w 1280] [--h 720] [--wait 500] [--eval "js"] [--dpr 1] [--steps file.json]
import puppeteer from 'puppeteer-core';
const [url, out, ...rest] = process.argv.slice(2);
const opt = { w: 1280, h: 720, wait: 300, dpr: 1, timeout: 60000 };
for (let i = 0; i < rest.length; i += 2) opt[rest[i].slice(2)] = isNaN(+rest[i + 1]) ? rest[i + 1] : +rest[i + 1];
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
  args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--no-first-run', '--mute-audio', '--disable-background-timer-throttling'],
  defaultViewport: { width: opt.w, height: opt.h, deviceScaleFactor: opt.dpr },
});
try {
  const page = await browser.newPage();
  const logs = [];
  page.on('console', m => { const t = m.text(); if (m.type() === 'error' || m.type() === 'warn' || t.startsWith('#')) logs.push(`[${m.type()}] ${t}`); });
  page.on('pageerror', e => logs.push('[pageerror] ' + (e.stack || e.message)));
  page.on('requestfailed', r => logs.push('[failed] ' + r.url()));
  await page.goto(url.startsWith('http') ? url : 'http://localhost:5173' + url, { waitUntil: 'load', timeout: opt.timeout });
  await Promise.race([page.waitForFunction('window.__ready === true', { timeout: opt.timeout }), new Promise((_, no) => page.on('pageerror', no))]).catch(() => logs.push('[shot] __ready never became true'));
  if (opt.eval) { const r = await page.evaluate(opt.eval); if (r !== undefined) console.log(typeof r === 'string' ? r : JSON.stringify(r)); }
  await new Promise(r => setTimeout(r, opt.wait));
  if (out && out !== '-') await page.screenshot({ path: out });
  for (const l of logs.slice(0, 25)) console.log(l.slice(0, 600));
} finally { await browser.close(); }
