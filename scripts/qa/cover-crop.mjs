// Element screenshot of the Truly Medicinals testimonial block at a given width (cover QA).
// Usage: node scripts/qa/cover-crop.mjs <url> <outPng> [width] [selector]
import fs from 'node:fs';
import path from 'node:path';
import { launch, sleep } from './cdp.mjs';

const [url, outPng, w = '390', sel = '.v2-tm'] = process.argv.slice(2);
const W = Number(w); const mobile = W < 600;
const b = await launch({ port: 9500 + (W % 9), outDir: path.join(process.env.TMPDIR || path.dirname(outPng), 'cdp-tmp') });
const { send, evalJS, close } = b;
await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: W, height: mobile ? 844 : 900, deviceScaleFactor: 2, mobile });
await send('Page.navigate', { url });
await sleep(4000);
await evalJS(`document.querySelector(${JSON.stringify(sel)}).scrollIntoView({block:'center'})`);
await sleep(2500);
const r = await evalJS(`(() => { const e=document.querySelector(${JSON.stringify(sel)}); const b=e.getBoundingClientRect(); const i=e.querySelector('.v2-yt__btn img'); const ib=i&&i.getBoundingClientRect(); return {x:b.left+scrollX,y:b.top+scrollY,w:b.width,h:b.height, img: i && {src:i.currentSrc, nw:i.naturalWidth, w:Math.round(ib.width), h:Math.round(ib.height), ratio:(ib.width/ib.height).toFixed(3)}}; })()`);
const shot = await send('Page.captureScreenshot', { format: 'png', clip: { x: r.x, y: r.y, width: r.w, height: r.h, scale: 1 }, captureBeyondViewport: true });
fs.writeFileSync(outPng, Buffer.from(shot.result.data, 'base64'));
console.log(JSON.stringify(r));
await close();
