/* Step 1 of the kit order form: first name, email and an optional phone number, then on to the card.
   The phone never stops the buyer: a number that is not complete is left out of the save. The permission box shows only
   when the number is complete, starts empty, and empties again when the number is removed.
   Uncontrolled inputs, so text typed before the page script is ready is kept. The form also has a real address: if the
   script is not running, a plain post still saves the details (never a GET, which would put the email in the URL). */
import { useEffect, useRef, useState } from "react";

import { PaymentStyles, paymentTheme } from "../../theme";
import { trackLeadOnce } from "./pixel";
import { CF_URL } from "./square";
import { cleanName, nameError, readStep1, saveStep1, startBotCheck, type BotCheck } from "./step1";
import { PRIVACY_URL, TERMS_URL, TEXT_BEFORE_LINKS, cleanPhone, formatPhone, hidePhone, readPhone, writePhone } from "./text-consent";

export type BuyerDetails = { firstName: string; email: string };
const WAIT_MS = 2500; // longest the buyer waits for the save before step 2 opens anyway
const EMAIL_ERR = "Please check your email address.";

export function StepOne({ start, onDone }: { start: BuyerDetails | null; onDone: (b: BuyerDetails) => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<{ field: "first_name" | "email"; text: string } | null>(null);
  const box = useRef<HTMLDivElement | null>(null);
  const bot = useRef<BotCheck | null>(null);
  const tel = useRef<HTMLInputElement | null>(null);
  const [live, setLive] = useState(false); // the script is running: the phone field loses its name, see hidePhone
  const [askText, setAskText] = useState(false);
  const [textOk, setTextOk] = useState(false);
  const [phoneHint, setPhoneHint] = useState(false);
  const phoneChanged = (el: HTMLInputElement) => {
    // Format only while typing at the end, so editing in the middle never moves the cursor.
    const v = readPhone(el);
    if (el.selectionStart === v.length && !/[\s()-]$/.test(v)) writePhone(el, formatPhone(v));
    const good = Boolean(cleanPhone(v));
    if (good) setPhoneHint(false);
    setAskText(good);
    if (!v.trim()) setTextOk(false);
  };
  const phoneLeft = (el: HTMLInputElement) => {
    const v = formatPhone(readPhone(el));
    writePhone(el, v);
    setPhoneHint(Boolean(v.trim()) && !cleanPhone(v));
  };
  // Text typed before the page script was ready, or the number from before the buyer pressed Edit.
  useEffect(() => {
    const el = tel.current;
    if (!el) return;
    setLive(true);
    hidePhone(el); // before the pixel starts: this effect runs before the page's
    const s = readStep1();
    const v = formatPhone(readPhone(el) || s?.phone || "");
    writePhone(el, v);
    if (cleanPhone(v)) {
      setAskText(true);
      setTextOk(s?.textOk === true && s.phone === cleanPhone(v));
    }
  }, []);
  useEffect(() => {
    if (!box.current) return;
    const b = (bot.current = startBotCheck(box.current));
    return () => b.stop();
  }, []);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    const value = (n: string) => (form.elements.namedItem(n) as HTMLInputElement).value.trim();
    const fail = (field: "first_name" | "email", text: string) => {
      setErr({ field, text });
      setBusy(false);
      (form.elements.namedItem(field) as HTMLInputElement).focus();
    };
    const b = { firstName: cleanName(value("first_name")), email: value("email").toLowerCase() };
    const badName = nameError(b.firstName);
    if (badName) return fail("first_name", badName);
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(b.email)) return fail("email", EMAIL_ERR);
    setErr(null);
    setBusy(true);
    const phone = tel.current ? cleanPhone(readPhone(tel.current)) : "";
    const save = saveStep1({ ...b, phone, textOk: Boolean(phone) && textOk }, () => bot.current?.token() ?? Promise.resolve("")).then((r) => {
      if (r === "saved") trackLeadOnce(readStep1()?.leadId ?? "");
      return r;
    });
    const r = await Promise.race([save, new Promise<"slow">((ok) => window.setTimeout(() => ok("slow"), WAIT_MS))]);
    if (r === "name_invalid") return fail("first_name", "Please check your first name.");
    if (r === "email_invalid") return fail("email", EMAIL_ERR);
    onDone(b); // saved, still saving, or not saved: the buyer can always pay
  };

  const aria = (field: string) => (err?.field === field ? { "aria-invalid": true, "aria-describedby": "s1-err" } : {});
  return (
    <form className="tam-checkout tam-checkout--form" style={paymentTheme} action={`${CF_URL}/v1/lead`} method="post" onSubmit={submit} noValidate data-step1>
      <PaymentStyles />
      <input type="hidden" name="funnel" value="wfk" />
      <div className="v2co-trap" aria-hidden="true">
        <label htmlFor="s1-company">Leave this empty</label>
        <input id="s1-company" name="company_url" tabIndex={-1} autoComplete="off" />
      </div>
      <div className="ghl-payment-checkout__section">
        <div className="ghl-payment-checkout__field">
          <label htmlFor="s1-first">First name</label>
          <input id="s1-first" name="first_name" className="ghl-payment-checkout__input" required maxLength={60} autoComplete="given-name" autoCapitalize="words" defaultValue={start?.firstName} {...aria("first_name")} />
        </div>
        <div className="ghl-payment-checkout__field">
          <label htmlFor="s1-email">Email</label>
          <input id="s1-email" name="email" type="email" inputMode="email" className="ghl-payment-checkout__input" required maxLength={254} autoComplete="email" autoCapitalize="none" spellCheck={false} defaultValue={start?.email} {...aria("email")} />
        </div>
        <div className="ghl-payment-checkout__field">
          <label htmlFor="s1-phone">
            Best number to reach you <span className="v2co-opt">(optional)</span>
          </label>
          <input id="s1-phone" name={live ? undefined : "phone"} type="tel" inputMode="tel" className="ghl-payment-checkout__input" maxLength={24} autoComplete="tel" ref={tel} onInput={(e) => phoneChanged(e.currentTarget)} onBlur={(e) => phoneLeft(e.currentTarget)} aria-describedby={phoneHint ? "s1-phone-hint" : undefined} />
          {phoneHint ? (
            <p className="v2co-hint" id="s1-phone-hint" role="status">
              That does not look like a full US number. Fix it, or keep going without it.
            </p>
          ) : null}
        </div>
        {askText ? (
          <div className="v2co-consent">
            <input id="s1-text" type="checkbox" checked={textOk} onChange={(e) => setTextOk(e.target.checked)} />
            <label htmlFor="s1-text">
              {TEXT_BEFORE_LINKS}
              <a href={TERMS_URL} target="_blank" rel="noopener">Terms</a> and <a href={PRIVACY_URL} target="_blank" rel="noopener">Privacy Policy</a>.
            </label>
          </div>
        ) : null}
      </div>
      {err ? (
        <p className="club-err" id="s1-err" role="alert">
          {err.text}
        </p>
      ) : null}
      <div className="v2co-human" ref={box} />
      <button type="submit" className="ghl-payment-checkout__btn" aria-busy={busy || undefined} aria-disabled={busy || undefined}>
        {busy ? "One moment..." : "Continue To Payment"}
      </button>
      <p className="v2co-under">We will email you about your order. Unsubscribe anytime.</p>
    </form>
  );
}
