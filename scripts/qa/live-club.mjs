// Live smoke check after the Club upsell release (no purchase). Usage: node scripts/qa/live-club.mjs <host>
import { launch, sleep } from "./cdp.mjs";
const host = process.argv[2] || "https://hire.trulyauthenticmarketing.com";
const b = await launch({ port: 9533, outDir: (process.env.TMPDIR || ".") + "/cdp-live" });
const { send, evalJS, on, close } = b;
const errs = [];
on((m) => {
  if (m.method === "Runtime.exceptionThrown") errs.push(String(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 200));
  if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") errs.push(m.params.args.map((a) => a.value ?? a.description).join(" ").slice(0, 200));
});
await send("Runtime.enable"); await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
const cb = "cb=" + Date.now();
const out = {};
async function visit(path, wait = 7000) {
  errs.length = 0;
  await send("Page.navigate", { url: host + path });
  await sleep(wait);
  return evalJS(`({ href: location.href, title: document.title, text: document.body.innerText.slice(0, 20000) })`);
}
let r = await visit(`/digital-cgo?utm_source=qa&${cb}`);
out.digitalCgo = { href: r.href, title: r.title, errors: [...errs] };
r = await visit(`/?${cb}`);
out.home = { href: r.href, has27: /\$27/.test(r.text), hasDec8: /December 8|Dec 8/.test(r.text), errors: [...errs] };
r = await visit(`/website-funnel-kit/checkout?${cb}`, 12000);
const tot = r.text.match(/Total[^\n]*\n?[^\n]*/gi) || [];
out.checkout = { href: r.href, totals: tot.slice(0, 4), has27: /\$27(\.00)?/.test(r.text), errors: [...errs] };
r = await visit(`/website-funnel-kit/thank-you?${cb}`);
out.thankyou = { href: r.href, title: r.title, portal: /Log in to Business Growth Academy/.test(r.text), errors: [...errs] };
console.log(JSON.stringify(out, null, 2));
await close();
process.exit(0);
