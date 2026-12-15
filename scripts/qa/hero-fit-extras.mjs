// Extra checks for the hero fit change: hero stack below the button (screenshot of the whole hero), mini player docking
// on scroll, "tap for sound" overlay present at load, CTA link unchanged.
// Usage: node scripts/qa/hero-fit-extras.mjs <baseUrl> <outDir> [sizes=1440x900,390x844]
import fs from "node:fs";
import { launch, sleep } from "./cdp.mjs";

const [BASE, OUT, SIZES = "1440x900,390x844"] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
for (const size of SIZES.split(",")) {
  const [W, H] = size.split("x").map(Number);
  const mobile = W < 600;
  const b = await launch({ outDir: `${OUT}/_p`, port: 9400 + Math.floor(Math.random() * 250) });
  await b.send("Page.enable");
  await b.send("Runtime.enable");
  await b.send("Network.enable");
  await b.send("Network.setBlockedURLs", { urls: ["*connect.facebook.net*", "*facebook.com/tr*"] });
  await b.send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile });
  if (mobile) await b.send("Emulation.setTouchEmulationEnabled", { enabled: true });
  await b.send("Page.navigate", { url: BASE + "/?hf=" + Date.now() });
  await sleep(6000);
  const load = await b.evalJS(`(() => {
    const cta = document.querySelector('.v2-hero__cta a, .v2-hero__cta button');
    const root = document.querySelector('.kit-vsl .bfp');
    return { overlay: !!document.querySelector('.kit-vsl .bfp__sound'), overlayVisible: (() => { const e = document.querySelector('.kit-vsl .bfp__sound'); if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; })(),
      dock: root ? root.dataset.dock : null, ctaTag: cta && cta.tagName, ctaHref: cta && cta.getAttribute('href'), ctaText: cta && cta.textContent.trim(),
      order: [...document.querySelectorAll('.v2-hero > .v2-wrap > *')].map((e) => e.className.split(' ')[0] + ':' + Math.round(e.getBoundingClientRect().top)) };
  })()`);
  const hero = await b.evalJS(`(() => { const r = document.querySelector('.v2-hero').getBoundingClientRect(); return { top: r.top + scrollY, h: r.height }; })()`);
  const full = await b.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: 0, y: 0, width: W, height: Math.min(hero.h + hero.top, 2200), scale: 1 } });
  fs.writeFileSync(`${OUT}/hero-stack-${W}x${H}.png`, Buffer.from(full.result.data, "base64"));
  await b.evalJS("window.scrollTo(0, 900)");
  await sleep(1500);
  const scrolled = await b.evalJS(`(() => { const root = document.querySelector('.kit-vsl .bfp'); const r = root ? root.getBoundingClientRect() : null; return { dock: root ? root.dataset.dock : null, pos: root ? getComputedStyle(root).position : null, rect: r && { left: Math.round(r.left), top: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }, innerH: innerHeight, scrollY, playing: (() => { const v = document.querySelector('.kit-vsl video'); return v && !v.paused; })() }; })()`);
  const shot = await b.send("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(`${OUT}/scrolled-${W}x${H}.png`, Buffer.from(shot.result.data, "base64"));
  console.log(size, JSON.stringify({ load, scrolled }));
  await b.close();
}
