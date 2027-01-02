/* Instant Authority Website and Funnel Kit: checkout v2 (modeled on the edit.ryancollinsvideo.com checkout step,
   TAM coral on TAM navy, styles in public/static/css/wfk-v2.css under "v2co").

   ORDER FORM, two steps (Chris, 2027-01-02): step 1 is first name, email and an optional phone (StepOne.tsx), saved by the Worker so an
   unfinished order can be followed up; step 2 is the $17 add on, the order lines and the Square card (SquareCheckout.tsx).
   Going back to edit keeps step 2 mounted, so a typed card is not lost. The pixel events on this page did not move.

   Rollback state (CF_ENABLED off), one step: payment is the SAME sealed Product Champ block the previous checkout used (PaymentCheckoutBlock, two step,
   phone required, address hidden), with the SAME selection key, bump, upsell path and thank-you fallback:
     paid  -> WFK.PATHS.UPSELL (/digital-cgo, the one click Business Growth Academy offer, handled by the block's upsellPath)
     no upsell takes over -> onSuccess -> WFK.PATHS.THANK_YOU after 1.5 s
   Only the page around the block changed. The old CheckoutPage stays in ../pages.tsx for rollback.

   Price: KIT_PRICE in ../config.ts ($27, no date switch).
   Meta Pixel (off on the preview build): PageView, InitiateCheckout once the catalog resolves (value = the price charged) unless the sales page click already sent it, Purchase on
   success (value + currency, deduped by order id; the upsell and thank-you pages also send it if the block
   navigated before onSuccess ran). */
import { Fragment, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Check, Lock } from "lucide-react";

import {
  PaymentCheckoutBlock,
  isCheckoutReturn,
  listCatalogProducts,
} from "../../../integrations/payments";
import { IS_PREVIEW } from "../../preview";
import { PaymentStyles, paymentTheme } from "../../theme";
import { KIT_PRICE, WFK } from "../config";
import { captureAttribution } from "./attribution";
import { COPY } from "./copy";
import { startPixel, trackInitiateCheckoutOnce, trackKitPurchaseOnce, trackPurchaseOnce } from "./pixel";
import { captureBuyer } from "./buyer";
import { CF_ENABLED, cfConfig, loadSquareSdk } from "./square";
import { SquareCheckout } from "./SquareCheckout";
import { readStep1 } from "./step1";
import { StepOne, type BuyerDetails } from "./StepOne";

const SELECTION_KEY = "vibe.checkout.selection.v1";
const BUMP_PRICE = 17;

type CatalogState = { ok: boolean; prices: Set<string> } | null;

function useCatalog(): CatalogState {
  const [state, setState] = useState<CatalogState>(null);
  useEffect(() => {
    if (IS_PREVIEW || CF_ENABLED) return; // ConvertFUSE-Square prices on the Worker, not the HighLevel catalog
    let live = true;
    listCatalogProducts({ limit: 100 })
      .then((page) => {
        const prices = new Set<string>();
        for (const p of page.products ?? []) for (const pr of p.prices ?? []) prices.add(pr.id);
        if (live) setState({ ok: true, prices });
      })
      .catch(() => live && setState({ ok: false, prices: new Set() }));
    return () => {
      live = false;
    };
  }, []);
  return state;
}

function Bump({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className={`v2co-bump${checked ? " is-on" : ""}`}>
      <span className="v2co-bump__head">Optional add on</span>
      <span className="v2co-bump__row">
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="v2co-bump__txt">
          <strong>Yes, add Local Pages to my order for just $17.</strong>
          <span>
            Maximize your local pages. Your agent builds a real page for every town you serve and
            every service you offer, so you can meet people with a page made for their town.
          </span>
          <em>One time. Instant delivery. All sales final.</em>
        </span>
        <img
          className="v2co-bump__img"
          src="/static/wfk/v2/wfk-bump-768.webp"
          alt="A local town page on a laptop and a phone"
          width={768}
          height={512}
          loading="lazy"
          decoding="async"
        />
      </span>
    </label>
  );
}

const money = (n: number) => `$${n}`;

/* An email may wrap only before the @ (or a . + _ in the name part), never in the middle of a word. */
function EmailText({ email }: { email: string }) {
  const at = email.lastIndexOf("@");
  const parts = [...email.slice(0, at).split(/(?=[.+_])/), email.slice(at)];
  return (
    <b className="v2co-to__mail">
      {parts.map((t, i) => (
        <Fragment key={i}>
          {i ? <wbr /> : null}
          {t}
        </Fragment>
      ))}
    </b>
  );
}

function Steps({ step }: { step: 1 | 2 }) {
  return (
    <ol className="v2co-steps" aria-label="Order form steps">
      {["Your details", "Payment"].map((label, i) => {
        const n = i + 1;
        return (
          <li key={label} className={n < step ? "is-done" : n === step ? "is-on" : ""} aria-current={n === step ? "step" : undefined}>
            <span>{n < step ? <Check aria-label="Done" size={16} strokeWidth={3} /> : n}</span>
            {label}
          </li>
        );
      })}
    </ol>
  );
}

function OrderLines({ kit, bump, total }: { kit: number; bump: boolean; total: number }) {
  return (
    <>
      <div className="v2co-lines">
        <p>
          <span>{COPY.everything_you_get.components.recap_card.title}</span>
          <b>{money(kit)}</b>
        </p>
        {bump ? (
          <p>
            <span>Local Pages add on</span>
            <b>{money(BUMP_PRICE)}</b>
          </p>
        ) : null}
      </div>
      <p className="v2co-total">
        <span>Total today</span>
        <b>{money(total)}</b>
      </p>
    </>
  );
}

export function CheckoutPageV2() {
  const catalog = useCatalog();
  // One price, no date switch. The ConvertFUSE-Square Worker charges the same amount and refuses a mismatch.
  const kit = { priceId: WFK.KIT_PRICE_EARLY_ID, price: KIT_PRICE };
  const [bump, setBump] = useState(false);
  const [isReturn] = useState(() => (typeof window === "undefined" ? false : isCheckoutReturn()));
  const bumpInCatalog = !catalog?.ok || catalog.prices.has(WFK.BUMP_PRICE_ID);
  const useBump = bump && bumpInCatalog;
  const total = kit.price + (useBump ? BUMP_PRICE : 0);
  const missing = !IS_PREVIEW && catalog?.ok && !catalog.prices.has(kit.priceId);

  // Same selection the sealed block has always read: kit price (+ bump), quantity 1.
  useLayoutEffect(() => {
    if (IS_PREVIEW || isReturn) return;
    const items = [
      { priceId: kit.priceId, quantity: 1 },
      ...(useBump ? [{ priceId: WFK.BUMP_PRICE_ID, quantity: 1 }] : []),
    ];
    try {
      localStorage.setItem(SELECTION_KEY, JSON.stringify({ items }));
    } catch {
      /* storage refused: the block reports an empty cart */
    }
  }, [kit.priceId, useBump, isReturn]);

  // Pixel: PageView on load. InitiateCheckout (unless the sales page buy click already sent it) waits for
  // the catalog, so its value is the price the block will actually charge.
  const icSent = useRef(false);
  useEffect(() => {
    captureAttribution(); // an ad can link straight to the checkout
    startPixel();
  }, []);
  useEffect(() => {
    if ((catalog === null && !CF_ENABLED) || icSent.current || isReturn) return;
    icSent.current = true;
    trackInitiateCheckoutOnce(kit.price);
  }, [catalog, kit.price, isReturn]);

  // Name, email and phone typed into the sealed form, kept in this tab to prefill the Accelerator form (./buyer.ts).
  const formHost = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = formHost.current;
    if (IS_PREVIEW || !el) return;
    return captureBuyer(el);
  }, [catalog]);

  // The two step form. The server always renders step 1; a reload in the same tab goes back to where the buyer was.
  const [step, setStep] = useState<1 | 2>(CF_ENABLED ? 1 : 2);
  const [buyer, setBuyer] = useState<BuyerDetails | null>(null);
  const stepHead = useRef<HTMLHeadingElement | null>(null);
  useEffect(() => {
    if (!CF_ENABLED) return;
    const s = readStep1();
    if (s) {
      setBuyer({ firstName: s.firstName, email: s.email });
      setStep(2);
    }
    // Same early load as before, so the card field is ready when step 2 opens. SquareCheckout reports any failure.
    cfConfig()
      .then((c) => loadSquareSdk(c.mode))
      .catch(() => {});
  }, []);
  const goTo = (s: 1 | 2) => {
    setStep(s);
    window.setTimeout(() => {
      stepHead.current?.focus({ preventScroll: true });
      stepHead.current?.closest("section")?.scrollIntoView({ block: "start" });
    }, 0);
  };

  const R = COPY.everything_you_get.components.recap_card;
  const micro = COPY.hero.components.offer_card.micro_lines;

  return (
    <div className="v2 v2co" id="main">
      <header className="v2co-top">
        <div className="v2co-wrap v2co-top__in">
          <a className="v2co-logo" href={WFK.PATHS.SALES}>
            <img
              src="/static/img/tam-logo-white.png"
              alt="Truly Authentic Marketing"
              width={430}
              height={220}
            />
          </a>
          <ol className="v2co-trail" aria-label="Your order steps">
            <li className="is-on" aria-current="step">
              checkout
            </li>
            <li>one click offer</li>
            <li>your download</li>
          </ol>
        </div>
      </header>

      <main className={`v2co-wrap v2co-grid${CF_ENABLED ? " v2co-grid--steps" : ""}`}>
        <section className="v2co-card v2co-order" aria-labelledby="v2co-order-h">
          <p className="v2co-eyebrow">Instant Authority Kit</p>
          <h1 className="v2co-h1" id="v2co-order-h">
            Your order
          </h1>

          <div className="v2co-prod">
            <img
              className="v2co-prod__img"
              src="/static/wfk/v2/wfk-bundle-768.webp"
              alt="The Instant Authority Kit: a website, a workshop funnel, a quiz funnel and a product funnel"
              width={768}
              height={512}
              fetchPriority="high"
            />
            <div className="v2co-prod__txt">
              <p className="v2co-prod__name">{R.title}</p>
              <p className="v2co-prod__sub">Your website, three funnels, and the lessons to build them.</p>
            </div>
            <p className="v2co-prod__price">
              <span className="v2co-chip">{money(kit.price)}</span>
              <small>one time</small>
            </p>
          </div>

          <hr className="v2co-rule" />

          <h2 className="v2co-h2">What's included</h2>
          <ul className="v2co-checks">
            <li>
              <Check aria-hidden="true" size={14} strokeWidth={3} />
              <span>
                <b>Instant delivery.</b> Delivered the moment you pay.
              </span>
            </li>
            <li>
              <Check aria-hidden="true" size={14} strokeWidth={3} />
              <span>
                <b>One payment.</b> No subscription.
              </span>
            </li>
            <li>
              <Check aria-hidden="true" size={14} strokeWidth={3} />
              <span>
                <b>{micro[1]}</b>
              </span>
            </li>
          </ul>
          <ol className="v2co-pack">
            {R.items.map((x, i) => (
              <li key={x}>
                <span aria-hidden="true">{i + 1}</span>
                {x}
              </li>
            ))}
          </ol>

          <hr className="v2co-rule" />

          <OrderLines kit={kit.price} bump={useBump} total={total} />
        </section>

        <section className="v2co-card v2co-pay" aria-label="Payment">
          <p className="v2co-paylbl">
            <Lock aria-hidden="true" size={15} strokeWidth={2.4} />
            Secure checkout
          </p>
          {CF_ENABLED ? <Steps step={step} /> : null}
          {CF_ENABLED && step === 1 ? (
            <>
              <h2 className="v2co-steph" ref={stepHead} tabIndex={-1}>
                Where should we send your kit?
              </h2>
              <p className="v2co-stepsub">
                {R.title}, <b>{money(kit.price)}</b> one time.
              </p>
              <StepOne
                start={buyer}
                onDone={(b) => {
                  setBuyer(b);
                  goTo(2);
                }}
              />
            </>
          ) : null}
          {CF_ENABLED && buyer ? (
            <div hidden={step !== 2}>
              <h2 className="v2co-steph" ref={step === 2 ? stepHead : undefined} tabIndex={-1}>
                Finish your order
              </h2>
              <p className="v2co-to">
                <span>
                  Sending to <b>{buyer.firstName}</b>
                </span>
                <EmailText email={buyer.email} />
                <button type="button" onClick={() => goTo(1)}>
                  Edit<span className="v2co-sr"> your details</span>
                </button>
              </p>
              <p className="v2-needs v2-needs--co">{COPY.hero.needs}</p>
              <Bump checked={bump} onChange={setBump} />
              <div className="v2co-mini">
                <OrderLines kit={kit.price} bump={useBump} total={total} />
              </div>
              <div className="v2co-form">
                <SquareCheckout
                  buyer={buyer}
                  total={total}
                  bump={useBump}
                  onPaid={(r) => {
                    // Parked and re-sent on the next page with the same event id (the page navigates right away).
                    trackKitPurchaseOnce({ orderId: r.orderId, value: r.cents / 100, bump: r.bump });
                    window.location.assign(WFK.PATHS.UPSELL);
                  }}
                />
              </div>
            </div>
          ) : null}
          <p className="v2-needs v2-needs--co" hidden={CF_ENABLED && step === 2}>{COPY.hero.needs}</p>
          {!CF_ENABLED && (bumpInCatalog || IS_PREVIEW) ? <Bump checked={bump} onChange={setBump} /> : null}

          <div className="v2co-form" hidden={CF_ENABLED}>
            {CF_ENABLED ? null : IS_PREVIEW ? (
              <p className="v2co-note">
                <strong>Preview build.</strong> The order form is not connected on this preview
                page, so no payment can be taken here.
              </p>
            ) : missing ? (
              <p className="v2co-note" data-setup-needed="kit">
                <strong>Setup needed.</strong> Add the kit products to this project in More, then
                Payments (IDs are in <code>src/funnel/wfk/config.ts</code>).
              </p>
            ) : catalog ? (
              <div className="tam-checkout tam-checkout--form" style={paymentTheme} ref={formHost}>
                <PaymentStyles />
                <PaymentCheckoutBlock
                  key={`${kit.priceId}:${useBump}`}
                  layout="two-step"
                  fields={{ phone: "required", address: "hidden" }}
                  upsellPath={WFK.PATHS.UPSELL}
                  onSuccess={(order) => {
                    trackPurchaseOnce(order);
                    window.setTimeout(() => window.location.assign(WFK.PATHS.THANK_YOU), 1500);
                  }}
                />
              </div>
            ) : (
              <p className="v2co-loading">Loading your order...</p>
            )}
          </div>

          <p className="v2co-fine" hidden={step !== 2}>
            All sales final. You get every skill and the Start Here guide the moment you pay.
          </p>
          <p className="v2co-trust">
            <Lock aria-hidden="true" size={12} strokeWidth={2.4} />
            <span>Secure payment</span>
            <span aria-hidden="true">·</span>
            <a
              href="https://trulyauthenticmarketing.com/terms-of-service"
              target="_blank"
              rel="noopener"
            >
              Terms
            </a>
            <span aria-hidden="true">·</span>
            <a
              href="https://trulyauthenticmarketing.com/privacy-policy"
              target="_blank"
              rel="noopener"
            >
              Privacy
            </a>
          </p>
        </section>
      </main>

      <footer className="v2co-foot">
        <p>Truly Authentic Marketing, Bethel, Connecticut.</p>
        {IS_PREVIEW ? (
          <p className="v2-foot__preview">{CF_ENABLED ? "Preview build. Square SANDBOX payments only: test cards, no real charge." : "Preview build. No payment is connected."}</p>
        ) : null}
      </footer>
    </div>
  );
}
