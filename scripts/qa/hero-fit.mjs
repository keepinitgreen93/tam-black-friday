// Real-Chrome QA: does the Instant Authority Kit sales hero (H1 + 16:9 video + main CTA) fit the first viewport?
// Usage: node scripts/qa/hero-fit.mjs <baseUrl> <outDir> [path=/] [sizes=1440x900,1366x768,...]
// Measures getBoundingClientRect of the H1, the video slot and the hero CTA at each size, checks bottom <= innerHeight,
// horizontal overflow, console errors, and that the video is playing. Screenshots every size. It NEVER clicks a buy
// button and blocks the Meta pixel.
import fs from "node:fs";
import { launch, sleep } from "./cdp.mjs";

const [BASE, OUT, PATHNAME = "/", SIZES = "1440x900,1366x768,1536x864,1920x1080,390x844,375x667"] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
const results = [];
for (const size of SIZES.split(",")) {
  const [W, H] = size.split("x").map(Number);
  const mobile = W < 600;
  const b = await launch({ outDir: `${OUT}/_p`, port: 9700 + Math.floor(Math.random() * 250) });
  const errs = [];
  b.on((m) => {
    if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error")
      errs.push("console.error: " + m.params.args.map((a) => a.value ?? a.description).join(" ").slice(0, 250));
    if (m.method === "Runtime.exceptionThrown")
      errs.push("EXC: " + String(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 250));
    if (m.method === "Log.entryAdded" && m.params.entry.level === "error" && !/pixel|facebook|fbevents|turnstile|challenges\.cloudflare/i.test(m.params.entry.text + (m.params.entry.url || "")))
      errs.push("log: " + m.params.entry.text.slice(0, 200) + " " + (m.params.entry.url || ""));
  });
  for (const x of ["Network", "Page", "Runtime", "Log"]) await b.send(x + ".enable");
  await b.send("Network.setBlockedURLs", { urls: ["*connect.facebook.net*", "*facebook.com/tr*"] });
  await b.send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile });
  if (mobile) await b.send("Emulation.setTouchEmulationEnabled", { enabled: true });
  await b.send("Page.navigate", { url: BASE + PATHNAME + (BASE.includes("?") ? "" : (PATHNAME.includes("?") ? "&" : "?") + "hf=" + Date.now()) });
  await sleep(6500);
  const m = await b.evalJS(`(() => {
    const r = (e) => { if (!e) return null; const x = e.getBoundingClientRect(); return { top: Math.round(x.top), bottom: Math.round(x.bottom), left: Math.round(x.left), right: Math.round(x.right), w: Math.round(x.width), h: Math.round(x.height) }; };
    const hero = document.querySelector('.v2-hero');
    const h1 = document.querySelector('h1');
    const vid = document.querySelector('.kit-vsl');
    const v = document.querySelector('.kit-vsl video');
    const cta = document.querySelector('.v2-hero__cta a, .v2-hero__cta button');
    const top = document.querySelector('.v2-top');
    const cw = document.documentElement.clientWidth;
    return {
      innerW: innerWidth, innerH: innerHeight, scrollW: document.documentElement.scrollWidth, clientW: cw,
      top: r(top), strip: r(document.querySelector('.v2-strip')), nav: r(document.querySelector('.v2-nav')), h1: r(h1), video: r(vid), cta: r(cta), ctaText: cta ? cta.textContent.trim() : null, ctaHref: cta ? (cta.getAttribute('href') || null) : null,
      eyebrow: r(document.querySelector('.v2-eyebrow')), sub: r(document.querySelector('.v2-hero__sub')),
      playing: v ? { paused: v.paused, muted: v.muted, t: v.currentTime, dur: v.duration, ready: v.readyState } : null,
      overlay: !!document.querySelector('.kit-vsl .bfp__sound'),
      docked: vid ? vid.dataset.docked || null : null,
      sy: scrollY,
    };
  })()`);
  await sleep(1500);
  const t2 = await b.evalJS(`(() => { const v = document.querySelector('.kit-vsl video'); return v ? v.currentTime : null; })()`);
  const shot = await b.send("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(`${OUT}/hero-${W}x${H}.png`, Buffer.from(shot.result.data, "base64"));
  const bottoms = { h1: m.h1?.bottom, video: m.video?.bottom, cta: m.cta?.bottom };
  const fits = ["h1", "video", "cta"].every((k) => m[k] && m[k].bottom <= m.innerH && m[k].top >= 0);
  results.push({ size, fits, bottoms, ...m, tAfter: t2, noHScroll: m.scrollW <= m.clientW, errs });
  console.log(size, fits ? "FITS" : "NO", JSON.stringify(bottoms), "innerH", m.innerH, "scrollW", m.scrollW, "/", m.clientW, "playing t", m.playing?.t, "->", t2, "errs", errs.length);
  await b.close();
}
fs.writeFileSync(`${OUT}/hero-fit.json`, JSON.stringify(results, null, 2));
