// Kit sales page QA: hero headline lines (no lone words), fit, overflow, headline versions B and C, screenshots.
// Usage: node scripts/qa/cold-hero.mjs <baseUrl> <outDir>. Blocks Meta. Never clicks a buy button.
import fs from "node:fs";
import { launch, sleep } from "./cdp.mjs";
const [BASE, OUT] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
const ALT = {
  B: ["Turn What You", "Do Best Into", "a Website That", "Sells for You,"],
  C: ["Become the", "Business People", "Find, Trust,", "and Buy From,"],
};
const b = await launch({ outDir: `${OUT}/_p`, port: 9700 + Math.floor(Math.random() * 250) });
const errs = [];
b.on((m) => {
  if (m.method === "Runtime.exceptionThrown") errs.push(String(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 200));
  if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") errs.push(m.params.args.map((a) => a.value ?? a.description).join(" ").slice(0, 200));
});
for (const x of ["Network", "Page", "Runtime"]) await b.send(x + ".enable");
await b.send("Network.setBlockedURLs", { urls: ["*connect.facebook.net*", "*facebook.com/tr*"] });
const M = `(() => {
  const linesOf = (el) => { const r = document.createRange(), w = document.createTreeWalker(el, 4), out = []; let n;
    while ((n = w.nextNode())) for (const m of n.data.matchAll(/\\S+/g)) { r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length); const b = r.getBoundingClientRect(); const l = out.find((o) => Math.abs(o.y - b.top) < 8); l ? l.t.push(m[0]) : out.push({ y: b.top, t: [m[0]] }); }
    return out.map((o) => o.t.join(" ")); };
  const q = (s) => document.querySelector(s), cw = document.documentElement.clientWidth;
  const wide = [...document.querySelectorAll(".v2-hero h1 span, .v2-hero p, .v2-hero a")].filter((e) => { const r = e.getBoundingClientRect(); return r.right > cw + 0.5 || r.left < -0.5; }).length;
  const btm = (s) => Math.round(q(s).getBoundingClientRect().bottom);
  return { result: linesOf(q(".v2-h1__result")), without: linesOf(q(".v2-h1__without")), sub: linesOf(q(".v2-hero__sub")), btn: linesOf(q(".v2-hero__cta a")), needs: linesOf(q(".v2-needs")),
    size: getComputedStyle(q(".v2-h1__result")).fontSize, small: getComputedStyle(q(".v2-h1__without")).fontSize, video: q(".kit-vsl").offsetWidth, videoBottom: btm(".kit-vsl"), btnBottom: btm(".v2-hero__cta a"), needsBottom: btm(".v2-needs"), screen: innerHeight, wide, scrollW: document.documentElement.scrollWidth, cw };
})()`;
for (const [W, H] of [[360, 740], [390, 844], [768, 1024], [1440, 900], [1366, 768]]) {
  await b.send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: W < 600 ? 2 : 1, mobile: W < 800 });
  await b.send("Page.navigate", { url: `${BASE}/?qa=${Date.now()}` });
  await sleep(6000);
  console.log(`${W}x${H} A`, JSON.stringify(await b.evalJS(M)));
  const s = await b.send("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(`${OUT}/hero-${W}.png`, Buffer.from(s.result.data, "base64"));
  for (const [v, t] of Object.entries(ALT)) {
    await b.evalJS(`document.querySelectorAll(".v2-h1__line > span").forEach((e, i) => { e.textContent = ${JSON.stringify(t)}[i]; })`);
    const r = await b.evalJS(M);
    console.log(`   ${v}`, JSON.stringify({ result: r.result, btnBottom: r.btnBottom, wide: r.wide, scrollW: r.scrollW }));
  }
}
console.log("errors", JSON.stringify(errs));
await b.close();
process.exit(0);
