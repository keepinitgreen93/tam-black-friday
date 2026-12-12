// Element crops for visual QA. Scrolls each element into view, waits for its animation to finish, then
// captures it. Usage: node scripts/qa/crops.mjs <url> <outDir> <width> <selector...>   (env MID=ms captures mid animation)
import fs from 'node:fs';
import path from 'node:path';
import { launch, sleep } from './cdp.mjs';

const [url, outDir, w, ...sels] = process.argv.slice(2);
const W = Number(w); const H = W < 600 ? 844 : 900;
fs.mkdirSync(outDir, { recursive: true });
const b = await launch({ port: 9490 + (W % 5), outDir: path.join(process.env.TMPDIR || outDir, 'cdp-tmp') });
const { send, evalJS, close } = b;
await send('Page.enable');
if (process.env.REDUCE) await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: W < 600 ? 2 : 1, mobile: W < 600 });
await send('Page.navigate', { url });
await sleep(3500);
let i = 0;
for (const sel of sels) {
  i++;
  await evalJS(`document.querySelector(${JSON.stringify(sel)})?.scrollIntoView({ block: 'center' })`);
  await sleep(Number(process.env.MID || 6500));
  const r = await evalJS(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.left, y: b.top + scrollY, w: b.width, h: b.height, cls: e.className }; })()`);
  if (!r) { console.log('missing', sel); continue; }
  const pad = 16;
  const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: Math.max(0, r.x - pad), y: Math.max(0, r.y - pad), width: Math.min(W, r.w + pad * 2), height: r.h + pad * 2, scale: 1 } });
  const file = path.join(outDir, `crop-${W}-${i}-${sel.replace(/[^a-z0-9]+/gi, '_')}${process.env.MID ? '-mid' : ''}.png`);
  fs.writeFileSync(file, Buffer.from(shot.result.data, 'base64'));
  console.log(file, JSON.stringify(r));
}
await close();
