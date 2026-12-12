/* Meta Pixel for the kit sales page.
   ID: TAM's existing default pixel 2153216365427877 ("Truly Authentic Marketing / default").
   Source: Company Brain brain/tools/adkit.md ("Default Pixel ID") and the TAM events page
   (events.trulyauthenticmarketing.com Base.astro), where it already fires PageView and Lead.
   No new pixel was created. Set META_PIXEL_ID to "" to switch the pixel off.

   Events: PageView once on load, InitiateCheckout on every buy button click (then the click
   continues to the checkout). */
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
