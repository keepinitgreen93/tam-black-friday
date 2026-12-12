// Load a checkout page in headless Chrome, wait for the hosted payment block, and report what rendered:
// visible text, form fields, buttons, network hosts, console errors, Meta Pixel calls. Never types card data.
// Usage: node scripts/qa/probe-checkout.mjs <url> <outDir> [fakeNowISO]
import fs from 'node:fs';
import path from 'node:path';
import { launch, sleep } from './cdp.mjs';

const [url, outDir, fakeNow] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const b = await launch({ port: 9466, outDir: path.join(outDir, 'tmp') });
const { send, evalJS, on, close } = b;
const net = []; const cons = []; const fb = [];
on((m) => {
  if (m.method === 'Network.requestWillBeSent') {
    const u = m.params.request.url;
    net.push(m.params.request.method + ' ' + u.slice(0, 160));
    if (u.includes('facebook.com/tr')) fb.push(u);
  }
  if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) cons.push(m.params.type + ': ' + m.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 300));
  if (m.method === 'Runtime.exceptionThrown') cons.push('exception: ' + JSON.stringify(m.params.exceptionDetails).slice(0, 300));
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') cons.push('log: ' + m.params.entry.text.slice(0, 200) + ' ' + (m.params.entry.url || ''));
});
await send('Network.enable'); await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
// Record every fbq() call (Meta's script sends nothing from an automated browser, so check the calls instead).
await send('Page.addScriptToEvaluateOnNewDocument', { source: `(() => { window.__fbq = []; let real; Object.defineProperty(window, 'fbq', { configurable: true, get() { return real; }, set(v) { real = typeof v === 'function' ? new Proxy(v, { apply(t, th, a) { try { window.__fbq.push(JSON.parse(JSON.stringify(a))); } catch {} return Reflect.apply(t, th, a); } }) : v; } }); })();` });
if (fakeNow) {
  const t = Date.parse(fakeNow);
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `(() => { const off = ${t} - Date.now(); const RD = Date; class D extends RD { constructor(...a) { if (a.length) super(...a); else super(RD.now() + off); } static now() { return RD.now() + off; } } window.Date = D; })();` });
}
const W = Number(process.env.W || 1440), H = Number(process.env.H || 900);
await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: W < 600 });
await send('Page.navigate', { url });
await sleep(Number(process.env.WAIT || 12000));
const info = await evalJS(`(() => {
  const host = document.querySelector('.tam-checkout');
  const txt = (el) => (el ? el.innerText : '').replace(/\\s+/g, ' ').trim();
  return {
    title: document.title,
    scrollW: document.documentElement.scrollWidth, innerW: innerWidth,
    hostText: txt(host).slice(0, 1500),
    inputs: host ? [...host.querySelectorAll('input,select,iframe')].map((e) => e.tagName + ':' + (e.name || e.type || e.title || e.src || '').slice(0, 80)) : [],
    buttons: host ? [...host.querySelectorAll('button')].map((e) => txt(e)) : [],
    classes: host ? [...new Set([...host.querySelectorAll('[class]')].flatMap((e) => [...e.classList]).filter((c) => c.startsWith('ghl')))].slice(0, 120) : [],
    pageText: txt(document.querySelector('main') || document.body).slice(0, 2500),
    selection: localStorage.getItem('vibe.checkout.selection.v1'),
    now: new Date().toString(),
    fbq: window.__fbq,
  };
})()`);
const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: undefined });
fs.writeFileSync(path.join(outDir, `probe-${W}.png`), Buffer.from(shot.result.data, 'base64'));
const report = { url, fakeNow, info, console: cons, fbPixel: fb, hosts: [...new Set(net.map((n) => n.split(' ')[1].split('/').slice(0, 3).join('/')))], net: net.filter((n) => !/\.(woff2|webp|png|css)/.test(n)).slice(0, 80) };
fs.writeFileSync(path.join(outDir, `probe-${W}.json`), JSON.stringify(report, null, 1));
console.log(JSON.stringify(report, null, 1).slice(0, 6000));
await close();
