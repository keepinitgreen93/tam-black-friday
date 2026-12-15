/* 2027 Growth Accelerator: the kit funnel step after the Business Growth Academy (/growth-accelerator).
   Kit v2 look (Inter Tight, coral on TAM navy; reuses the "club" styles in wfk-v2.css plus the "ga" section).
   Copy: ./accelerator-copy.ts. $997 pay in full or 3 monthly payments of $347 (IDs: GA_* in ../config.ts).

   HOW THE CHARGE WORKS (branch accelerator-step, 2026-12-12)
   The kit checkout leaves ONE one click token per order (sessionStorage "vibe.checkout.upsell.v1"). The hosted
   script deletes it when an upsell block accepts or declines and never issues a new one, so:
   - Academy DECLINED (the Academy page now leaves the unspent token in place): ONE CLICK. A hidden sealed
     PaymentUpsellBlock on the chosen price, driven by our coral button, exactly like the Academy page.
   - Academy BOUGHT (token spent), token expired, or no token at all: CARD FORM. The sealed PaymentCheckoutBlock on
     the chosen price, name and email prefilled from the kit checkout (./buyer.ts), one page, no phone or address.
   If the one click block reports the offer unavailable, or fails, the page falls back to the card form.

   FLOW (2026-12-15: video on the offer, plan moved to its own downsell view)
   - Offer view: headline, video (iak-upsell-accelerator), the $997 button. No plan choice here any more.
   - "No thanks, I'll pass on the Accelerator" -> the SPLIT PAY DOWNSELL view on this page (same pattern as the Academy
     $48.50 downsell: no navigation, the same one click token): headline, video (iak-downsell-accelerator), the 3 x $347
     plan and its button. Same charge code as before (plan "plan": GA_PLAN_PRICE_ID, ConvertFUSE offer accelerator-split).
   - Yes (either view) -> the kit thank-you page (one click: the block's nextPath; form: onSuccess).
   - "No thanks" on the downsell -> the Foundation bridge on this page ("Want us to build the whole thing?")
     -> "Apply" goes to /foundation, "No thanks, take me to my kit" goes to the kit thank-you page.
     The sealed block and the card form mount only in the view on screen; a decline is disabled while a charge runs.
   - Direct visit with no kit order: the page still works on the card form.

   KIT ORDER KEPT SAFE
   A card form payment overwrites the stored order summary with the Accelerator order. The kit order is copied to
   KIT_SNAPSHOT on load and put back before the thank-you page, so the thank-you page keeps the kit order (Local
   Pages download for bump buyers) and never fires a kit Purchase for the Accelerator order.

   PIXEL (off on the preview build): PageView, the kit Purchase backstop and the parked Academy Purchase on load
   (each deduped), and on a successful Accelerator charge a Purchase of 997 or 347 USD with event id
   purchase-<kitOrderId>-ga, parked until the thank-you page confirms it (./pixel.ts). */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Check } from "lucide-react";

import {
  PaymentCheckoutBlock,
  PaymentUpsellBlock,
  isCheckoutReturn,
  listCatalogProducts,
  readCheckoutOrder,
  type CheckoutOrder,
} from "../../../integrations/payments";
import { IS_PREVIEW } from "../../preview";
import { CF_ENABLED, cfUpsell, readCfSession } from "./square";
import { PaymentStyles, paymentTheme } from "../../theme";
import { GA_PLAN_PRICE_ID, GA_PLAN_VALUE, GA_PRICE_ID, GA_VALUE, WFK } from "../config";
import { GA_COPY as C } from "./accelerator-copy";
import { prefillBuyer } from "./buyer";
import { KitVideo } from "./KitVideo";
import { TmQuote } from "./testimonial";
import { flushClubPurchase, flushKitPurchase, startPixel, trackGaPurchaseOnce, trackPurchaseOnce } from "./pixel";

const UPSELL_TOKEN_KEY = "vibe.checkout.upsell.v1"; // the hosted script's one click token
const ORDER_SUMMARY_KEY = "vibe.checkout.order-summary.v1"; // the hosted script's paid order (readCheckoutOrder)
const SELECTION_KEY = "vibe.checkout.selection.v1"; // what the sealed card form sells
const KIT_SNAPSHOT = "tam.wfk.ga.kitorder.v1"; // our copy of the kit order summary
const STATE_KEY = "tam.wfk.ga.state.v1"; // mode + plan, kept across a bank (3DS) redirect
export const FUNNEL_MARK = "tam.wfk.funnel.v1"; // tells /foundation the buyer came from the kit funnel
const CATALOG_TIMEOUT_MS = 8000;

type Plan = "full" | "plan";
type Mode = "oneclick" | "form";
type Ref = { productId: string; priceId: string };
type Resolved = { full: Ref | false; plan: Ref | false } | null;

const priceOf = (p: Plan) => (p === "full" ? GA_PRICE_ID : GA_PLAN_PRICE_ID);
const valueOf = (p: Plan) => (p === "full" ? GA_VALUE : GA_PLAN_VALUE);

/* ---------- storage helpers ---------- */

function ss(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.sessionStorage;
  } catch {
    return null;
  }
}
const ssGet = (k: string) => {
  try {
    return ss()?.getItem(k) ?? null;
  } catch {
    return null;
  }
};
const ssSet = (k: string, v: string | null) => {
  try {
    if (v === null) ss()?.removeItem(k);
    else ss()?.setItem(k, v);
  } catch {
    /* ignore */
  }
};

const isGaOrder = (o: CheckoutOrder | null) =>
  Boolean(o?.lines.some((l) => l.priceId === GA_PRICE_ID || l.priceId === GA_PLAN_PRICE_ID));

/** Keep a copy of the kit order (once). Returns the kit order id, or "" when there is no kit order. */
function snapshotKitOrder(): string {
  if (!ssGet(KIT_SNAPSHOT)) {
    const order = readCheckoutOrder();
    const raw = ssGet(ORDER_SUMMARY_KEY);
    if (order && raw && !isGaOrder(order)) ssSet(KIT_SNAPSHOT, raw);
  }
  try {
    const snap = JSON.parse(ssGet(KIT_SNAPSHOT) ?? "null") as { orderId?: unknown } | null;
    return typeof snap?.orderId === "string" ? snap.orderId : "";
  } catch {
    return "";
  }
}

/** Put the kit order back where the thank-you page reads it. */
function restoreKitOrder() {
  const snap = ssGet(KIT_SNAPSHOT);
  if (snap) ssSet(ORDER_SUMMARY_KEY, snap);
}

function readState(): { mode: Mode; plan: Plan } | null {
  try {
    const v = JSON.parse(ssGet(STATE_KEY) ?? "null") as { mode?: unknown; plan?: unknown } | null;
    if (!v) return null;
    return {
      mode: v.mode === "form" ? "form" : "oneclick",
      plan: v.plan === "plan" ? "plan" : "full",
    };
  } catch {
    return null;
  }
}
const storeState = (s: { mode: Mode; plan: Plan } | null) =>
  ssSet(STATE_KEY, s ? JSON.stringify(s) : null);

const hasToken = () => Boolean(ssGet(UPSELL_TOKEN_KEY));

function previewMode(): Mode {
  if (typeof window === "undefined") return "oneclick";
  return new URLSearchParams(window.location.search).get("mode") === "form" ? "form" : "oneclick";
}

/* ---------- catalog ---------- */

function useGaCatalog(): Resolved {
  const [state, setState] = useState<Resolved>(null);
  useEffect(() => {
    if (IS_PREVIEW) {
      setState({
        full: { productId: "preview", priceId: "preview" },
        plan: { productId: "preview", priceId: "preview" },
      });
      return;
    }
    let live = true;
    const find = (prods: { id: string; prices?: { id: string }[] }[], priceId: string): Ref | false => {
      for (const p of prods)
        if ((p.prices ?? []).some((x) => x.id === priceId)) return { productId: p.id, priceId };
      return false;
    };
    const timer = window.setTimeout(() => {
      if (!live) return;
      live = false;
      console.info("Payments catalog did not answer in time; showing the continue link.");
      setState({ full: false, plan: false });
    }, CATALOG_TIMEOUT_MS);
    listCatalogProducts({ limit: 100 })
      .then((page) => {
        const prods = page.products ?? [];
        if (live) setState({ full: find(prods, GA_PRICE_ID), plan: find(prods, GA_PLAN_PRICE_ID) });
      })
      .catch(() => live && setState({ full: false, plan: false }))
      .finally(() => window.clearTimeout(timer));
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, []);
  return state;
}

/* ---------- the sealed one click block, driven from our buttons (same as the Academy page) ---------- */

type BlockState = {
  status: "loading" | "offer" | "unavailable" | "done";
  ready: boolean;
  busy: boolean;
  error: string;
  needsPayment: boolean;
};
const INITIAL: BlockState = { status: "loading", ready: false, busy: false, error: "", needsPayment: false };
const SEL = {
  accept:
    ".ghl-payment-checkout__offer-actions .ghl-payment-checkout__btn:not(.ghl-payment-checkout__btn--secondary)",
  offer: ".ghl-payment-checkout__offer",
  empty: ".ghl-payment-checkout__empty",
  done: ".ghl-payment-checkout__success",
  error: ".ghl-payment-checkout__error",
  payment: ".ghl-payment-checkout__payment",
};

function useOneClick(plan: Plan, enabled: boolean, kitOrderId: string) {
  const host = useRef<HTMLDivElement | null>(null);
  const [state, setState] = useState<BlockState>(INITIAL);
  const lastAccept = useRef(false);
  const fired = useRef(false);

  useEffect(() => {
    setState(INITIAL);
    lastAccept.current = false;
    if (!enabled || IS_PREVIEW) return;
    const el = host.current;
    if (!el) return;
    const fromRedirect = isCheckoutReturn();
    const read = () => {
      const accept = el.querySelector<HTMLButtonElement>(SEL.accept);
      const done = el.querySelector(SEL.done);
      const status: BlockState["status"] = done
        ? "done"
        : el.querySelector(SEL.empty)
          ? "unavailable"
          : el.querySelector(SEL.offer)
            ? "offer"
            : "loading";
      const err = el.querySelector(SEL.error)?.textContent?.trim() ?? "";
      setState({
        status,
        ready: Boolean(accept && !accept.disabled),
        busy: Boolean(accept?.disabled && lastAccept.current && !err) || status === "done",
        error: err,
        needsPayment: Boolean(el.querySelector(SEL.payment)),
      });
      if (done && !fired.current && (lastAccept.current || fromRedirect)) {
        fired.current = true;
        const paid = (fromRedirect ? readState()?.plan : null) ?? plan;
        trackGaPurchaseOnce({
          orderId: kitOrderId || readCheckoutOrder()?.orderId || "",
          value: valueOf(paid),
          plan: paid,
        });
        storeState(null);
      }
    };
    const mo = new MutationObserver(read);
    mo.observe(el, { subtree: true, childList: true, attributes: true, characterData: true });
    read();
    return () => mo.disconnect();
  }, [enabled, plan, kitOrderId]);

  const accept = useCallback(() => {
    const btn = host.current?.querySelector<HTMLButtonElement>(SEL.accept);
    if (!btn || btn.disabled) return false;
    lastAccept.current = true;
    btn.click();
    return true;
  }, []);

  return { host, state, accept };
}

/* ---------- small pieces ---------- */

function Top() {
  return (
    <header className="v2co-top">
      <div className="v2co-wrap v2co-top__in">
        <span className="v2co-logo">
          <img src="/static/img/tam-logo-white.png" alt="Truly Authentic Marketing" width={430} height={220} />
        </span>
        <ol className="v2co-trail" aria-label="Your order steps">
          <li>checkout</li>
          <li className="is-on" aria-current="step">
            one last offer
          </li>
          <li>your portal login</li>
        </ol>
      </div>
    </header>
  );
}

/* ---------- page ---------- */

export function AcceleratorPage() {
  const catalog = useGaCatalog();
  // plan "full" = the $997 offer view; plan "plan" = the 3 x $347 split pay downsell view (and the bridge after it).
  const [plan, setPlan] = useState<Plan>("full");
  const [mode, setMode] = useState<Mode | null>(null);
  const [stage, setStage] = useState<"offer" | "downsell" | "foundation">("offer");
  const [formOpen, setFormOpen] = useState(false);
  const [kitOrderId, setKitOrderId] = useState("");
  const [hasKit, setHasKit] = useState(false);
  const [isReturn, setIsReturn] = useState(false);
  const [previewAsked, setPreviewAsked] = useState(false);
  const buyRef = useRef<HTMLDivElement | null>(null);
  const bridgeRef = useRef<HTMLElement | null>(null);
  const downsellRef = useRef<HTMLElement | null>(null);
  const formHost = useRef<HTMLDivElement | null>(null);

  // Restore: kit order snapshot, pixel, and after a bank redirect the same mode and plan.
  useEffect(() => {
    if (CF_ENABLED) {
      // ConvertFUSE-Square: the kit checkout left a signed session; the charge is one click, no card form.
      const cf = readCfSession();
      if (!cf) {
        window.location.replace(WFK.PATHS.SALES);
        return;
      }
      setKitOrderId(cf.orderId);
      setHasKit(true);
      setMode("oneclick");
      startPixel();
      flushKitPurchase(); // the kit Purchase parked by the checkout (same event id, deduped by Meta)
      flushClubPurchase(); // the Academy charge's parked Purchase
      return;
    }
    if (IS_PREVIEW) {
      setHasKit(true);
      const m = previewMode();
      setMode(m);
      if (m === "form") setFormOpen(true);
      return;
    }
    const kitId = snapshotKitOrder();
    setKitOrderId(kitId);
    setHasKit(Boolean(kitId));
    startPixel();
    const kit = ssGet(KIT_SNAPSHOT);
    if (kit) {
      try {
        trackPurchaseOnce(JSON.parse(kit) as CheckoutOrder);
      } catch {
        /* ignore */
      }
    }
    flushClubPurchase(); // the Academy charge's parked Purchase (same event id, deduped by Meta)
    const ret = isCheckoutReturn();
    setIsReturn(ret);
    const saved = ret ? readState() : null;
    if (saved) {
      setPlan(saved.plan);
      if (saved.plan === "plan") setStage("downsell"); // back from a bank redirect on the downsell
      setMode(saved.mode);
      if (saved.mode === "form") setFormOpen(true);
      return;
    }
    setMode(hasToken() ? "oneclick" : "form");
  }, []);

  const ref = catalog ? catalog[plan] : null;
  const oneClick = useOneClick(plan, !IS_PREVIEW && mode === "oneclick" && Boolean(ref), kitOrderId);

  // One click not possible (no token, expired, or spent): the card form takes over.
  useEffect(() => {
    if (mode === "oneclick" && oneClick.state.status === "unavailable") setMode("form");
  }, [mode, oneClick.state.status]);

  // Card form: sell the chosen price (never rewritten on a bank redirect return, the block finishes that order).
  useLayoutEffect(() => {
    if (IS_PREVIEW || mode !== "form" || !formOpen || isReturn) return;
    try {
      localStorage.setItem(SELECTION_KEY, JSON.stringify({ items: [{ priceId: priceOf(plan), quantity: 1 }] }));
    } catch {
      /* storage refused: the block reports an empty cart */
    }
    storeState({ mode: "form", plan });
  }, [mode, formOpen, plan, isReturn]);

  // Prefill the card form's name and email from the kit checkout.
  useEffect(() => {
    const el = formHost.current;
    if (IS_PREVIEW || mode !== "form" || !formOpen || !el) return;
    return prefillBuyer(el);
  }, [mode, formOpen, plan, catalog]);

  const preview = IS_PREVIEW && !CF_ENABLED;
  const [cfBusy, setCfBusy] = useState(false);
  const [cfErr, setCfErr] = useState("");
  const missing = catalog !== null && !ref; // price not in the catalog (or catalog failed)
  const busy = CF_ENABLED ? cfBusy : !preview && mode === "oneclick" && oneClick.state.busy;
  const ready = preview || CF_ENABLED || mode === "form" || oneClick.state.ready;
  const label = C.buy[plan].cta;

  const scrollToBuy = () => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    buyRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  };

  const cfAccept = async () => {
    if (cfBusy) return;
    setCfBusy(true);
    setCfErr("");
    try {
      const r = await cfUpsell(plan === "full" ? "accelerator" : "accelerator-split");
      const paid: Plan = r.offerId === "accelerator-split" ? "plan" : "full";
      const orderId = readCfSession()?.orderId ?? "";
      if (orderId) trackGaPurchaseOnce({ orderId, value: valueOf(paid), plan: paid });
      storeState(null);
      window.location.assign(WFK.PATHS.THANK_YOU);
    } catch (e) {
      setCfErr((e as Error).message);
      setCfBusy(false);
    }
  };

  const onAccept = () => {
    if (busy) return;
    if (CF_ENABLED) {
      void cfAccept();
      return;
    }
    if (preview && mode !== "form") {
      setPreviewAsked(true);
      return;
    }
    if (mode === "form") {
      setFormOpen(true);
      window.requestAnimationFrame(scrollToBuy);
      return;
    }
    if (oneClick.accept()) storeState({ mode: "oneclick", plan });
  };

  const toForm = () => {
    setMode("form");
    setFormOpen(true);
  };

  const onFormSuccess = (order: CheckoutOrder) => {
    const paid: Plan = order.lines.some((l) => l.priceId === GA_PLAN_PRICE_ID) ? "plan" : "full";
    restoreKitOrder();
    trackGaPurchaseOnce({ orderId: kitOrderId || order.orderId, value: valueOf(paid), plan: paid });
    storeState(null);
    window.setTimeout(() => window.location.assign(WFK.PATHS.THANK_YOU), 1500);
  };

  // "No thanks" on the offer: slide in the split pay downsell on this page (never a navigation, the one click token
  // stays unspent). No 3 x $347 price in the catalog (rare)? Then straight to the Foundation bridge as before.
  const declineOffer = () => {
    if (busy) return;
    setPreviewAsked(false);
    if (catalog && !catalog.plan) {
      decline();
      return;
    }
    setPlan("plan");
    setStage("downsell");
    window.requestAnimationFrame(() => {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
      downsellRef.current?.focus({ preventScroll: true });
    });
  };

  // "No thanks" on the downsell (or the offer without a plan price): the Foundation bridge.
  const decline = () => {
    if (busy) return;
    setPreviewAsked(false);
    setStage("foundation");
    window.requestAnimationFrame(() => {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
      bridgeRef.current?.focus({ preventScroll: true });
    });
  };

  // Leaving the funnel: the unspent one click token is no longer needed.
  const leave = (href: string, toFoundation: boolean) => {
    ssSet(UPSELL_TOKEN_KEY, null);
    storeState(null);
    restoreKitOrder();
    if (toFoundation) ssSet(FUNNEL_MARK, "1");
    window.location.assign(href);
  };

  const declineBtn = (
    <button
      type="button"
      className="club-no"
      onClick={stage === "downsell" ? decline : declineOffer}
      disabled={busy}
      data-ga-decline
    >
      {C.buy.decline}
    </button>
  );

  const quiet = (
    <p className="club-quiet">
      <a href={WFK.PATHS.THANK_YOU} data-ga-continue>
        Continue to your kit
      </a>
    </p>
  );

  // Lower page buttons: one click charges straight away; the card form scrolls up to the form.
  const cta = (withDecline: boolean) =>
    missing ? (
      quiet
    ) : (
      <div className="club-cta">
        <button
          type="button"
          className="v2-btn v2-btn--block club-btn"
          onClick={onAccept}
          disabled={busy || !ready}
          aria-busy={busy || undefined}
          data-ga-accept
        >
          {busy ? "Processing..." : label}
        </button>
        {withDecline ? declineBtn : null}
      </div>
    );

  const engineEl =
    !preview && !CF_ENABLED && mode === "oneclick" && ref ? (
      <div
        className={`tam-checkout tam-checkout--offer club-engine${oneClick.state.needsPayment ? " club-engine--pay" : ""}`}
        style={paymentTheme}
      >
        <PaymentStyles />
        <div ref={oneClick.host}>
          <PaymentUpsellBlock key={plan} productId={ref.productId} priceId={ref.priceId} nextPath={WFK.PATHS.THANK_YOU} />
        </div>
      </div>
    ) : null;

  const formEl =
    !CF_ENABLED && mode === "form" && formOpen && !missing ? (
      <div className="ga-form" data-ga-form>
        <p className="ga-form__note">{C.buy.card_note}</p>
        {preview ? (
          <p className="v2co-note">
            <strong>Preview build.</strong> The card form is not connected on this preview page, so no payment
            can be taken here.
          </p>
        ) : ref ? (
          <div className="tam-checkout tam-checkout--form" style={paymentTheme} ref={formHost}>
            <PaymentStyles />
            <PaymentCheckoutBlock
              key={plan}
              fields={{ phone: "hidden", address: "hidden" }}
              onSuccess={onFormSuccess}
            />
          </div>
        ) : null}
      </div>
    ) : null;

  // The sealed block and the card form live in the view on screen (offer, or the downsell card), never both.
  const engine = engineEl;
  const form = formEl;
  const oneClickError = CF_ENABLED ? cfErr : mode === "oneclick" && oneClick.state.error;

  return (
    <div className="v2 v2co club ga" id="main">
      <Top />

      {/* FOUNDATION BRIDGE (after "No thanks"). The offer below stays mounted, hidden, so nothing in flight breaks. */}
      {stage === "foundation" ? (
        <main>
          <section className="club-hero club-hero--down">
            <div className="v2co-wrap club-narrow">
              <section
                className="v2co-card v2co-pay club-down ga-bridge"
                aria-labelledby="ga-bridge-h"
                tabIndex={-1}
                ref={bridgeRef}
                data-ga-bridge
              >
                <p className="v2co-eyebrow">{C.foundation.eyebrow}</p>
                <h1 className="club-h1 club-h1--down" id="ga-bridge-h">
                  {C.foundation.heading}
                </h1>
                <div className="v2-copy club-down__copy">
                  {C.foundation.lines.map((l) => (
                    <p key={l}>{l}</p>
                  ))}
                </div>
                <div className="club-cta">
                  <a
                    className="v2-btn v2-btn--block club-btn"
                    href={WFK.PATHS.FOUNDATION}
                    onClick={(e) => {
                      e.preventDefault();
                      leave(WFK.PATHS.FOUNDATION, true);
                    }}
                    data-ga-apply
                  >
                    {C.foundation.cta}
                  </a>
                  <a
                    className="club-no ga-no"
                    href={WFK.PATHS.THANK_YOU}
                    onClick={(e) => {
                      e.preventDefault();
                      leave(WFK.PATHS.THANK_YOU, false);
                    }}
                    data-ga-to-kit
                  >
                    {C.foundation.decline}
                  </a>
                </div>
              </section>
            </div>
          </section>
        </main>
      ) : null}

      {/* SPLIT PAY DOWNSELL (after "No thanks" on the offer): same page, own video, the 3 x $347 plan. */}
      {stage === "downsell" ? (
        <main>
          <section className="club-hero club-hero--down ga-hero--down">
            <div className="v2co-wrap club-narrow">
              <section
                className="v2co-card v2co-pay club-down ga-down"
                aria-labelledby="ga-down-h"
                tabIndex={-1}
                ref={downsellRef}
                data-ga-downsell
              >
                <p className="v2co-eyebrow">{C.eyebrow}</p>
                <h1 className="club-h1 club-h1--down" id="ga-down-h">
                  {C.downsell.heading}
                </h1>
                <KitVideo slug="iak-downsell-accelerator" label="Watch: split the Growth Accelerator into 3 payments" />
                <p className="club-price">
                  <span className="v2co-chip">{C.buy.plan.chip}</span>
                  <span className="club-price__txt">{C.buy.plan.title}</span>
                </p>
                <p className="club-terms">{C.buy.plan.sub}</p>
                {missing ? (
                  quiet
                ) : (
                  <div className="club-cta">
                    {!(mode === "form" && formOpen) ? (
                      <button
                        type="button"
                        className="v2-btn v2-btn--block club-btn"
                        onClick={onAccept}
                        disabled={busy || !ready}
                        aria-busy={busy || undefined}
                        data-ga-accept
                      >
                        {busy ? "Processing..." : label}
                      </button>
                    ) : null}
                    {!(mode === "form" && formOpen) ? <p className="ga-acad" data-ga-academy-note>{C.buy.academy_note}</p> : null}
                    {oneClickError ? (
                      <>
                        <p className="club-err" role="alert">
                          {oneClickError}
                        </p>
                        {!CF_ENABLED ? (
                          <button type="button" className="club-no" onClick={toForm} data-ga-use-card>
                            Pay with a card instead
                          </button>
                        ) : null}
                      </>
                    ) : null}
                    {form}
                    {preview && previewAsked ? <p className="club-note">{C.preview_note}</p> : null}
                    {declineBtn}
                  </div>
                )}
                {engine}
                <p className="club-fine">{C.buy.fine}</p>
              </section>
            </div>
          </section>
        </main>
      ) : null}

      <main hidden={stage !== "offer"}>
        {/* HERO: headline, plan choice, buy button above the fold on a phone */}
        <section className="club-hero">
          <div className="v2co-wrap club-hero__in">
            {hasKit ? (
              <p className="club-flag">
                <Check aria-hidden="true" size={14} strokeWidth={3} />
                <span>
                  {C.flag.lead} <b>{C.flag.tail}</b>
                </span>
              </p>
            ) : null}
            <h1 className="club-h1">{C.h1}</h1>
            {stage === "offer" ? (
              <KitVideo slug="iak-upsell-accelerator" label="Watch: the 2027 Growth Accelerator" />
            ) : null}
            <div className="club-buy v2co-card v2co-pay ga-buy" ref={buyRef} id="ga-buy">
              <p className="v2co-eyebrow">{C.eyebrow}</p>
              {missing ? (
                quiet
              ) : (
                <div className="club-cta">
                  {!(mode === "form" && formOpen) ? (
                    <button
                      type="button"
                      className="v2-btn v2-btn--block club-btn"
                      onClick={onAccept}
                      disabled={busy || !ready}
                      aria-busy={busy || undefined}
                      data-ga-accept
                    >
                      {busy ? "Processing..." : label}
                    </button>
                  ) : null}
                  {!(mode === "form" && formOpen) ? <p className="ga-acad" data-ga-academy-note>{C.buy.academy_note}</p> : null}
                  {oneClickError ? (
                    <>
                      <p className="club-err" role="alert">
                        {oneClickError}
                      </p>
                      {/* The old HighLevel card form. Never with ConvertFUSE-Square: the card is on file, and a second form could
                          charge again while the first payment is still going through (in_progress). */}
                      {!CF_ENABLED ? (
                        <button type="button" className="club-no" onClick={toForm} data-ga-use-card>
                          Pay with a card instead
                        </button>
                      ) : null}
                    </>
                  ) : null}
                  {stage === "offer" ? form : null}
                  {preview && previewAsked ? <p className="club-note">{C.preview_note}</p> : null}
                  {declineBtn}
                </div>
              )}
              {stage === "offer" ? engine : null}
              <p className="club-fine">{C.buy.fine}</p>
            </div>
            <p className="club-lede">{C.lede}</p>
          </div>
        </section>

        {/* BRIDGE */}
        <section className="v2-band v2-band--b club-band">
          <div className="v2co-wrap club-narrow">
            <h2 className="club-h2">{C.bridge.heading}</h2>
            <div className="v2-copy">
              {C.bridge.lines.map((l) => (
                <p key={l}>{l}</p>
              ))}
            </div>
          </div>
        </section>

        {/* WHAT YOU GET (Chris's scope: install, Product Champ setup, kickoff call) */}
        <section className="v2-band v2-band--a club-band">
          <div className="v2co-wrap">
            <h2 className="club-h2 club-center">{C.stack_heading}</h2>
            <p className="club-sub club-center">{C.stack_sub}</p>
            <ol className="club-stack ga-stack">
              {C.stack.map((s, i) => (
                <li key={s.label} className="club-item">
                  <span className="club-item__n" aria-hidden="true">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3 className="club-item__label">{s.label}</h3>
                  <p className="club-item__a">{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* MATH + PRICE */}
        <section className="v2-band v2-band--b club-band">
          <div className="v2co-wrap club-two">
            <div>
              <h2 className="club-h2 club-h2--sm">{C.math.heading}</h2>
              <p>{C.math.intro}</p>
              <ul className="v2co-checks club-proof">
                {C.math.points.map((l) => (
                  <li key={l}>
                    <Check aria-hidden="true" size={14} strokeWidth={3} />
                    <span>{l}</span>
                  </li>
                ))}
              </ul>
              <p className="club-proof__close">{C.math.close}</p>
              <TmQuote quote={C.testimonial} />
            </div>
            <div className="v2co-card v2co-pay club-pricecard">
              <h2 className="club-h2 club-h2--sm">{C.price.heading}</h2>
              <div className="v2-copy">
                {C.price.lines.map((l) => (
                  <p key={l}>{l}</p>
                ))}
              </div>
              {cta(false)}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="v2-band v2-band--a club-band">
          <div className="v2co-wrap club-narrow">
            <h2 className="club-h2 club-center">{C.faq_heading}</h2>
            <dl className="ga-faq">
              {C.faq.map((f) => (
                <div key={f.q} className="ga-faq__item">
                  <dt>{f.q}</dt>
                  <dd>{f.a}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* LAST WORD */}
        <section className="v2-band v2-band--b club-band club-last">
          <div className="v2co-wrap club-narrow club-center">
            <h2 className="club-h2">{C.last.heading}</h2>
            <p className="club-sub">{C.last.sub}</p>
            {cta(true)}
          </div>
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
