// Capture clean desktop (1440x900) and mobile (390x844 @1.5x) viewport shots of a client site for the
// kit sales page showcase. No browser chrome, scrollbars hidden, popups and chat widgets removed.
// Usage: node scripts/qa/capture-showcase.mjs <url> <outPrefix> [extraHideCss]
import fs from 'node:fs';
import { launch, sleep } from './cdp.mjs';

const [url, outPrefix, extraCss = ''] = process.argv.slice(2);
const HIDE = `
html,body{scrollbar-width:none!important}
::-webkit-scrollbar{display:none!important;width:0!important;height:0!important}
[id*="cookie" i],[class*="cookie" i],[id*="consent" i],[class*="consent" i],[class*="popup" i],[class*="modal" i],
[id*="chat-widget" i],[class*="chat-widget" i],iframe[src*="chat" i],iframe[title*="chat" i],[id*="lc_text-widget"],
[class*="lc_text-widget"],#hl_chat_widget,.hl-chat-widget,chat-widget,[data-chat-widget]{display:none!important}
${extraCss}`;

const b = await launch({ port: 9455, outDir: process.env.TMP_CAP || 'C:/Users/Gem en Eye/AppData/Local/hermes/profiles/horus/cache/scratch/cap' });
const { send, evalJS, close } = b;
await send('Page.enable');
await send('Runtime.enable');
async function shot(w, h, dpr, mobile, file) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile });
  if (mobile) await send('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' });
  else await send('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36' });
  await send('Page.navigate', { url });
  await sleep(6000);
  await evalJS(`(() => { const s = document.createElement('style'); s.textContent = ${JSON.stringify(HIDE)}; document.head.appendChild(s);
    // Remove any fixed full-screen overlays (popups) that cover most of the viewport.
    for (const el of document.querySelectorAll('body *')) { const cs = getComputedStyle(el); if ((cs.position === 'fixed') ) { const r = el.getBoundingClientRect(); if (r.width * r.height > innerWidth * innerHeight * 0.5) el.style.setProperty('display','none','important'); } }
    window.scrollTo(0,0); return true; })()`);
  await sleep(1500);
  const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  fs.writeFileSync(file, Buffer.from(r.result.data, 'base64'));
  const info = await evalJS(`({ sw: document.documentElement.scrollWidth, iw: innerWidth, title: document.title })`);
  console.log(file, JSON.stringify(info));
}
try {
  await shot(1440, 900, 1, false, `${outPrefix}-d.png`);
  await shot(390, 844, 1.5, true, `${outPrefix}-m.png`);
} finally {
  await close();
}
