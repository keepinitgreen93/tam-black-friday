/* Instant Authority Website and Funnel Kit: checkout v2 (modeled on the edit.ryancollinsvideo.com checkout step,
   TAM coral on TAM navy, styles in public/static/css/wfk-v2.css under "v2co").

   Payment is the SAME sealed Product Champ block the previous checkout used (PaymentCheckoutBlock, two step,
   phone required, address hidden), with the SAME selection key, bump, upsell path and thank-you fallback:
     paid  -> WFK.PATHS.UPSELL (/digital-cgo, the one click Business Growth Academy offer, handled by the block's upsellPath)
     no upsell takes over -> onSuccess -> WFK.PATHS.THANK_YOU after 1.5 s
   Only the page around the block changed. The old CheckoutPage stays in ../pages.tsx for rollback.

   Price: checkoutKit() in ../config.ts ($27 now, the $50 price from Dec 31, 2026 11:59:59 PM ET).
   Meta Pixel (off on the preview build): PageView, InitiateCheckout once the catalog resolves (value = the price charged) unless the sales page click already sent it, Purchase on
   success (value + currency, deduped by order id; the upsell and thank-you pages also send it if the block
   navigated before onSuccess ran). */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Check, Lock } from "lucide-react";

import {
  PaymentCheckoutBlock,
  isCheckoutReturn,
  listCatalogProducts,
} from "../../../integrations/payments";
import { IS_PREVIEW } from "../../preview";
import { PaymentStyles, paymentTheme } from "../../theme";
import { WFK, checkoutKit, kitPriceId, kitPriceRisesAtMs, salesPhase, salesPrice, type CheckoutKit } from "../config";
import { COPY } from "./copy";
import { correctedNow, syncServerClock } from "./clock";
import { startPixel, trackInitiateCheckoutOnce, trackKitPurchaseOnce, trackPurchaseOnce } from "./pixel";
import { captureBuyer } from "./buyer";
import { CF_ENABLED } from "./square";
import { SquareCheckout } from "./SquareCheckout";

const SELECTION_KEY = "vibe.checkout.selection.v1";
const BUMP_PRICE = 17;
const MAX_TIMEOUT = 2147483647;

type CatalogState = { ok: boolean; prices: Set<string> } | null;

const PREVIEW_CATALOG: ReadonlySet<string> = new Set([
  WFK.KIT_PRICE_EARLY_ID,
  WFK.KIT_PRICE_REGULAR_ID,
  WFK.BUMP_PRICE_ID,
]);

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

/** Current time on the server's clock, refreshed every 30 s and exactly at the $50 switch.
    The first render (server and hydration) uses the loader's server time, so both render the same price. */
function useNow(serverNow: number): number {
  syncServerClock(serverNow);
  const [now, setNow] = useState(serverNow);
  useEffect(() => {
    const tick = () => setNow(correctedNow());
    tick();
    const iv = window.setInterval(tick, 30000);
    const delay = kitPriceRisesAtMs() - correctedNow();
    const to = delay > 0 && delay < MAX_TIMEOUT ? window.setTimeout(tick, delay + 50) : undefined;
    return () => {
      window.clearInterval(iv);
      if (to) window.clearTimeout(to);
    };
  }, []);
  return now;
}

const two = (n: number) => String(n).padStart(2, "0");

function Countdown({ label }: { label: string }) {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setLeft(Math.max(0, kitPriceRisesAtMs() - correctedNow()));
    tick();
    const t = window.setInterval(tick, 1000);
    return () => window.clearInterval(t);
  }, []);
  if (left !== null && left <= 0) return null;
  const sec = left === null ? null : Math.floor(left / 1000);
  const units = COPY.sticky_bar.components.timer.units;
  const vals =
    sec === null
      ? ["--", "--", "--", "--"]
      : [
          two(Math.floor(sec / 86400)),
          two(Math.floor((sec % 86400) / 3600)),
          two(Math.floor((sec % 3600) / 60)),
          two(sec % 60),
        ];
  return (
    <div className="v2-timer v2co-timer" role="timer" aria-live="off">
      <span className="v2-timer__lbl">{label}</span>
      <span className="v2-timer__clock">
        {units.map((u, i) => (
          <span key={u} className="v2-timer__u">
            <b>{vals[i]}</b>
            <i>{u}</i>
          </span>
        ))}
      </span>
    </div>
  );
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
            every service you offer, so each place and each service you cover has a page written for
            it.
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

/** Kit price for a ConvertFUSE-Square checkout: $27, then $50 from Dec 31, 2026 11:59:59 PM ET (same rule as the Worker). */
function cfKit(now: number): CheckoutKit {
  const phase = salesPhase(now);
  return { phase, priceId: kitPriceId(phase === "late" ? "regular" : "early"), price: salesPrice(phase), fallback: false };
}

/** serverNow: the route loader's { now } (server time of this render). */
export function CheckoutPageV2({ serverNow }: { serverNow: number }) {
  const now = useNow(serverNow);
  const catalog = useCatalog();
  // Unknown or failed catalog = $50 not confirmed attached: checkoutKit() keeps selling and showing $27.
  // Preview builds never load the catalog; they price as if the live catalog's kit prices are attached
  // ($27 and $50 both are, read from the public /items catalog on 2026-12-12), so the preview shows both phases.
  // ConvertFUSE-Square: the price is the date rule only (the Worker charges the same rule and refuses a mismatch).
  const kit = CF_ENABLED ? cfKit(now) : checkoutKit(now, IS_PREVIEW ? PREVIEW_CATALOG : catalog?.ok ? catalog.prices : null);
  const late = kit.phase === "late";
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

  useEffect(() => {
    if (kit.fallback)
      console.warn(
        "Kit $50 price is not in this project's Payments catalog yet; selling the $27 price.",
      );
  }, [kit.fallback]);

  // Pixel: PageView on load. InitiateCheckout (unless the sales page buy click already sent it) waits for
  // the catalog, so its value is the price the block will actually charge.
  const icSent = useRef(false);
  useEffect(() => {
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

      <main className="v2co-wrap v2co-grid">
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
              <p className="v2co-prod__sub">Seven skills in one pack. Instant delivery.</p>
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

          <div className="v2co-lines">
            <p>
              <span>{R.title}</span>
              <b>{money(kit.price)}</b>
            </p>
            {useBump ? (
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
          {!late ? (
            <div className="v2co-deadline">
              <p>{R.after_price}</p>
              <Countdown label={R.timer_label} />
            </div>
          ) : null}
        </section>

        <section className="v2co-card v2co-pay" aria-label="Payment">
          <p className="v2co-paylbl">
            <Lock aria-hidden="true" size={15} strokeWidth={2.4} />
            Secure checkout
          </p>
          {bumpInCatalog || IS_PREVIEW ? <Bump checked={bump} onChange={setBump} /> : null}

          <div className="v2co-form">
            {CF_ENABLED ? (
              <SquareCheckout
                total={total}
                bump={useBump}
                onPaid={(r) => {
                  // Parked and re-sent on the next page with the same event id (the page navigates right away).
                  trackKitPurchaseOnce({ orderId: r.orderId, value: r.cents / 100, bump: r.bump });
                  window.location.assign(WFK.PATHS.UPSELL);
                }}
              />
            ) : IS_PREVIEW ? (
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

          <p className="v2co-fine">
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
