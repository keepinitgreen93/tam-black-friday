/* Step 1 of the kit order form: first name and email, then on to the card.
   Uncontrolled inputs, so text typed before the page script is ready is kept. The form also has a real address: if the
   script is not running, a plain post still saves the details (never a GET, which would put the email in the URL). */
import { useEffect, useRef, useState } from "react";

import { PaymentStyles, paymentTheme } from "../../theme";
import { trackLeadOnce } from "./pixel";
import { CF_URL } from "./square";
import { cleanName, nameError, readStep1, saveStep1, startBotCheck, type BotCheck } from "./step1";

export type BuyerDetails = { firstName: string; email: string };
const WAIT_MS = 2500; // longest the buyer waits for the save before step 2 opens anyway
const EMAIL_ERR = "Please check your email address.";

export function StepOne({ start, onDone }: { start: BuyerDetails | null; onDone: (b: BuyerDetails) => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<{ field: "first_name" | "email"; text: string } | null>(null);
  const box = useRef<HTMLDivElement | null>(null);
  const bot = useRef<BotCheck | null>(null);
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
    const save = saveStep1(b.firstName, b.email, () => bot.current?.token() ?? Promise.resolve("")).then((r) => {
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
