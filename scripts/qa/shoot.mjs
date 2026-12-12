// QA capture for the kit funnel: viewport + full-page screenshots, overflow, console errors, CTA hrefs,
// visible dash characters, and the [data-v2-fx] animation state.
// Usage: node scripts/qa/shoot.mjs <url> <outDir> <name> [width] [fakeNowISO] [reduce]
import fs from 'node:fs';
import path from 'node:path';
import { launch, sleep } from './cdp.mjs';

const [url, outDir, name, w = '1440', fakeNow = '', reduce = ''] = process.argv.slice(2);
const W = Number(w); const H = W < 600 ? 844 : 900; const mobile = W < 600;
fs.mkdirSync(outDir, { recursive: true });
const b = await launch({ port: 9477 + (W % 7), outDir: path.join(process.env.TMPDIR || outDir, 'cdp-tmp') });
const { send, evalJS, on, close } = b;
const errs = [];
on((m) => {
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errs.push('console.error: ' + m.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 300));
  if (m.method === 'Runtime.exceptionThrown') errs.push('exception: ' + JSON.stringify(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 300));
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errs.push('log: ' + m.params.entry.text.slice(0, 200) + ' ' + (m.params.entry.url || ''));
});
await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
if (fakeNow) {
  const t = Date.parse(fakeNow);
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `(() => { const off = ${t} - Date.now(); const RD = Date; class D extends RD { constructor(...a) { if (a.length) super(...a); else super(RD.now() + off); } static now() { return RD.now() + off; } } window.Date = D; })();` });
}
if (reduce) await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile });
if (mobile) await send('Emulation.setTouchEmulationEnabled', { enabled: true });
await send('Page.navigate', { url });
await sleep(4000);
const top = await send('Page.captureScreenshot', { format: 'png' });
fs.writeFileSync(path.join(outDir, `${name}-${W}-top.png`), Buffer.from(top.result.data, 'base64'));
// Scroll through so reveals and animations trigger, then wait for them to finish.
const total = await evalJS('document.documentElement.scrollHeight');
for (let y = 0; y < total; y += Math.round(H * 0.6)) { await evalJS(`window.scrollTo(0, ${y})`); await sleep(700); }
await sleep(5500);
const fx = await evalJS(`[...document.querySelectorAll('[data-v2-fx]')].map((e) => e.className)`);
await evalJS('window.scrollTo(0, 0)');
await sleep(600);
const report = await evalJS(`(() => {
  const vis = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
  const text = document.body.innerText;
  const dashes = [...text.matchAll(/.{0,30}[\\u002D\\u2010-\\u2015\\u2212].{0,30}/g)].map((m) => m[0]);
  const wide = [...document.querySelectorAll('body *')].filter((e) => { const r = e.getBoundingClientRect(); return vis(e) && (r.right > innerWidth + 1 || r.left < -1) && getComputedStyle(e).position !== 'fixed'; }).slice(0, 8).map((e) => e.tagName + '.' + String(e.className).slice(0, 40) + ' ' + Math.round(e.getBoundingClientRect().left) + '..' + Math.round(e.getBoundingClientRect().right));
  return {
    scrollW: document.documentElement.scrollWidth, innerW: innerWidth, height: document.documentElement.scrollHeight,
    ctas: [...document.querySelectorAll('a[data-v2-cta]')].map((a) => a.getAttribute('href')),
    prices: [...new Set((text.match(/\\$\\d+/g) || []))],
    dashes, wide,
    imgsBroken: [...document.images].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.src),
    selection: localStorage.getItem('vibe.checkout.selection.v1'),
    now: new Date().toString(),
  };
})()`);
const metrics = await send('Page.getLayoutMetrics');
const fullH = Math.ceil(metrics.result.cssContentSize.height);
await send('Emulation.setDeviceMetricsOverride', { width: W, height: Math.min(fullH, 16000), deviceScaleFactor: 1, mobile });
await sleep(1200);
const full = await send('Page.captureScreenshot', { format: 'png' });
fs.writeFileSync(path.join(outDir, `${name}-${W}-full.png`), Buffer.from(full.result.data, 'base64'));
const out = { url, W, fakeNow, reduce: !!reduce, fx, errors: errs, ...report };
fs.writeFileSync(path.join(outDir, `${name}-${W}.json`), JSON.stringify(out, null, 1));
console.log(JSON.stringify(out, null, 1).slice(0, 4000));
await close();
