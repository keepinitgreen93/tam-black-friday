/* Meta Pixel for the kit sales page.
   ID: TAM's existing default pixel 2153216365427877 ("Truly Authentic Marketing / default").
   Source: Company Brain brain/tools/adkit.md ("Default Pixel ID") and the TAM events page
   (events.trulyauthenticmarketing.com Base.astro), where it already fires PageView and Lead.
   No new pixel was created. Set META_PIXEL_ID to "" to switch the pixel off.

   Events: PageView once on load, InitiateCheckout on every buy button click (then the click
   continues to the checkout). */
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
  if (started || !META_PIXEL_ID || typeof window === "undefined") return;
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

export function trackInitiateCheckout(value: number) {
  if (!META_PIXEL_ID || typeof window === "undefined" || !window.fbq) return;
  window.fbq("track", "InitiateCheckout", {
    value,
    currency: "USD",
    content_name: "Instant Authority Website and Funnel Kit",
    content_type: "product",
    num_items: 1,
  });
}
