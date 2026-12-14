/* Business Growth Academy: the one click upsell after the kit checkout (/digital-cgo, also served at the old
   /website-funnel-kit/upsell). Kit v2 look (Inter Tight, coral on TAM navy, styles "club" in wfk-v2.css).
   Copy: ./club-copy.ts, verbatim from the approved copy (headline A). Internal notes never render.

   ONE CLICK, SAME MECHANISM AS BEFORE
   The kit checkout (PaymentCheckoutBlock upsellPath) leaves ONE upsell token per order in sessionStorage and sends
   the buyer here. The charge is made by the same sealed PaymentUpsellBlock the old $97 upsell used, with the
   nextPath now the 2027 Growth Accelerator step (WFK.PATHS.ACCELERATOR, branch accelerator-step). Our coral buttons
   click the block's own accept button; the block calls /upsell/accept on the card from the kit order, handles any 3DS
   or payment step itself, then goes to nextPath. Accepting spends the order's one click token (the hosted script
   deletes it and issues no new one), so an Academy buyer gets the Accelerator on a prefilled card form instead.

   SAME PAGE DOWNSELL
   The block's own "No thanks" deletes the token, so the first block's decline button is never used.
   Our "No thanks, I'll pass on the Academy" unmounts the Academy block (unmounting leaves the token in place) and
   slides in the downsell, which mounts a second PaymentUpsellBlock on the downsell price with the same token.
   The downsell's final "No thanks" goes to the Accelerator step WITHOUT the block's own decline, so the
   unspent token (a decline is client side only in the hosted script) still gives the Accelerator one click.

   FALLBACK
   If a price ID is empty or missing from the Payments catalog, or the block reports the offer unavailable
   (no token), the buy buttons hide and a quiet "Continue to your kit" link shows. The catalog gets 8 seconds,
   then the same fallback shows. A direct visit (no token and no kit order in this tab) is sent to the kit page
   with its query string. While a charge is processing, every decline button is disabled.
   3DS: the accepted offer is kept in sessionStorage, so after a bank redirect the same offer (and value) comes back.

   PIXEL (off on the preview build): PageView + the kit Purchase backstop on load (unchanged), and a Purchase for
   a successful Academy charge (97 or 48.50 USD, event id purchase-<orderId>-club, once per order). */
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Check } from "lucide-react";

import {
  PaymentUpsellBlock,
  listCatalogProducts,
  readCheckoutOrder,
} from "../../../integrations/payments";
import { IS_PREVIEW } from "../../preview";
import { CF_ENABLED, cfUpsell, readCfSession } from "./square";
import { PaymentStyles, paymentTheme } from "../../theme";
import {
  CLUB_DOWNSELL_PRICE_ID,
  CLUB_DOWNSELL_VALUE,
  CLUB_PRICE_ID,
  CLUB_VALUE,
  WFK,
} from "../config";
import { CLUB_COPY as C, CLUB_FAQ_LINE } from "./club-copy";
import { KitVideo } from "./KitVideo";
import { flushKitPurchase, startPixel, trackClubPurchaseOnce, trackPurchaseOnce } from "./pixel";

const UPSELL_TOKEN_KEY = "vibe.checkout.upsell.v1"; // written by the sealed checkout, read by the sealed upsell block
const PREVIEW_NOTE =
  "Preview build. Payment is not connected on this preview page, so nothing was added or charged.";
const CONTINUE_LABEL = "Continue";
const CATALOG_TIMEOUT_MS = 8000;
/* Which offer the buyer accepted, kept across a 3DS / bank redirect (the page reloads on the Academy offer). */
const OFFER_KEY = "tam.wfk.club.offer.v1";

function readStoredOffer(): Offer | null {
  try {
    const v = window.sessionStorage.getItem(OFFER_KEY);
    return v === "club" || v === "downsell" ? v : null;
  } catch {
    return null;
  }
}

function storeOffer(o: Offer | null) {
  try {
    if (o) window.sessionStorage.setItem(OFFER_KEY, o);
    else window.sessionStorage.removeItem(OFFER_KEY);
  } catch {
    /* ignore */
  }
}

function isPaymentRedirect(): boolean {
  if (typeof window === "undefined") return false;
  const q = new URLSearchParams(window.location.search);
  return Boolean(q.get("payment_intent") || q.get("setup_intent"));
}

type Offer = "club" | "downsell";
type Ref = { productId: string; priceId: string };
/** null = still loading; per offer: a resolved product + price, or false (missing). */
type Resolved = { club: Ref | false; downsell: Ref | false } | null;

/* ---------- catalog: resolve each price ID to its product ---------- */

function useClubCatalog(): Resolved {
  const [state, setState] = useState<Resolved>(null);
  useEffect(() => {
    if (IS_PREVIEW) {
      // The preview never loads the catalog or takes money. It shows the buttons so the design can be reviewed.
      setState({
        club: { productId: "preview", priceId: "preview" },
        downsell: { productId: "preview", priceId: "preview" },
      });
      return;
    }
    let live = true;
    const find = (
      prods: { id: string; prices?: { id: string }[] }[],
      priceId: string,
    ): Ref | false => {
      if (!priceId) return false;
      for (const p of prods)
        if ((p.prices ?? []).some((x) => x.id === priceId)) return { productId: p.id, priceId };
      return false;
    };
    // Never leave the buy buttons waiting forever: after CATALOG_TIMEOUT_MS the safe fallback shows.
    const timer = window.setTimeout(() => {
      if (!live) return;
      live = false;
      console.info("Payments catalog did not answer in time; showing the continue link.");
      setState({ club: false, downsell: false });
    }, CATALOG_TIMEOUT_MS);
    listCatalogProducts({ limit: 100 })
      .then((page) => {
        const prods = page.products ?? [];
        const club = find(prods, CLUB_PRICE_ID);
        const downsell = find(prods, CLUB_DOWNSELL_PRICE_ID);
        if (!club)
          console.info(
            "Business Growth Academy price is not in the Payments catalog yet; buy buttons hidden.",
          );
        if (live) setState({ club, downsell });
      })
      .catch(() => live && setState({ club: false, downsell: false }))
      .finally(() => window.clearTimeout(timer));
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, []);
  return state;
}

/* ---------- the sealed block, driven from our buttons ---------- */

type BlockState = {
  status: "loading" | "offer" | "unavailable" | "done";
  ready: boolean; // the block's accept button is live
  busy: boolean;
  error: string;
  needsPayment: boolean; // the block asked for card details (rare): its own Pay button shows
};
const INITIAL: BlockState = {
  status: "loading",
  ready: false,
  busy: false,
  error: "",
  needsPayment: false,
};

const SEL = {
  accept:
    ".ghl-payment-checkout__offer-actions .ghl-payment-checkout__btn:not(.ghl-payment-checkout__btn--secondary)",
  decline: ".ghl-payment-checkout__offer-actions .ghl-payment-checkout__btn--secondary",
  offer: ".ghl-payment-checkout__offer",
  empty: ".ghl-payment-checkout__empty",
  done: ".ghl-payment-checkout__success",
  error: ".ghl-payment-checkout__error",
  payment: ".ghl-payment-checkout__payment",
};

function useSealedBlock(offer: Offer, enabled: boolean) {
  const host = useRef<HTMLDivElement | null>(null);
  const [state, setState] = useState<BlockState>(INITIAL);
  const lastAction = useRef<"accept" | "decline" | null>(null);
  const fromRedirect = useRef(false);
  const fired = useRef(false);

  useEffect(() => {
    if (!enabled || IS_PREVIEW) return;
    const el = host.current;
    if (!el) return;
    fromRedirect.current = isPaymentRedirect();

    const onClick = (e: Event) => {
      const t = e.target as Element | null;
      if (!t?.closest) return;
      if (t.closest(".ghl-payment-checkout__btn--secondary")) lastAction.current = "decline";
      else if (t.closest(".ghl-payment-checkout__btn")) lastAction.current = "accept";
    };
    el.addEventListener("click", onClick, true);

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
      const busy =
        Boolean(accept?.disabled && lastAction.current === "accept" && !err) || status === "done";
      setState({
        status,
        ready: Boolean(accept && !accept.disabled),
        busy,
        error: err,
        needsPayment: Boolean(el.querySelector(SEL.payment)),
      });
      // Successful charge: the block shows its success card, then goes to nextPath.
      if (done && !fired.current && (lastAction.current === "accept" || fromRedirect.current)) {
        fired.current = true;
        const orderId = readCheckoutOrder()?.orderId ?? "";
        // Back from a 3DS redirect: the offer the buyer accepted is the one stored before the redirect.
        const paid: Offer = (fromRedirect.current ? readStoredOffer() : null) ?? offer;
        trackClubPurchaseOnce({
          orderId,
          value: paid === "club" ? CLUB_VALUE : CLUB_DOWNSELL_VALUE,
          offer: paid,
        });
        storeOffer(null);
      }
    };
    const mo = new MutationObserver(read);
    mo.observe(el, { subtree: true, childList: true, attributes: true, characterData: true });
    read();
    return () => {
      mo.disconnect();
      el.removeEventListener("click", onClick, true);
    };
  }, [enabled, offer]);

  const accept = useCallback(() => {
    const btn = host.current?.querySelector<HTMLButtonElement>(SEL.accept);
    if (!btn || btn.disabled) return false;
    lastAction.current = "accept";
    btn.click();
    return true;
  }, []);

  /** The block's own decline: clears the token and goes to the thank-you page. */
  const decline = useCallback(() => {
    const btn = host.current?.querySelector<HTMLButtonElement>(SEL.decline);
    if (!btn || btn.disabled) return false;
    lastAction.current = "decline";
    btn.click();
    return true;
  }, []);

  return { host, state, accept, decline };
}

/* ---------- small pieces ---------- */

function hasToken(): boolean {
  try {
    return Boolean(window.sessionStorage.getItem(UPSELL_TOKEN_KEY));
  } catch {
    return false;
  }
}

function Top() {
  return (
    <header className="v2co-top">
      <div className="v2co-wrap v2co-top__in">
        <span className="v2co-logo">
          <img
            src="/static/img/tam-logo-white.png"
            alt="Truly Authentic Marketing"
            width={430}
            height={220}
          />
        </span>
        <ol className="v2co-trail" aria-label="Your order steps">
          <li>checkout</li>
          <li className="is-on" aria-current="step">
            one click offer
          </li>
          <li>your portal login</li>
        </ol>
      </div>
    </header>
  );
}

type CtaProps = {
  label: string;
  show: boolean;
  busy: boolean;
  ready: boolean;
  error: string;
  onAccept: () => void;
  decline?: ReactNode | undefined;
  note?: string | undefined;
};

function Cta({ label, show, busy, ready, error, onAccept, decline, note }: CtaProps) {
  if (!show) return null;
  return (
    <div className="club-cta">
      <button
        type="button"
        className="v2-btn v2-btn--block club-btn"
        onClick={onAccept}
        disabled={busy || !ready}
        aria-busy={busy || undefined}
        data-club-accept
      >
        {busy ? "Processing..." : label}
      </button>
      {error ? (
        <p className="club-err" role="alert">
          {error}
        </p>
      ) : null}
      {note ? <p className="club-note">{note}</p> : null}
      {decline}
    </div>
  );
}

/* ---------- page ---------- */

export function ClubUpsellPage() {
  const catalog = useClubCatalog();
  const [stage, setStage] = useState<Offer>("club");
  // The sealed blocks mount only after the stage is restored (after a 3DS redirect the downsell must come back).
  const [restored, setRestored] = useState(false);
  const [previewAsked, setPreviewAsked] = useState(false);
  const [continueHref, setContinueHref] = useState<string>(WFK.PATHS.ACCELERATOR);
  const downsellRef = useRef<HTMLElement | null>(null);

  const clubRef = catalog && catalog.club ? catalog.club : null;
  const downRef = catalog && catalog.downsell ? catalog.downsell : null;
  const club = useSealedBlock("club", !CF_ENABLED && restored && Boolean(clubRef) && stage === "club");
  const down = useSealedBlock("downsell", !CF_ENABLED && restored && Boolean(downRef) && stage === "downsell");
  // ConvertFUSE-Square: one click straight to the Worker, which charges the card on file (no sealed block).
  const [cfBusy, setCfBusy] = useState(false);
  const [cfErr, setCfErr] = useState("");

  useEffect(() => {
    if (CF_ENABLED) {
      // No kit order in this tab (direct visit): back to the kit page. Otherwise the one click offer is live.
      if (!readCfSession()) {
        window.location.replace(`${WFK.PATHS.SALES}${window.location.search}`);
        return;
      }
      startPixel();
      flushKitPurchase(); // the kit Purchase parked by the checkout (same event id, deduped by Meta)
      setRestored(true);
      return;
    }
    if (IS_PREVIEW) {
      setRestored(true);
      return;
    }
    const redirected = isPaymentRedirect();
    // A visitor with no upsell token and no kit order in this tab (a direct visit) goes to the kit page,
    // query string kept. Never on a payment redirect, which must finish here.
    if (!redirected && !hasToken() && !readCheckoutOrder()) {
      setContinueHref(WFK.PATHS.SALES);
      window.location.replace(`${WFK.PATHS.SALES}${window.location.search}`);
      return;
    }
    // Pixel: PageView + the kit Purchase backstop (unchanged from the old upsell page).
    startPixel();
    trackPurchaseOnce(readCheckoutOrder());
    // Back from a 3DS redirect: show the offer the buyer accepted, so the right block finishes and the value is right.
    if (redirected && readStoredOffer() === "downsell") setStage("downsell");
    setRestored(true);
  }, []);

  const active = stage === "club" ? club : down;
  const ref = stage === "club" ? clubRef : downRef;
  const preview = IS_PREVIEW && !CF_ENABLED;
  // Buy buttons show (disabled until the block is live) while the catalog loads and whenever the price resolved
  // and the block has a live offer. Price missing, or the block says the offer is unavailable: quiet link instead.
  const showBuy =
    preview || catalog === null || (Boolean(ref) && active.state.status !== "unavailable");
  const fallback = !showBuy;
  const ready = preview || CF_ENABLED || active.state.ready;
  const busy = CF_ENABLED ? cfBusy : !preview && active.state.busy;

  const cfAccept = async () => {
    if (cfBusy) return;
    setCfBusy(true);
    setCfErr("");
    try {
      const r = await cfUpsell(stage === "club" ? "academy" : "academy-downsell");
      const s = readCfSession();
      const bought: Offer = r.offerId === "academy-downsell" ? "downsell" : "club";
      if (s) trackClubPurchaseOnce({ orderId: s.orderId, value: bought === "downsell" ? 48.5 : 97, offer: bought });
      storeOffer(null);
      window.location.assign(WFK.PATHS.ACCELERATOR);
    } catch (e) {
      setCfErr((e as Error).message);
      setCfBusy(false);
    }
  };

  const onAccept = () => {
    if (CF_ENABLED) {
      void cfAccept();
      return;
    }
    if (preview) {
      setPreviewAsked(true);
      return;
    }
    if (active.accept()) storeOffer(stage);
  };

  // "No thanks, I'll pass on the Academy": reveal the downsell in place. Never the block's own decline (it would
  // delete the one click token the downsell needs). No downsell price? Then the Academy block's own decline runs.
  const passOnClub = () => {
    if (busy) return; // a charge is processing
    if (preview || downRef) {
      setPreviewAsked(false);
      setStage("downsell");
      window.requestAnimationFrame(() => {
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
        downsellRef.current?.focus({ preventScroll: true });
      });
      return;
    }
    if (!club.decline()) window.location.assign(continueHref);
  };

  // Final "No thanks": on to the Accelerator step. Not the block's own decline: it would delete the
  // unspent one click token the Accelerator step can still use (the hosted decline is client side only).
  const passOnDownsell = () => {
    if (busy) return; // a charge is processing
    storeOffer(null);
    window.location.assign(WFK.PATHS.ACCELERATOR);
  };

  const quiet = (
    <p className="club-quiet">
      <a href={continueHref} data-club-continue>
        {CONTINUE_LABEL}
      </a>
    </p>
  );

  const clubDecline = (
    <button
      type="button"
      className="club-no"
      onClick={passOnClub}
      disabled={busy}
      aria-disabled={busy || undefined}
      data-club-decline
    >
      {C.last_word.decline_label}
    </button>
  );

  const ctaFor = (label: string, withDecline: boolean) => (
    <>
      <Cta
        label={label}
        show={showBuy}
        busy={busy}
        ready={ready}
        error={CF_ENABLED ? cfErr : active.state.error}
        onAccept={onAccept}
        decline={withDecline ? clubDecline : undefined}
        note={preview && previewAsked ? PREVIEW_NOTE : undefined}
      />
      {fallback ? quiet : null}
    </>
  );

  // The sealed block itself: our buttons drive it. Its own UI only shows for errors, a security check, or a
  // card step. It lives in one place on the page, in the first offer card.
  const engine =
    !preview && !CF_ENABLED && restored && ref ? (
      <div
        className={`tam-checkout tam-checkout--offer club-engine${active.state.needsPayment ? " club-engine--pay" : ""}`}
        style={paymentTheme}
      >
        <PaymentStyles />
        <div ref={stage === "club" ? club.host : down.host}>
          <PaymentUpsellBlock
            key={stage}
            productId={ref.productId}
            priceId={ref.priceId}
            nextPath={WFK.PATHS.ACCELERATOR}
          />
        </div>
      </div>
    ) : null;

  return (
    <div className="v2 v2co club" id="main">
      <Top />

      {stage === "club" ? (
        <main>
          {/* HERO: headline, price, one click button above the fold on a phone */}
          <section className="club-hero">
            <div className="v2co-wrap club-hero__in">
              <p className="club-flag">
                <Check aria-hidden="true" size={14} strokeWidth={3} />
                <span>
                  {C.flag.heading} <b>{C.flag.body_lines[0]}</b>
                </span>
              </p>
              <h1 className="club-h1">{C.hero.heading}</h1>
              <KitVideo slug="iak-upsell-academy" label="Watch: the Business Growth Academy" />
              <div className="club-buy v2co-card v2co-pay">
                <p className="club-price">
                  <span className="v2co-chip">$97</span>
                  <span className="club-price__txt">{C.price.heading}</span>
                </p>
                {ctaFor(C.hero.cta_label, true)}
                {engine}
                <p className="club-fine">{C.price.body_lines[2]}</p>
                <p className="club-fine">{C.price.body_lines[3]}</p>
              </div>
              <p className="club-lede">{C.hero.body_lines[0]}</p>
            </div>
          </section>

          {/* BRIDGE + WHAT IT IS */}
          <section className="v2-band v2-band--b club-band">
            <div className="v2co-wrap club-two">
              <div>
                <h2 className="club-h2">{C.bridge.heading}</h2>
                <div className="v2-copy">
                  {C.bridge.body_lines.map((l) => (
                    <p key={l}>{l}</p>
                  ))}
                </div>
              </div>
              <div className="club-card">
                <h2 className="club-h2 club-h2--sm">{C.what_it_is.heading}</h2>
                <div className="v2-copy">
                  {C.what_it_is.body_lines.map((l) => (
                    <p key={l}>{l}</p>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* THE STACK */}
          <section className="v2-band v2-band--a club-band">
            <div className="v2co-wrap">
              <h2 className="club-h2 club-center">{C.stack_intro.heading}</h2>
              <p className="club-sub club-center">{C.stack_intro.body_lines[0]}</p>
              <ol className="club-stack">
                {(
                  [
                    C.stack_1,
                    C.stack_2,
                    C.stack_3,
                    C.stack_4,
                    C.stack_5,
                    C.stack_6,
                    C.stack_7,
                    C.stack_8,
                    C.stack_9,
                  ] as const
                ).map((s, i) => (
                  <li key={s.section_id} className="club-item">
                    <span className="club-item__n" aria-hidden="true">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <h3 className="club-item__label">{s.label}</h3>
                    <p className="club-item__q">{s.heading}</p>
                    <p className="club-item__a">{s.body_lines[0]}</p>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          {/* PROOF + CLOUD OPTION */}
          <section className="v2-band v2-band--b club-band">
            <div className="v2co-wrap club-two">
              <div>
                <h2 className="club-h2 club-h2--sm">{C.proof.heading}</h2>
                <ul className="v2co-checks club-proof">
                  {C.proof.body_lines.slice(0, 2).map((l) => (
                    <li key={l}>
                      <Check aria-hidden="true" size={14} strokeWidth={3} />
                      <span>{l}</span>
                    </li>
                  ))}
                </ul>
                <p className="club-proof__close">{C.proof.body_lines[2]}</p>
              </div>
              <div className="club-card club-card--quiet">
                <h2 className="club-h2 club-h2--xs">{C.cloud_option.heading}</h2>
                <p>{C.cloud_option.body_lines[0]}</p>
                <h2 className="club-h2 club-h2--xs club-faq__h">FAQ</h2>
                <p data-club-faq>{CLUB_FAQ_LINE}</p>
              </div>
            </div>
          </section>

          {/* PRICE */}
          <section className="v2-band v2-band--a club-band">
            <div className="v2co-wrap club-narrow">
              <div className="v2co-card v2co-pay club-pricecard">
                <h2 className="club-h2 club-center">{C.price.heading}</h2>
                <div className="v2-copy">
                  {C.price.body_lines.slice(0, 2).map((l) => (
                    <p key={l}>{l}</p>
                  ))}
                </div>
                {ctaFor(C.price.cta_label, false)}
                <p className="club-fine">{C.price.body_lines[2]}</p>
                <p className="club-fine">{C.price.body_lines[3]}</p>
              </div>
            </div>
          </section>

          {/* GOOD TO KNOW + LAST WORD */}
          <section className="v2-band v2-band--b club-band club-last">
            <div className="v2co-wrap club-narrow club-center">
              <h2 className="club-h2 club-h2--xs">{C.good_to_know.heading}</h2>
              <p className="club-sub">{C.good_to_know.body_lines[0]}</p>
              <h2 className="club-h2">{C.last_word.heading}</h2>
              <p className="club-sub">{C.last_word.body_lines[0]}</p>
              {ctaFor(C.last_word.cta_label, true)}
            </div>
          </section>
        </main>
      ) : (
        <main>
          <section className="club-hero club-hero--down">
            <div className="v2co-wrap club-narrow">
              <section
                className="v2co-card v2co-pay club-down"
                aria-labelledby="club-down-h"
                tabIndex={-1}
                ref={downsellRef}
                data-club-downsell
              >
                <p className="v2co-eyebrow">Business Growth Academy</p>
                <h1 className="club-h1 club-h1--down" id="club-down-h">
                  {C.downsell.heading}
                </h1>
                <KitVideo slug="iak-downsell-academy" label="Watch: the Business Growth Academy at half off" />
                <p className="club-price">
                  <span className="v2co-chip">$48.50</span>
                  <span className="club-price__txt">{C.downsell.body_lines[1]}</span>
                </p>
                <p className="club-terms" data-club-terms>
                  {C.downsell.body_lines[2]}
                </p>
                <Cta
                  label={C.downsell.cta_label}
                  show={showBuy}
                  busy={busy}
                  ready={ready}
                  error={CF_ENABLED ? cfErr : active.state.error}
                  onAccept={onAccept}
                  note={preview && previewAsked ? PREVIEW_NOTE : undefined}
                  decline={
                    <button
                      type="button"
                      className="club-no"
                      onClick={passOnDownsell}
                      disabled={busy}
                      aria-disabled={busy || undefined}
                      data-club-decline-final
                    >
                      {C.downsell.decline_label}
                    </button>
                  }
                />
                {fallback ? quiet : null}
                {engine}
                <div className="v2-copy club-down__copy">
                  <p>{C.downsell.body_lines[0]}</p>
                  <p>{C.downsell.body_lines[3]}</p>
                  <p>{C.downsell.body_lines[4]}</p>
                </div>
                <p className="club-fine">{C.downsell.body_lines[5]}</p>
              </section>
            </div>
          </section>
        </main>
      )}

      <footer className="v2co-foot">
        <p>Truly Authentic Marketing, Bethel, Connecticut.</p>
        {IS_PREVIEW ? (
          <p className="v2-foot__preview">{CF_ENABLED ? "Preview build. Square SANDBOX payments only: test cards, no real charge." : "Preview build. No payment is connected."}</p>
        ) : null}
      </footer>
    </div>
  );
}
