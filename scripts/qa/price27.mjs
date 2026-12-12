// Price switch QA ($27 now, $50 from Dec 31, 2026 11:59:59 PM ET) for the kit funnel. Based on round3.mjs, plus
// horizontal overflow, H1, CTA labels, countdown text and the full page price list.
// Round 3 QA for the kit funnel preview: hydration errors (#418), shown prices, Meta Pixel traffic,
// and where the checkout payment card starts. Loads each page normally and with a fake clock after the
// $97 switch, at 1440 and 390. Never types card data.
// Usage: node scripts/qa/round3.mjs <baseUrl> <outDir>
import fs from 'node:fs';
import path from 'node:path';
import { launch, sleep } from './cdp.mjs';

const [base, outDir] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const LATE = '2027-01-01T12:00:00-05:00';
const runs = [];
for (const route of ['/', '/website-funnel-kit/checkout'])
  for (const W of [1440, 390])
    for (const fakeNow of ['', LATE]) runs.push({ route, W, fakeNow });

const results = [];
let port = 9530;
for (const r of runs) {
  const b = await launch({ port: port++, outDir: path.join(process.env.TMPDIR || outDir, 'cdp-r3') });
  const { send, evalJS, on, close } = b;
  const errs = []; const pixelNet = [];
  on((m) => {
    if (m.method === 'Network.requestWillBeSent') {
      const u = m.params.request.url;
      if (/facebook\.(com|net)|fbevents/.test(u)) pixelNet.push(u.slice(0, 160));
    }
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errs.push('console.error: ' + m.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 300));
    if (m.method === 'Runtime.exceptionThrown') errs.push('exception: ' + String(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 300));
  });
  await send('Network.enable'); await send('Runtime.enable'); await send('Page.enable');
  // BLOCK_FB=1: local production builds load the real pixel; block Meta so QA sends no events.
  if (process.env.BLOCK_FB) await send('Network.setBlockedURLs', { urls: ['*facebook.net*', '*facebook.com*'] });
  if (r.fakeNow) {
    const t = Date.parse(r.fakeNow);
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `(() => { const off = ${t} - Date.now(); const RD = Date; class D extends RD { constructor(...a) { if (a.length) super(...a); else super(RD.now() + off); } static now() { return RD.now() + off; } } window.Date = D; })();` });
  }
  const mobile = r.W < 600;
  await send('Emulation.setDeviceMetricsOverride', { width: r.W, height: mobile ? 844 : 900, deviceScaleFactor: 1, mobile });
  await send('Page.navigate', { url: base + r.route });
  await sleep(6000);
  const info = await evalJS(`(() => {
    const pay = document.querySelector('.v2co-pay');
    const pack = document.querySelector('.v2co-pack');
    const text = document.body.innerText;
    return {
      prices: [...new Set(text.match(/\\$\\d+/g) || [])],
      chip: document.querySelector('.v2co-chip')?.textContent || null,
      total: document.querySelector('.v2co-total b')?.textContent || null,
      payTop: pay ? Math.round(pay.getBoundingClientRect().top + scrollY) : null,
      packShown: pack ? getComputedStyle(pack).display !== 'none' : null,
      fbq: typeof window.fbq,
      overflow: document.documentElement.scrollWidth - innerWidth,
      h1: document.querySelector('h1')?.innerText.replace(/\\s+/g, ' ') || null,
      ctas: [...new Set([...document.querySelectorAll('a[data-v2-cta] .v2-btn__long, a[data-v2-cta]:not(:has(.v2-btn__long))')].map((a) => a.textContent.trim()))],
      deadline: [...new Set([...document.querySelectorAll('.v2-strip__msg, .v2-offer__after, .v2co-deadline p')].map((e) => e.textContent.trim()))],
      timer: !!document.querySelector('[role=timer]'),
      title: document.title,
      ogDesc: document.querySelector('meta[property="og:description"]')?.content || null,
      clock: new Date().toISOString(),
    };
  })()`);
  const tag = `${process.env.TAG_PREFIX || ''}${r.route === '/' ? 'sales' : 'checkout'}-${r.W}-${r.fakeNow ? 'late' : 'now'}`;
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(outDir, `${tag}.png`), Buffer.from(shot.result.data, 'base64'));
  const res = { tag, url: base + r.route, ...r, ...info, has418: errs.some((e) => /418|hydrat/i.test(e)), errors: errs, pixelNet };
  results.push(res);
  console.log(JSON.stringify(res));
  await close();
}
fs.writeFileSync(path.join(outDir, 'price27-qa.json'), JSON.stringify(results, null, 1));
