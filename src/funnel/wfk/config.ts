/* Website Funnel Kit funnel: live configuration.
   Routes: / (sales page, also at /website-funnel-kit), /website-funnel-kit/checkout, /website-funnel-kit/upsell,
   /website-funnel-kit/thank-you. Separate from the Black Friday config in ../config.ts.

   KIT PRICE PHASES
   - "early":   $27 kit.
   - "regular": $50 kit.
   The switch is a date check: EARLY_ENDS_AT is Sunday Dec 6, 2026, 11:59 PM ET.
   FORCE_PHASE ("early" | "regular" | "") overrides the date; leave it empty in production.
   Build-time override for QA only: VITE_WFK_FORCE_PHASE.

   UPSELL (one slot, one click, right after the kit checkout). Permanent since 2026-12-07:
   $97 "Hire Your Digital Chief Growth Officer in 3 Days, Live", with 30 days of hosting and
   Product Champ. There is no date switch any more. The $297 replays product still exists in
   Product Champ and in this project's Payments catalog (product 6b0b1b3c5a049c4a03c7dda0,
   price 6b0b1b455a049c4a03c7e05f), unused.

   PRODUCTS (More -> Payments, project TAM Black Friday). Created in Product Champ on 2026-11-28
   (location 1YuXNjATfxW5vhLfX1pq). They must also be listed in this project's Payments catalog
   before checkout can take money; until then the checkout shows a "Setup needed" note. */

export type WfkPhase = "early" | "regular";

const pick = (envValue: unknown, fallback: string): string =>
  (typeof envValue === "string" && envValue.trim()) || fallback;

export const WFK = {
  EARLY_ENDS_AT: "2026-12-06T23:59:59-05:00",
  FORCE_PHASE: pick(import.meta.env["VITE_WFK_FORCE_PHASE"], "") as WfkPhase | "",

  // $27 / $50 kit (one product, two prices).
  KIT_PRODUCT_ID: "6b0b1b1e6df0c1d4265eb1bb",
  KIT_PRICE_EARLY_ID: "6b0b1b26bfe3475417446893", // $27
  KIT_PRICE_REGULAR_ID: "6b0b1b3c10ff7e533d719ec6", // $50
  // $17 Local Pages order bump.
  BUMP_PRODUCT_ID: "6b0b1b3cbb1defbf4608f23e",
  BUMP_PRICE_ID: "6b0b1b45bfe3475417447393",
  // Permanent one click upsell: the $97 "Hire Your Digital Chief Growth Officer in 3 Days, Live" (same IDs as ../config.ts).
  UPSELL_PRODUCT_ID: "6afdd860c4fb2d0206de6150",
  UPSELL_PRICE_ID: "6b04af7f7fad07d6e6a60fe4",
  UPSELL_AMOUNT: 97,

  // Main pack zip (Google Drive, anyone with the link can view). Thank-you page button for every buyer.
  WFK_DOWNLOAD_URL: "https://drive.google.com/uc?export=download&id=1yhzJ7B4lxHMjHDbR0A1CH08cVr25RzVf",
  // Local Pages bonus zip (Google Drive). Thank-you page shows it only to $17 bump buyers.
  LOCAL_PAGES_DOWNLOAD_URL: "https://drive.google.com/uc?export=download&id=1faOtiL9jZOWD7ZoVrC4DYgErw4H6vPQD",

  PATHS: {
    SALES: "/", // home page; /website-funnel-kit still serves the same page
    CHECKOUT: "/website-funnel-kit/checkout",
    UPSELL: "/website-funnel-kit/upsell",
    THANK_YOU: "/website-funnel-kit/thank-you",
  },
} as const;

export const isDownloadReady = () => !WFK.WFK_DOWNLOAD_URL.startsWith("WFK_");

export function currentPhase(now: number = Date.now()): WfkPhase {
  if (WFK.FORCE_PHASE === "early" || WFK.FORCE_PHASE === "regular") return WFK.FORCE_PHASE;
  return now < Date.parse(WFK.EARLY_ENDS_AT) ? "early" : "regular";
}

export const kitPrice = (p: WfkPhase) => (p === "early" ? 27 : 50);

/* SALES PAGE PRICE PHASE 3 ("late", $97). Added 2026-12-11 for the Ryan Collins style sales page.
   Same date-check method as the $27 -> $50 switch above. At KIT_97_STARTS_AT (Thursday Dec 31, 2026,
   11:59:59 PM ET, -05:00 because ET is on standard time in December) the sales page countdown ends,
   every deadline line comes down and every price shown on the SALES PAGE reads $97.

   currentPhase(), kitPrice() and kitPriceId() above are unchanged (the old pages and the upsell use them).
   The new checkout reads checkoutKit() below, which adds the real $97 price (KIT_PRICE_LATE_ID).

   QA override (build time only): VITE_WFK_FORCE_SALES_PHASE=late | regular. Leave unset in production. */
export type WfkSalesPhase = WfkPhase | "late";

export const WFK_SALES = {
  KIT_97_STARTS_AT: "2026-12-31T23:59:59-05:00",
  LATE_PRICE: 97,
  FORCE_PHASE: pick(import.meta.env["VITE_WFK_FORCE_SALES_PHASE"], "") as WfkSalesPhase | "",
} as const;

export const kit97StartsAtMs = () => Date.parse(WFK_SALES.KIT_97_STARTS_AT);

export function salesPhase(now: number = Date.now()): WfkSalesPhase {
  const f = WFK_SALES.FORCE_PHASE;
  if (f === "early" || f === "regular" || f === "late") return f;
  if (now >= kit97StartsAtMs()) return "late";
  return currentPhase(now);
}

export const salesPrice = (p: WfkSalesPhase) => (p === "late" ? WFK_SALES.LATE_PRICE : kitPrice(p));
export const kitPriceId = (p: WfkPhase) =>
  p === "early" ? WFK.KIT_PRICE_EARLY_ID : WFK.KIT_PRICE_REGULAR_ID;

/* CHECKOUT PRICE PHASE 3 ("late", $97). Added 2026-12-12 (round 2 of the Ryan Collins style funnel).
   The $97 one time price was created in Product Champ on 2026-12-12 on the kit product (KIT_PRODUCT_ID),
   next to the $50 price, which stays untouched and active:
     price 6b1d4225a5b83ce248d5f8ea  "Website Funnel Kit, late price"  $97 USD one_time
   From KIT_97_STARTS_AT (Dec 31, 2026, 11:59:59 PM ET) the new checkout (src/funnel/wfk/v2/checkout.tsx)
   sells this price, using salesPhase() above, so the sales page and the checkout switch together.

   The AI Studio Payments catalog only sells prices that are attached to this project (More > Payments).
   Until the $97 price is attached there, checkoutKit() falls back to the $50 regular price and shows $50,
   so the page never displays one amount and charges another. The fallback is logged in the console. */
export const KIT_PRICE_LATE_ID = "6b1d4225a5b83ce248d5f8ea"; // $97

export type CheckoutKit = { phase: WfkSalesPhase; priceId: string; price: number; fallback: boolean };

/** The kit price the checkout sells right now. `catalogPrices` = price IDs in the project catalog
    (null = unknown; treated as "$97 not attached", so the late phase falls back to $50). */
export function checkoutKit(now: number = Date.now(), catalogPrices: ReadonlySet<string> | null = null): CheckoutKit {
  const phase = salesPhase(now);
  if (phase === "late") {
    // Unknown catalog (null: loading or failed) counts as not attached: sell and show $50, never $97 unconfirmed.
    if (!catalogPrices || !catalogPrices.has(KIT_PRICE_LATE_ID)) {
      return { phase, priceId: WFK.KIT_PRICE_REGULAR_ID, price: kitPrice("regular"), fallback: true };
    }
    return { phase, priceId: KIT_PRICE_LATE_ID, price: WFK_SALES.LATE_PRICE, fallback: false };
  }
  return { phase, priceId: kitPriceId(phase), price: kitPrice(phase), fallback: false };
}
