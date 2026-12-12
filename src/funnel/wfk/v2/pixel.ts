/* Meta Pixel for the kit sales page.
   ID: TAM's existing default pixel 2153216365427877 ("Truly Authentic Marketing / default").
   Source: Company Brain brain/tools/adkit.md ("Default Pixel ID") and the TAM events page
   (events.trulyauthenticmarketing.com Base.astro), where it already fires PageView and Lead.
   No new pixel was created. Set META_PIXEL_ID to "" to switch the pixel off.

   Events: PageView once on load, InitiateCheckout on every buy button click (then the click
   continues to the checkout), Purchase for the kit order (purchase-<orderId>) and, separately, Purchase for a
   Business Growth Academy one click charge (purchase-<orderId>-club, value 97 or 48.50). */
import { IS_PREVIEW } from "../../preview";

export const META_PIXEL_ID = "2153216365427877";

type Fbq = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[];
  loaded: boolean;
  version: string;
  push: (...args: unknown[]) => void;
};

declare global {
  interface Window {
    fbq?: Fbq;
    _fbq?: Fbq;
  }
}

let started = false;

/** Standard Meta base code, written out so it can run inside React without an inline script. */
export function startPixel() {
  // Preview builds never load the pixel, so preview visits send nothing to Meta.
  if (IS_PREVIEW || started || !META_PIXEL_ID || typeof window === "undefined") return;
  started = true;
  if (!window.fbq) {
    const n = function (...args: unknown[]) {
      if (n.callMethod) n.callMethod(...args);
      else n.queue.push(args);
    } as Fbq;
    n.queue = [];
    n.loaded = true;
    n.version = "2.0";
    n.push = n;
    window.fbq = n;
    if (!window._fbq) window._fbq = n;
    const s = document.createElement("script");
    s.async = true;
    s.src = "https://connect.facebook.net/en_US/fbevents.js";
    document.head.appendChild(s);
  }
  window.fbq("init", META_PIXEL_ID);
  window.fbq("track", "PageView");
}

/* The sales page fires InitiateCheckout on the buy click and leaves this mark, so the checkout page
   does not fire it a second time for the same visit. */
const IC_MARK = "tam.wfk.ic.v1";
const IC_WINDOW_MS = 30 * 60 * 1000;

export function trackInitiateCheckout(value: number) {
  if (!META_PIXEL_ID || typeof window === "undefined" || !window.fbq) return;
  window.fbq("track", "InitiateCheckout", {
    value,
    currency: "USD",
    content_name: "Instant Authority Website and Funnel Kit",
    content_type: "product",
    num_items: 1,
  });
  try {
    window.sessionStorage.setItem(IC_MARK, String(Date.now()));
  } catch {
    /* storage refused: the checkout may fire it once more */
  }
}

/** Checkout page load: fire InitiateCheckout only when the buy click did not already fire it. */
export function trackInitiateCheckoutOnce(value: number) {
  if (typeof window === "undefined") return;
  let fired = false;
  try {
    const at = Number(window.sessionStorage.getItem(IC_MARK) || 0);
    fired = at > 0 && Date.now() - at < IC_WINDOW_MS;
    window.sessionStorage.removeItem(IC_MARK);
  } catch {
    fired = false;
  }
  if (!fired) trackInitiateCheckout(value);
  try {
    window.sessionStorage.removeItem(IC_MARK);
  } catch {
    /* ignore */
  }
}

type PaidOrder = {
  orderId: string;
  amount: number;
  currency: string;
  lines?: { productId: string; priceId: string }[];
};

/** Purchase, once per paid order (deduped by order id, also sent as the Meta event id). */
export function trackPurchaseOnce(order: PaidOrder | null | undefined) {
  if (!order || !order.orderId || !META_PIXEL_ID || typeof window === "undefined" || !window.fbq)
    return;
  const key = `tam.wfk.purchase.${order.orderId}`;
  try {
    if (window.localStorage.getItem(key)) return;
    window.localStorage.setItem(key, String(Date.now()));
  } catch {
    /* storage refused: still send it once on this page */
  }
  window.fbq(
    "track",
    "Purchase",
    {
      value: order.amount,
      currency: (order.currency || "USD").toUpperCase(),
      content_ids: (order.lines ?? []).map((l) => l.productId),
      content_type: "product",
      num_items: (order.lines ?? []).length || 1,
    },
    { eventID: `purchase-${order.orderId}` },
  );
}

/* ---------- Business Growth Academy (one click upsell) Purchase ----------
   A separate Purchase for the Academy charge: value 97 (Academy) or 48.50 (downsell first month), USD,
   event id purchase-<orderId>-club. Its own dedupe keys, so it never touches or repeats the kit Purchase
   (purchase-<orderId>).

   PARKED UNTIL THANK-YOU CONFIRMS IT. The upsell block navigates to the thank-you page the moment the charge
   succeeds, so fbevents.js may never get to send the upsell page's event. The upsell page parks the event in
   localStorage and sends it (once per order). The parked event is NOT cleared there: the thank-you page sends it
   again with the SAME event id (Meta keeps one Purchase per event id, so it never counts twice), then marks the
   order confirmed and clears the park. Once confirmed, nothing sends that order's Academy Purchase again. */
const CLUB_PENDING = "tam.wfk.club.pending.v1";
const clubConfirmedKey = (orderId: string) => `tam.wfk.purchase.${orderId}.club`;
const clubUpsellSentKey = (orderId: string) => `tam.wfk.purchase.${orderId}.club.upsell`;

export type ClubPurchase = { orderId: string; value: number; offer: "club" | "downsell" };

function storageGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function storageSet(key: string, value: string | null) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    /* ignore */
  }
}

function fireClubPurchase(p: ClubPurchase): boolean {
  if (!window.fbq) return false;
  window.fbq(
    "track",
    "Purchase",
    {
      value: p.value,
      currency: "USD",
      content_name:
        p.offer === "downsell" ? "Business Growth Academy, first month half off" : "Business Growth Academy",
      content_type: "product",
      num_items: 1,
    },
    { eventID: `purchase-${p.orderId}-club` }, // same id on both pages: Meta deduplicates
  );
  return true;
}

/** Academy charge succeeded (upsell page): park the event, send it once from this page, keep it parked. */
export function trackClubPurchaseOnce(p: ClubPurchase) {
  if (IS_PREVIEW || !META_PIXEL_ID || typeof window === "undefined" || !p.orderId) return;
  if (storageGet(clubConfirmedKey(p.orderId))) return; // thank-you already confirmed this order
  storageSet(CLUB_PENDING, JSON.stringify(p));
  if (storageGet(clubUpsellSentKey(p.orderId))) return; // already sent from the upsell page (reload)
  startPixel();
  if (fireClubPurchase(p)) storageSet(clubUpsellSentKey(p.orderId), String(Date.now()));
}

/** Thank-you page: resend the parked Academy Purchase with the same event id, then confirm and clear it. */
export function flushClubPurchase() {
  if (IS_PREVIEW || !META_PIXEL_ID || typeof window === "undefined") return;
  let p: ClubPurchase | null = null;
  try {
    const raw = storageGet(CLUB_PENDING);
    const v = raw ? (JSON.parse(raw) as Partial<ClubPurchase>) : null;
    if (v && typeof v.orderId === "string" && v.orderId && typeof v.value === "number")
      p = {
        orderId: v.orderId,
        value: v.value,
        offer: v.offer === "downsell" ? "downsell" : "club",
      };
  } catch {
    p = null;
  }
  if (!p) return;
  if (storageGet(clubConfirmedKey(p.orderId))) {
    storageSet(CLUB_PENDING, null);
    return;
  }
  startPixel();
  // fbq queues the call until fbevents.js loads; the thank-you page stays open, so the queued event goes out.
  if (fireClubPurchase(p)) {
    storageSet(clubConfirmedKey(p.orderId), String(Date.now()));
    storageSet(CLUB_PENDING, null);
  }
}
