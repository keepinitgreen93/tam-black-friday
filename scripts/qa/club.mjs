// QA for the Business Growth Academy one click upsell (/digital-cgo): first screen + full page screenshots of the offer and of
// the downsell revealed by "No thanks", overflow, console errors, visible dash characters, internal notes, and where
// the one click button sits on the first screen. Takes no payment (run it against the preview build).
// Usage: node scripts/qa/club.mjs <url> <outDir> [width]
import fs from "node:fs";
import path from "node:path";
import { launch, sleep } from "./cdp.mjs";

const [url, outDir, w = "390"] = process.argv.slice(2);
const W = Number(w);
const H = W < 600 ? 844 : 900;
const mobile = W < 600;
fs.mkdirSync(outDir, { recursive: true });
const b = await launch({ port: 9520 + (W % 9), outDir: path.join(process.env.TMPDIR || outDir, "cdp-tmp") });
const { send, evalJS, on, close } = b;
const errs = [];
on((m) => {
  if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error")
    errs.push("console.error: " + m.params.args.map((a) => a.value ?? a.description).join(" ").slice(0, 300));
  if (m.method === "Runtime.exceptionThrown")
    errs.push("exception: " + String(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 300));
  if (m.method === "Log.entryAdded" && m.params.entry.level === "error")
    errs.push("log: " + m.params.entry.text.slice(0, 200) + " " + (m.params.entry.url || ""));
});
await send("Runtime.enable");
await send("Log.enable");
await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile });
if (mobile) await send("Emulation.setTouchEmulationEnabled", { enabled: true });
await send("Page.navigate", { url });
await sleep(4000);

const CHECK = `(() => {
  const t = document.body.innerText;
  const cw = document.documentElement.clientWidth;
  const over = [...document.querySelectorAll('body *')].filter((e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && cs.display !== 'none' && (r.right > cw + 1 || r.left < -1); }).map((e) => e.tagName + '.' + e.className).slice(0, 6);
  const btn = document.querySelector('[data-club-accept]');
  const r = btn ? btn.getBoundingClientRect() : null;
  return {
    scrollW: document.documentElement.scrollWidth, clientW: cw, overflowing: over,
    dashes: t.match(/.{0,24}[\\u2010-\\u2015\\u2212-].{0,24}/g) || [],
    internalNotes: /INTERNAL NOTES|not for the page|Horus|Chris still|Chris to confirm|Pick: A/i.test(t),
    button: btn ? { label: btn.textContent, top: Math.round(r.top), bottom: Math.round(r.bottom), aboveFold: r.bottom <= innerHeight } : null,
    downsell: !!document.querySelector('[data-club-downsell]'),
    decline: (document.querySelector('[data-club-decline]') || document.querySelector('[data-club-decline-final]') || {}).textContent || null,
    faq: (document.querySelector('[data-club-faq]') || {}).textContent || null,
    h1: (document.querySelector('h1') || {}).textContent || null,
    height: document.documentElement.scrollHeight,
  };
})()`;

async function shots(tag) {
  const top = await send("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(path.join(outDir, `${tag}-${W}-top.png`), Buffer.from(top.result.data, "base64"));
  const total = await evalJS("document.documentElement.scrollHeight");
  for (let y = 0; y < total; y += Math.round(H * 0.7)) {
    await evalJS(`window.scrollTo(0, ${y})`);
    await sleep(250);
  }
  await evalJS("window.scrollTo(0, 0)");
  await sleep(500);
  const full = await send("Page.captureScreenshot", {
    format: "png",
    captureBeyondViewport: true,
    clip: { x: 0, y: 0, width: W, height: total, scale: 1 },
  });
  fs.writeFileSync(path.join(outDir, `${tag}-${W}-full.png`), Buffer.from(full.result.data, "base64"));
}

const report = { url, width: W };
report.offer = await evalJS(CHECK);
await shots("club-upsell");
// "No thanks, I'll pass on the Academy" reveals the downsell in place.
await evalJS("document.querySelector('[data-club-decline]').click()");
await sleep(1500);
report.downsell = await evalJS(CHECK);
await shots("club-downsell");
// Preview accept shows the preview note and charges nothing.
await evalJS("document.querySelector('[data-club-accept]').click()");
await sleep(400);
report.previewAccept = await evalJS("(document.querySelector('.club-note') || {}).textContent || null");
report.errors = errs;
fs.writeFileSync(path.join(outDir, `club-qa-${W}.json`), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
await close();
process.exit(0);
