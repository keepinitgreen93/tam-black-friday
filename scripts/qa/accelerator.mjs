// QA for the 2027 Growth Accelerator step (/growth-accelerator) and the flow around it, on the PREVIEW build (no payment
// is connected there, so nothing can be charged). Screenshots of the offer, the plan choice, the card form layout
// (?mode=form) and the Foundation bridge; overflow, console errors, visible dash characters, internal notes; and the
// flow paths: Academy no/no -> Accelerator, Accelerator no -> bridge -> kit thank-you, bridge -> /foundation.
// Usage: node scripts/qa/accelerator.mjs <baseUrl> <outDir> [width]
import fs from "node:fs";
import path from "node:path";
import { launch, sleep } from "./cdp.mjs";

const [base, outDir, w = "390"] = process.argv.slice(2);
const W = Number(w);
const H = W < 600 ? 844 : 900;
const mobile = W < 600;
fs.mkdirSync(outDir, { recursive: true });
const b = await launch({ port: 9530 + (W % 9), outDir: path.join(process.env.TMPDIR || outDir, "cdp-tmp") });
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

const go = async (url, wait = 3500) => {
  await send("Page.navigate", { url });
  await sleep(wait);
};
const here = () => evalJS("location.pathname + location.search");
const clickSel = (sel) => evalJS(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.click(); return true; })()`);

const CHECK = `(() => {
  const t = document.body.innerText;
  const cw = document.documentElement.clientWidth;
  const over = [...document.querySelectorAll('body *')].filter((e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && cs.display !== 'none' && (r.right > cw + 1 || r.left < -1); }).map((e) => e.tagName + '.' + e.className).slice(0, 6);
  const vis = (s) => { const e = document.querySelector(s); return !!(e && e.offsetParent !== null); };
  const btn = [...document.querySelectorAll('[data-ga-accept]')].find((e) => e.offsetParent !== null);
  const r = btn ? btn.getBoundingClientRect() : null;
  return {
    path: location.pathname + location.search,
    scrollW: document.documentElement.scrollWidth, clientW: cw, overflowing: over,
    dashes: t.match(/.{0,24}[\\u2010-\\u2015\\u2212-].{0,24}/g) || [],
    internalNotes: /INTERNAL|not for the page|Horus|Chris still|Chris to confirm|TODO|lorem|Pick: A|Setup needed/i.test(t),
    guarantee: /guarantee/i.test(t),
    h1: [...document.querySelectorAll('h1')].filter((e) => e.offsetParent !== null).map((e) => e.textContent),
    button: btn ? { label: btn.textContent, bottom: Math.round(r.bottom), aboveFold: r.bottom <= innerHeight } : null,
    plans: [...document.querySelectorAll('[data-ga-plan]')].map((e) => e.dataset.gaPlan + (e.classList.contains('is-on') ? '*' : '')),
    bridge: vis('[data-ga-bridge]'),
    form: vis('[data-ga-form]'),
    applyHref: (document.querySelector('[data-ga-apply]') || {}).getAttribute?.('href') || null,
    toKitHref: (document.querySelector('[data-ga-to-kit]') || {}).getAttribute?.('href') || null,
    height: document.documentElement.scrollHeight,
  };
})()`;

async function shots(tag) {
  const top = await send("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(path.join(outDir, `${tag}-${W}-top.png`), Buffer.from(top.result.data, "base64"));
  const total = await evalJS("document.documentElement.scrollHeight");
  for (let y = 0; y < total; y += Math.round(H * 0.7)) {
    await evalJS(`window.scrollTo(0, ${y})`);
    await sleep(200);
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

const report = { base, width: W, flow: {} };

// 1. Offer (pay in full selected).
await go(`${base}/growth-accelerator`);
report.offer = await evalJS(CHECK);
await shots("ga-offer");
await clickSel("[data-ga-accept]");
await sleep(300);
report.previewAcceptFull = await evalJS("(document.querySelector('.club-note') || {}).textContent || null");

// 2. Plan choice: 3 x $347.
await clickSel("[data-ga-plan='plan'] input");
await sleep(400);
report.plan = await evalJS(CHECK);
await send("Page.captureScreenshot", { format: "png" }).then((s) =>
  fs.writeFileSync(path.join(outDir, `ga-plan-${W}-top.png`), Buffer.from(s.result.data, "base64")),
);

// 3. No thanks -> Foundation bridge.
await clickSel("[data-ga-decline]");
await sleep(1200);
report.bridge = await evalJS(CHECK);
await shots("ga-bridge");

// 4. Bridge "No thanks, take me to my kit" -> kit thank-you.
await clickSel("[data-ga-to-kit]");
await sleep(3000);
report.flow.bridgeToKit = await here();

// 5. Bridge "Apply" -> /foundation, which then links back to the KIT thank-you page.
await go(`${base}/growth-accelerator`);
await clickSel("[data-ga-decline]");
await sleep(800);
await clickSel("[data-ga-apply]");
await sleep(3500);
report.flow.bridgeToFoundation = await here();
report.flow.foundationNoThanks = await evalJS("[...document.querySelectorAll('a')].filter((a) => /No thanks/.test(a.textContent)).map((a) => a.getAttribute('href'))");

// 6. Card form layout (what an Academy buyer sees; the preview shows a placeholder instead of the live form).
await go(`${base}/growth-accelerator?mode=form`);
report.form = await evalJS(CHECK);
await shots("ga-form");

// 7. Academy no, then no again -> Accelerator.
await go(`${base}/digital-cgo`);
await clickSel("[data-club-decline]");
await sleep(1200);
await clickSel("[data-club-decline-final]");
await sleep(3500);
report.flow.academyNoNo = await here();
report.flow.academyContinueHref = null;

report.errors = errs;
fs.writeFileSync(path.join(outDir, `ga-qa-${W}.json`), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
await close();
process.exit(0);
