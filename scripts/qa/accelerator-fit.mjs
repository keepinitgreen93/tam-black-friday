// Real-Chrome QA: do the Growth Accelerator offer view and its split pay downsell view fit the first screen
// (headline + 16:9 video + primary button)? Also checks: no caption text on screen, the right video slug and poster, the
// plan is NOT in the offer view, the downsell appears after "No thanks", console errors, horizontal overflow.
// Usage: node scripts/qa/accelerator-fit.mjs <baseUrl> <outDir> [sizes=1440x900,390x844]
// It NEVER clicks a buy or Yes button (only "No thanks" on the offer, which only reveals the downsell). The page needs an
// order in the tab, so it puts the placeholder session in sessionStorage (same key the checkout writes); no request pays.
import fs from "node:fs";
import { launch, sleep } from "./cdp.mjs";

const [BASE, OUT, SIZES = "1440x900,390x844"] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
const results = [];
for (const size of SIZES.split(",")) {
  const [W, H] = size.split("x").map(Number);
  const mobile = W < 600;
  const b = await launch({ outDir: `${OUT}/_p`, port: 9700 + Math.floor(Math.random() * 250) });
  const errs = [];
  b.on((m) => {
    if (m.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(m.params.type))
      errs.push(m.params.type + ": " + m.params.args.map((a) => a.value ?? a.description).join(" ").slice(0, 250));
    if (m.method === "Runtime.exceptionThrown")
      errs.push("EXC: " + String(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 250));
    if (m.method === "Log.entryAdded" && ["error", "warning"].includes(m.params.entry.level) && !/pixel|facebook|fbevents|turnstile|challenges\.cloudflare/i.test(m.params.entry.text + (m.params.entry.url || "")))
      errs.push("log: " + m.params.entry.text.slice(0, 200) + " " + (m.params.entry.url || ""));
  });
  for (const x of ["Network", "Page", "Runtime", "Log"]) await b.send(x + ".enable");
  await b.send("Network.setBlockedURLs", { urls: ["*connect.facebook.net*", "*facebook.com/tr*", "*googletagmanager.com*", "*google-analytics.com*"] });
  await b.send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile });
  if (mobile) await b.send("Emulation.setTouchEmulationEnabled", { enabled: true });
  await b.send("Page.addScriptToEvaluateOnNewDocument", { source: `try{sessionStorage.setItem('tam.cf.session.v1', JSON.stringify({orderId:'qa-placeholder',session:'qa-placeholder'}))}catch(e){}` });
  await b.send("Page.navigate", { url: BASE + "/growth-accelerator" + (BASE.includes("?") ? "" : "?qa=" + Date.now()) });
  const measure = (view) => `(() => {
    const r = (e) => { if (!e) return null; const x = e.getBoundingClientRect(); return { top: Math.round(x.top), bottom: Math.round(x.bottom), w: Math.round(x.width), h: Math.round(x.height) }; };
    const root = ${view === "down" ? "document.querySelector('[data-ga-downsell]')" : "document.querySelector('main:not([hidden])')"};
    if (!root) return null;
    const h1 = root.querySelector('h1');
    const slot = root.querySelector('[data-kit-vsl]');
    const btn = root.querySelector('[data-ga-accept]');
    const v = root.querySelector('video');
    const cw = document.documentElement.clientWidth;
    return {
      innerH: innerHeight, h1: r(h1), h1Text: h1 && h1.textContent.trim(), slug: slot && slot.dataset.kitVsl, video: r(slot),
      btn: r(btn), btnText: btn && btn.textContent.trim(),
      planPickInView: !!root.querySelector('[data-ga-plan]'), has347Button: [...root.querySelectorAll('button')].some((x) => /347/.test(x.textContent)), has997Button: [...root.querySelectorAll('button')].some((x) => /997/.test(x.textContent)),
      noThanks: [...root.querySelectorAll('button.club-no')].map((x) => x.textContent.trim()),
      scrollW: document.documentElement.scrollWidth, clientW: cw,
      playing: v ? { t: +v.currentTime.toFixed(2), paused: v.paused, muted: v.muted, rs: v.readyState, src: (v.currentSrc || '').split('/v/')[1], poster: (v.poster || '').split('/v/')[1], tracks: [...v.textTracks].map((t) => t.mode + ':' + (t.cues ? t.cues.length : 0)) } : null,
      cueText: [...document.querySelectorAll('.bfp__cue, .bfp__captions, [class*="caption"]')].map((x) => x.textContent.trim()).filter(Boolean),
      overlay: !!root.querySelector('.bfp__sound'), overlayText: (root.querySelector('.bfp__soundtxt') || {}).textContent || null,
    };
  })()`;
  const grab = async (view, tag) => {
    for (let i = 0; i < 40; i++) { const ok = await b.evalJS(`!!document.querySelector(${JSON.stringify(view === "down" ? "[data-ga-downsell] video" : "main:not([hidden]) video")})`); if (ok) break; await sleep(250); }
    await sleep(3500);
    const m = await b.evalJS(measure(view));
    const shot = await b.send("Page.captureScreenshot", { format: "png" });
    const f = `${OUT}/${tag}-${W}x${H}.png`;
    fs.writeFileSync(f, Buffer.from(shot.result.data, "base64"));
    const mm = typeof m === "string" ? JSON.parse(m) : m;
    const fits = !!mm && ["h1", "video", "btn"].every((k) => mm[k] && mm[k].bottom <= mm.innerH && mm[k].top >= 0);
    return { view, fits, ...mm, shot: f };
  };
  await sleep(1500);
  const offer = await grab("offer", "accelerator-offer");
  // scroll down the full page once for a full page look, then back
  await b.evalJS(`(() => { const x = [...document.querySelectorAll('main:not([hidden]) button.club-no')].find((e) => /no thanks/i.test(e.textContent)); if (x) x.click(); return !!x; })()`);
  await sleep(1200);
  const down = await grab("down", "accelerator-downsell");
  const final = await b.evalJS(`location.pathname`);
  results.push({ size, offer, down, finalPath: final, errs: errs.filter((e, i, a) => a.indexOf(e) === i) });
  const sum = (x) => `${x.fits ? "FITS" : "NO"} h1.b=${x.h1?.bottom} vid.b=${x.video?.bottom} btn.b=${x.btn?.bottom}/${x.innerH} vid=${x.video?.w}x${x.video?.h} t=${x.playing?.t} muted=${x.playing?.muted} tracks=${JSON.stringify(x.playing?.tracks)} slug=${x.slug} overflow=${x.scrollW - x.clientW}`;
  console.log(size, "OFFER", sum(offer), "plan347InOffer=", offer.has347Button || offer.planPickInView, "btn=", offer.btnText);
  console.log(size, "DOWN ", sum(down), "btn=", down.btnText, "noThanks=", JSON.stringify(down.noThanks), "h1=", down.h1Text);
  console.log(size, "errs", JSON.stringify(errs.filter((e, i, a) => a.indexOf(e) === i)));
  await b.close();
}
fs.writeFileSync(`${OUT}/accelerator-fit.json`, JSON.stringify(results, null, 2));
process.exit(0);
