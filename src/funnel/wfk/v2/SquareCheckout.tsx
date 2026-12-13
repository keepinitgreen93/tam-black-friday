/* Kit checkout payment form for ConvertFUSE-Square (replaces the sealed PaymentCheckoutBlock when CF_ENABLED).
   Same fields as before (name, email, phone required, no address), same styles (the .tam-checkout--form theme the sealed
   block used), plus the Square Web Payments SDK card field. The card is entered here ONCE. */
import { useEffect, useRef, useState } from "react";

import { PaymentStyles, paymentTheme } from "../../theme";
import { writeBuyer } from "./buyer";
import { WFK } from "../config";
import { CfError, cfCheckout, cfConfig, checkoutId, clearCheckoutId, loadSquareSdk, readCfSession, writeCfSession } from "./square";

type SqCard = { attach: (sel: string) => Promise<void>; tokenize: (v?: unknown) => Promise<{ status: string; token?: string; errors?: { message: string }[] }>; destroy: () => Promise<void> };

export function SquareCheckout({ total, bump, onPaid }: { total: number; bump: boolean; onPaid: (r: { orderId: string; cents: number; bump: boolean }) => void }) {
  const card = useRef<SqCard | null>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [f, setF] = useState({ name: "", email: "", phone: "" });

  useEffect(() => {
    checkoutId(); // one checkout id for this page, kept in sessionStorage: a retry reuses it, so it cannot charge twice
    let live = true;
    (async () => {
      try {
        const cfg = await cfConfig();
        await loadSquareSdk(cfg.mode);
        const Sq = (window as unknown as { Square: { payments: (a: string, l: string) => Promise<{ card: (o?: unknown) => Promise<SqCard> }> } }).Square;
        const payments = await Sq.payments(cfg.applicationId, cfg.locationId);
        const c = await payments.card({
          style: {
            ".input-container": { borderColor: "#8E97B0", borderRadius: "6px" },
            ".input-container.is-focus": { borderColor: "#4338CA" },
            ".input-container.is-error": { borderColor: "#D14343" },
            input: { color: "#17153B", fontSize: "16px" },
            "input::placeholder": { color: "#8E97B0" },
          },
        });
        await c.attach("#cf-card");
        if (!live) return void c.destroy();
        card.current = c;
        setReady(true);
      } catch (e) {
        if (live) setErr((e as Error).message || "The card field could not load.");
      }
    })();
    return () => {
      live = false;
      card.current?.destroy().catch(() => {});
      card.current = null;
    };
  }, []);

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF((p) => ({ ...p, [k]: e.target.value }));

  const pay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || !card.current) return;
    setErr("");
    setBusy(true);
    try {
      // Buyer verification (3DS / SCA) runs inside tokenize when the card needs it; the token then carries the result.
      const [givenName, ...rest] = f.name.trim().split(/\s+/);
      const t = await card.current.tokenize({
        amount: total.toFixed(2),
        currencyCode: "USD",
        intent: "CHARGE_AND_STORE",
        customerInitiated: true,
        sellerKeyedIn: false,
        billingContact: { givenName, familyName: rest.join(" ") || undefined, email: f.email.trim(), phone: f.phone.trim() || undefined },
      });
      if (t.status !== "OK" || !t.token) throw new Error(t.errors?.[0]?.message || "Please check your card details.");
      writeBuyer({ fullName: f.name.trim(), email: f.email.trim(), phone: f.phone.trim() });
      const r = await cfCheckout({ email: f.email.trim(), name: f.name.trim(), phone: f.phone.trim(), sourceId: t.token, bump, expectedCents: Math.round(total * 100) });
      writeCfSession({ orderId: r.orderId, session: r.session });
      onPaid({ orderId: r.orderId, cents: r.cents, bump });
    } catch (x) {
      setErr((x as Error).message);
      if (x instanceof CfError && x.code === "checkout_used") {
        // This checkout id was already paid (a lost response, then a different email). Never ask to pay again: move on.
        clearCheckoutId();
        window.setTimeout(() => window.location.assign(readCfSession() ? WFK.PATHS.UPSELL : WFK.PATHS.THANK_YOU), 2500);
        return; // keep the button disabled
      }
      setBusy(false);
    }
  };

  return (
    <form className="tam-checkout tam-checkout--form" style={paymentTheme} onSubmit={pay} data-cf-checkout>
      <PaymentStyles />
      <div className="ghl-payment-checkout__section">
        <div className="ghl-payment-checkout__field">
          <label htmlFor="cf-fullName">Full name</label>
          <input id="cf-fullName" className="ghl-payment-checkout__input" required autoComplete="name" value={f.name} onChange={set("name")} />
        </div>
        <div className="ghl-payment-checkout__field">
          <label htmlFor="cf-email">Email</label>
          <input id="cf-email" type="email" className="ghl-payment-checkout__input" required autoComplete="email" value={f.email} onChange={set("email")} />
        </div>
        <div className="ghl-payment-checkout__field">
          <label htmlFor="cf-phone">Phone</label>
          <input id="cf-phone" type="tel" className="ghl-payment-checkout__input" required autoComplete="tel" value={f.phone} onChange={set("phone")} />
        </div>
        <div className="ghl-payment-checkout__field">
          <label htmlFor="cf-card">Card</label>
          <div id="cf-card" style={{ minHeight: 90 }} />
        </div>
        <p className="fine" data-cf-consent>
          Your card is saved securely with Square for this order, so any offer you accept on the next pages is one click with no retyping.
        </p>
      </div>
      {err ? (
        <p className="club-err" role="alert">
          {err}
        </p>
      ) : null}
      <button type="submit" className="ghl-payment-checkout__btn" disabled={busy || !ready} aria-busy={busy || undefined} data-cf-pay>
        {busy ? "Processing..." : `Pay $${total.toFixed(total % 1 ? 2 : 0)}`}
      </button>
    </form>
  );
}
