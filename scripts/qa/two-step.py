# Two step order form QA, headless Chrome. No payment is ever sent: /v1/checkout is answered here, never by the Worker.
#   uv run --with playwright python scripts/qa/two-step.py <baseUrl> <outDir> <email> [--real-lead] [--pay-stub]
# --real-lead : step 1 of the 390 run really posts to the Worker (one lead). Every other save is answered here.
# --pay-stub  : SANDBOX preview only. Types Square's public test card and checks the body that WOULD go to /v1/checkout.
# The bot check (Turnstile) refuses automated browsers, so its script is replaced here; --real-lead uses the real one and is
# expected to give an UNVERIFIED lead (saved, no tag).
# Meta requests are recorded and blocked, so QA adds no events to the ad account.
import json, sys, time, pathlib, urllib.parse
from playwright.sync_api import sync_playwright

base, out, email = sys.argv[1], pathlib.Path(sys.argv[2]), sys.argv[3]
REAL, PAY = "--real-lead" in sys.argv, "--pay-stub" in sys.argv
LIVE = "hire.trulyauthenticmarketing.com" in base
assert not (PAY and LIVE), "never on the live site"
out.mkdir(parents=True, exist_ok=True)
Q = "?utm_source=qa&utm_medium=test&utm_campaign=two-step-qa&utm_content=two-step-check&utm_term=qa"
PATH = "/website-funnel-kit/checkout"
res, NAME = [], "Zqname"
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36"


def check(name, ok, info=""):
    res.append({"check": name, "ok": bool(ok), "info": str(info)[:300]})
    print("PASS" if ok else "FAIL", name, str(info)[:300], flush=True)


def shot(p, n):
    p.screenshot(path=str(out / f"{n}.png"), full_page=True)


TS = """window.turnstile={render:(el,o)=>{const m='%s';setTimeout(()=>{if(m==='good')o.callback('qa-token');if(m==='error')o['error-callback']('300030')},50);return 'w'},remove:()=>{}}"""
# Where the shown email wraps: the character that starts each new line.
WRAPS = """()=>{const b=document.querySelector('.v2co-to__mail');const out=[];let top=null;const w=document.createTreeWalker(b,4);let n;while(n=w.nextNode())for(let i=0;i<n.length;i++){const r=document.createRange();r.setStart(n,i);r.setEnd(n,i+1);const t=r.getBoundingClientRect().top;if(top!==null&&t>top+4)out.push(n.data[i]);top=t}return out}"""

with sync_playwright() as pw:
    br = pw.chromium.launch(channel="chrome", headless=True, args=["--disable-blink-features=AutomationControlled"])  # the pixel stays quiet for a browser that says it is automated

    def page(w, lead="stub", bot="good"):
        h = 844 if w < 600 else 900
        cx = br.new_context(user_agent=UA, viewport={"width": w, "height": h}, device_scale_factor=1, has_touch=w < 600, is_mobile=w < 600)
        p = cx.new_page()
        s = {"errs": [], "leads": [], "pays": [], "fb": [], "cx": cx, "lead": lead}
        p.on("console", lambda m: s["errs"].append(m.text) if m.type == "error" else None)
        p.on("pageerror", lambda e: s["errs"].append(str(e)))

        def on_lead(r):
            if r.request.method == "OPTIONS": return r.continue_()
            s["leads"].append(r.request.post_data_json)
            m = s["lead"]
            if m == "real": return r.continue_()
            if m == "drop": return r.abort()
            if m == "hang": return None  # never answered
            code, body = m if isinstance(m, tuple) else (200, {"ok": True, "leadId": "x"})
            r.fulfill(status=code, headers={"access-control-allow-origin": base, "content-type": "application/json"}, body=json.dumps(body))

        def on_pay(r):
            if r.request.method == "OPTIONS": return r.fulfill(status=204, headers={"access-control-allow-origin": base, "access-control-allow-headers": "content-type"})
            s["pays"].append(r.request.post_data_json)
            r.fulfill(status=200, headers={"access-control-allow-origin": base, "content-type": "application/json"},
                      body=json.dumps({"ok": True, "orderId": "qa-order", "session": "qa.0.qa", "cents": r.request.post_data_json["expectedCents"], "eventId": "purchase-qa-order"}))

        def on_fb(r):
            s["fb"].append({"url": r.request.url, "body": r.request.post_data or ""}); r.fulfill(status=200, body="")
        if "localhost" in base:  # the production Worker does not trust localhost: answer its public config here
            cx.route("**/v1/config", lambda r: r.fulfill(status=200, headers={"access-control-allow-origin": base, "content-type": "application/json"}, body=json.dumps({"applicationId": "sq0idp-h8cKmHX6oHge0CsQ2AX8GA", "locationId": "LXRK3QZ3QRHGD", "mode": "production"})))
        if lead != "real":
            cx.route("**://challenges.cloudflare.com/turnstile/**", lambda r: r.abort() if bot == "blocked" else r.fulfill(status=200, content_type="application/javascript", body=TS % bot))
        cx.route("**/v1/lead", on_lead); cx.route("**/v1/checkout", on_pay)
        cx.route("**://www.facebook.com/**", on_fb)
        return p, s

    def events(s):
        ev = []
        for f in s["fb"]:
            for q in [urllib.parse.urlparse(f["url"]).query, f["body"]]:
                e = urllib.parse.parse_qs(q).get("ev")
                if e: ev.append(e[0])
                elif 'name="ev"' in q: ev.append(q.split('name="ev"')[1].strip().split()[0])
        return ev

    ready = lambda p: p.wait_for_timeout(3500)  # hydration and the pixel; the live page never goes network idle
    fill = lambda p, n, e: (p.fill("#s1-first", n), p.fill("#s1-email", e), p.click("[data-step1] button"))
    overflow = lambda p: p.evaluate("document.documentElement.scrollWidth-innerWidth")
    card = lambda p: p.wait_for_selector("#cf-card iframe", timeout=25000)

    for w in (390, 1440):
        p, s = page(w, "real" if REAL and w == 390 else "stub")
        p.goto(base + PATH + Q, wait_until="load"); ready(p)
        b = p.locator("[data-step1] button").bounding_box()
        check(f"{w} step 1: heading, button text, line under it", p.get_by_role("heading", name="Where should we send your kit?").is_visible() and p.inner_text("[data-step1] button") == "Continue To Payment" and p.inner_text(".v2co-under") == "We will email you about your order. Unsubscribe anytime.")
        check(f"{w} step 1: button on the first screen", b["y"] + b["height"] <= (844 if w < 600 else 900), b)
        check(f"{w} step 1: optional phone, no permission box and no card yet, no overflow", p.locator("#s1-phone").count() == 1 and "(optional)" in p.inner_text("label[for=s1-phone]") and p.locator("#s1-text").count() == 0 and p.locator("#cf-card").count() == 0 and overflow(p) <= 0)
        check(f"{w} marker on 1", p.inner_text(".v2co-steps [aria-current=step]").split() == ["1", "Your", "details"])
        before = events(s); shot(p, f"{w}-step1")
        p.click("[data-step1] button"); check(f"{w} empty name is refused", p.inner_text("#s1-err") == "Please enter your first name." and not s["leads"])
        fill(p, NAME, "not-an-email"); check(f"{w} bad email is refused", "email" in p.inner_text("#s1-err") and not s["leads"]); shot(p, f"{w}-step1-error")
        fill(p, NAME, email); card(p); p.wait_for_timeout(2500)
        check(f"{w} step 2: details carried over, marker on 2", NAME in p.inner_text(".v2co-to") and email in p.inner_text(".v2co-to") and p.inner_text(".v2co-steps [aria-current=step]").split() == ["2", "Payment"])
        check(f"{w} step 2: card ready, $27, no overflow", p.is_enabled("[data-cf-pay]") and p.inner_text("[data-cf-pay]") == "Pay $27" and overflow(p) <= 0, p.inner_text("[data-cf-pay]"))
        L = s["leads"]
        check(f"{w} one save with UTM values", len(L) == 1 and L[0]["attribution"]["utm_campaign"] == "two-step-qa" and L[0]["firstName"] == NAME and L[0]["email"] == email, L)
        if s["lead"] != "real": check(f"{w} the save carries the bot check answer", L[0]["turnstile"] == "qa-token", L[0]["turnstile"])
        wr = p.evaluate(WRAPS); check(f"{w} email wraps only at a natural point", all(c in "@.+_" for c in wr), wr)
        shot(p, f"{w}-step2")
        p.click(".v2co-bump input"); check(f"{w} add on makes it $44", p.inner_text("[data-cf-pay]") == "Pay $44" and "$44" in p.locator(".v2co-total b:visible").first.inner_text()); shot(p, f"{w}-step2-addon")
        p.click(".v2co-to button"); check(f"{w} Edit goes back with values kept", p.input_value("#s1-first") == NAME and p.input_value("#s1-email") == email)
        p.click("[data-step1] button"); p.wait_for_timeout(600)
        check(f"{w} same answers: no second save, card field kept", len(s["leads"]) == 1 and p.is_visible("#cf-card iframe") and p.inner_text("[data-cf-pay]") == "Pay $44")
        after = events(s)
        if LIVE or "localhost" in base:
            check(f"{w} pixel: PageView and InitiateCheckout on load, Lead only after step 1", before.count("PageView") == 1 and before.count("InitiateCheckout") == 1 and "Lead" not in before and after.count("PageView") == 1 and after.count("InitiateCheckout") == 1 and after.count("Lead") == 1, {"before": before, "after": after})
            raw = json.dumps(s["fb"]); raw = raw + urllib.parse.unquote(urllib.parse.unquote(raw))
            check(f"{w} pixel: no raw email or name", email not in raw and email.split("@")[0] not in raw and NAME.lower() not in raw.lower())
            (out / f"{w}-pixel.json").write_text(json.dumps([{**f, "ev": e} for f, e in zip(s["fb"], after)], indent=1))
        p.reload(wait_until="load"); ready(p); card(p); p.wait_for_timeout(1500)
        check(f"{w} reload stays on step 2, no second Lead", email in p.inner_text(".v2co-to") and events(s).count("Lead") <= 1, events(s))
        if PAY:
            f = p.frame_locator("#cf-card iframe")
            for sel, v in (("#cardNumber", "4111111111111111"), ("#expirationDate", "1230"), ("#cvv", "111"), ("#postalCode", "06801")): f.locator(sel).press_sequentially(v, delay=25)
            p.click("[data-cf-pay]"); p.wait_for_url("**/digital-cgo*", timeout=30000)
            b = s["pays"]; ok = len(b) == 1 and b[0]["funnel"] == "wfk" and b[0]["email"] == email and b[0]["name"] == NAME and b[0]["phone"] == "" and b[0]["bump"] is False and b[0]["expectedCents"] == 2700 and b[0]["sourceId"].startswith("cnon:") and len(b[0]["checkoutId"]) >= 16
            check(f"{w} Pay sends the right body (answered here, not by the Worker) and goes to the upsell", ok, {k: (v if k != "sourceId" else v[:9]) for k, v in b[0].items()})
        bad = [e for e in s["errs"] if "facebook" not in e and not e.startswith("%c")]  # %c lines come from inside the real Turnstile frame
        check(f"{w} no console errors", not bad, bad); s["cx"].close()

    for name, mode in (("server error", (503, {"error": "not_saved"})), ("rate limited", (429, {"error": "rate_limited"})), ("no connection", "drop"), ("no answer", "hang")):
        p, s = page(390, mode); p.goto(base + PATH, wait_until="load"); ready(p); t = time.time(); fill(p, NAME, email); card(p); p.wait_for_selector(".v2co-to", state="visible")
        check(f"save fails ({name}): buyer still reaches the card, no Lead", p.is_visible("#cf-card iframe") and "Lead" not in events(s), f"{time.time() - t:.1f}s"); s["cx"].close()
    for bot in ("blocked", "silent", "error"):
        p, s = page(390, bot=bot); p.goto(base + PATH, wait_until="load"); ready(p); t = time.time(); fill(p, NAME, email); card(p); p.wait_for_selector(".v2co-to", state="visible")
        check(f"bot check {bot}: buyer still reaches the card, save goes out without an answer", p.is_visible("#cf-card iframe") and len(s["leads"]) == 1 and s["leads"][0]["turnstile"] == "", f"{time.time() - t:.1f}s"); s["cx"].close()
    p, s = page(390); p.goto(base + PATH, wait_until="load"); ready(p)
    for bad, msg in (("   ", "Please enter your first name."), ("123", "using letters"), ("Win http://x.co", "without a link"), ("www.spam.com", "without a link"), ("a@b", "symbols"), ("<b>", "symbols")):
        fill(p, bad, email); p.wait_for_timeout(100); check(f"name {bad!r} is refused with a clear message", msg in p.inner_text("#s1-err") and not s["leads"] and p.get_attribute("#s1-first", "aria-invalid") == "true", p.inner_text("#s1-err"))
    shot(p, "390-name-error"); s["cx"].close()
    for good in ("D'Arcy", "Jos\u00e9", "\u674e", "Mary-Ann"):
        p, s = page(390); p.goto(base + PATH, wait_until="load"); ready(p); fill(p, good, "christopher.montgomery-smith+kit@longcompanyname.com"); p.wait_for_selector(".v2co-to", state="visible")
        wr = p.evaluate(WRAPS); check(f"name {good.encode('unicode_escape').decode()} is accepted; long email wraps at a natural point", s["leads"][0]["firstName"] == good and all(c in "@.+_" for c in wr), wr)
        if good == "Mary-Ann": p.wait_for_timeout(1500); shot(p, "390-long-email")
        s["cx"].close()
    # ---- Phone and permission ----
    WORDS = "Yes, Truly Authentic Marketing may send me reminder and marketing texts and calls about this order at the number above. They may be automated, written by AI, or use an AI or prerecorded voice. Consent is not required to buy. Message frequency varies. Message and data rates may apply. Reply STOP to opt out or HELP for help. See our Terms and Privacy Policy."
    shown = lambda p: p.evaluate("Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').get.call(document.querySelector('#s1-phone'))")
    def tel(p, v): p.click("#s1-phone"); p.keyboard.press("Control+A"); p.keyboard.press("Delete"); p.keyboard.type(v); p.wait_for_timeout(120)
    for w, h in ((390, 844), (360, 740), (1440, 900)):
        p, s = page(w); p.set_viewport_size({"width": w, "height": h}); p.goto(base + PATH, wait_until="load"); ready(p)
        fits = p.evaluate("[...document.querySelectorAll('.v2co-steph,#s1-first,#s1-email,#s1-phone,[data-step1] button')].every(e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight})")
        check(f"{w}x{h}: heading, three fields and button on the first screen", fits and overflow(p) <= 0); p.screenshot(path=str(out / f"fold-{w}x{h}.png"))
        tel(p, "2035550147"); box = p.locator("#s1-text")
        check(f"{w}x{h}: number is formatted, the box appears unchecked with the exact words", shown(p) == "(203) 555-0147" and box.count() == 1 and not box.is_checked() and " ".join(p.inner_text(".v2co-consent label").split()) == WORDS and overflow(p) <= 0)
        check(f"{w}x{h}: Terms and Privacy links", [a.get_attribute("href") for a in p.locator(".v2co-consent a").all()] == ["https://trulyauthenticmarketing.com/terms-of-service", "https://trulyauthenticmarketing.com/privacy-policy"])
        shot(p, f"{w}-permission"); s["cx"].close()
    for name, num, tick, want in (("no number", "", False, (None, None, None)), ("number, box left empty", "2035550147", False, ("+12035550147", None, None)), ("number and box", "12035550147", True, ("+12035550147", True, "iak-text-2027-01-02")), ("half a number", "20355", False, (None, None, None)), ("not a US number", "+44 20 7946 0958", False, (None, None, None))):
        p, s = page(390); p.goto(base + PATH, wait_until="load"); ready(p); tel(p, num)
        if tick: p.check("#s1-text")
        fill(p, NAME, email); card(p); L = s["leads"]
        check(f"{name}: buyer reaches the card, the save is right", len(L) == 1 and (L[0].get("phone"), L[0].get("textOk"), L[0].get("textVersion")) == want and "555" not in p.url, {k: L[0].get(k) for k in ("phone", "textOk", "textVersion", "page")})
        if tick:
            p.click(".v2co-to button"); check("Edit: number and box are kept", shown(p) == "(203) 555-0147" and p.is_checked("#s1-text"))
            p.uncheck("#s1-text"); p.click("[data-step1] button"); p.wait_for_timeout(700); check("box cleared: new save without permission that replaces the first", len(L) == 2 and not L[1].get("textOk") and L[1]["replaces"] == L[0]["leadId"])
            p.click(".v2co-to button"); p.check("#s1-text"); tel(p, ""); gone = p.locator("#s1-text").count() == 0; tel(p, "2035550147"); check("number removed: the box goes, and comes back empty", gone and not p.is_checked("#s1-text"))
        s["cx"].close()
    p, s = page(390); p.goto(base + PATH, wait_until="load"); ready(p); tel(p, "20355"); p.click("#s1-first"); p.wait_for_timeout(150); check("half a number: a hint, not an error", "keep going without it" in p.inner_text("#s1-phone-hint")); s["cx"].close()
    p, s = page(390); p.goto(base + PATH, wait_until="load"); ready(p); p.click("#s1-phone"); p.keyboard.type("2035550147"); [p.keyboard.press("Backspace") for _ in range(20)]; check("backspace clears the whole number", shown(p) == "", shown(p)); s["cx"].close()
    p, s = page(390, (400, {"error": "email_invalid"})); p.goto(base + PATH, wait_until="load"); ready(p); fill(p, NAME, email); p.wait_for_selector("#s1-err")
    check("Worker refuses the email: shown on step 1", "email" in p.inner_text("#s1-err")); s["cx"].close()
    p, s = page(390); p.goto(base + PATH, wait_until="load"); ready(p); fill(p, NAME, "typo@" + email.split("@")[1]); card(p); p.click(".v2co-to button"); p.fill("#s1-email", email); p.click("[data-step1] button"); p.wait_for_timeout(800)
    check("corrected email: new save that replaces the first", len(s["leads"]) == 2 and s["leads"][1].get("replaces") == s["leads"][0]["leadId"] and email in p.inner_text(".v2co-to")); s["cx"].close()
    p, s = page(320); p.goto(base + PATH, wait_until="load"); ready(p); o1 = overflow(p); fill(p, NAME, email); card(p); check("320 wide: no overflow on either step", o1 <= 0 and overflow(p) <= 0); s["cx"].close()
    br.close()
(out / "results.json").write_text(json.dumps(res, indent=1))
n = sum(not r["ok"] for r in res); print(f"{len(res)} checks, {n} failed"); sys.exit(bool(n))
