/* Website Funnel Kit funnel: live configuration.
   Routes: / (sales page, also at /website-funnel-kit), /website-funnel-kit/checkout, /website-funnel-kit/upsell,
   /website-funnel-kit/thank-you. Separate from the Black Friday config in ../config.ts.

   KIT PRICE PHASES (old pages in ../pages.tsx: the upsell page and the rollback sales/checkout pages)
   - "early":   $27 kit.
   - "regular": $50 kit.
   The switch is a date check: EARLY_ENDS_AT is Sunday Dec 6, 2026, 11:59 PM ET. Left as is on purpose:
   the upsell page's Dec 6 deadline line reads currentPhase().
   The LIVE kit price (sales page v2 and checkout v2) is salesPhase()/checkoutKit() below:
   $27 now, $50 from Dec 31, 2026 11:59:59 PM ET (switched 2026-12-12, Chris approved;
   rollback tag pre-27-switch-2026-12-12).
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

  // Kit delivery (2026-12-12): buyers get the Hermes and Grok Bot kits in the Business Growth Academy client area.
  // A Product Champ workflow grants the "Instant Authority Website and Funnel Kit" course on payment and emails the login.
  // The old public Google Drive zip link was removed and that file is now restricted.
  PORTAL_LOGIN_URL: "https://portal.productchamp.io/communities/groups/business-growth-academy/home",
  // Local Pages bonus zip (Google Drive). Thank-you page shows it only to $17 bump buyers.
  LOCAL_PAGES_DOWNLOAD_URL: "https://drive.google.com/uc?export=download&id=1faOtiL9jZOWD7ZoVrC4DYgErw4H6vPQD",

  PATHS: {
    SALES: "/", // home page; /website-funnel-kit still serves the same page
    CHECKOUT: "/website-funnel-kit/checkout",
    UPSELL: "/website-funnel-kit/upsell",
    THANK_YOU: "/website-funnel-kit/thank-you",
  },
} as const;

export function currentPhase(now: number = Date.now()): WfkPhase {
  if (WFK.FORCE_PHASE === "early" || WFK.FORCE_PHASE === "regular") return WFK.FORCE_PHASE;
  return now < Date.parse(WFK.EARLY_ENDS_AT) ? "early" : "regular";
}

export const kitPrice = (p: WfkPhase) => (p === "early" ? 27 : 50);

/* SALES PAGE AND CHECKOUT PHASE ("early" $27 now, "late" $50 from KIT_PRICE_RISES_AT).
   Before it, the sales page shows $27 everywhere with a countdown and
   "goes to $50" lines; from it, the countdown and every deadline line come down and every price reads $50.

   QA override (build time only): VITE_WFK_FORCE_SALES_PHASE=early | late. Leave unset in production. */
export type WfkSalesPhase = "early" | "late";

export const WFK_SALES = {
  KIT_PRICE_RISES_AT: "2026-12-31T23:59:59-05:00", // -05:00: ET is on standard time in December
  NOW_PRICE: 27,
  NEXT_PRICE: 50,
  FORCE_PHASE: pick(import.meta.env["VITE_WFK_FORCE_SALES_PHASE"], "") as WfkSalesPhase | "",
} as const;

export const kitPriceRisesAtMs = () => Date.parse(WFK_SALES.KIT_PRICE_RISES_AT);

export function salesPhase(now: number = Date.now()): WfkSalesPhase {
  const f = WFK_SALES.FORCE_PHASE;
  if (f === "early" || f === "late") return f;
  return now >= kitPriceRisesAtMs() ? "late" : "early";
}

export const salesPrice = (p: WfkSalesPhase) => (p === "late" ? WFK_SALES.NEXT_PRICE : WFK_SALES.NOW_PRICE);
export const kitPriceId = (p: WfkPhase) =>
  p === "early" ? WFK.KIT_PRICE_EARLY_ID : WFK.KIT_PRICE_REGULAR_ID;

/* $97 kit price, created 2026-12-12 on the kit product and attached to this project's catalog.
   NOT USED since the 2026-12-12 switch to $27 now / $50 later. Kept here (and in Product Champ) so it can
   be wired back in; nothing in the funnel reads it. */
export const KIT_PRICE_LATE_ID = "6b1d4225a5b83ce248d5f8ea"; // $97, unused

export type CheckoutKit = { phase: WfkSalesPhase; priceId: string; price: number; fallback: boolean };

/** The kit price the checkout sells right now. `catalogPrices` = price IDs in the project catalog
    (null = unknown; treated as "$50 not attached", so the late phase keeps selling $27 until it is confirmed). */
export function checkoutKit(now: number = Date.now(), catalogPrices: ReadonlySet<string> | null = null): CheckoutKit {
  const phase = salesPhase(now);
  if (phase === "late") {
    if (!catalogPrices || !catalogPrices.has(WFK.KIT_PRICE_REGULAR_ID)) {
      return { phase, priceId: WFK.KIT_PRICE_EARLY_ID, price: WFK_SALES.NOW_PRICE, fallback: true };
    }
    return { phase, priceId: WFK.KIT_PRICE_REGULAR_ID, price: WFK_SALES.NEXT_PRICE, fallback: false };
  }
  return { phase, priceId: WFK.KIT_PRICE_EARLY_ID, price: WFK_SALES.NOW_PRICE, fallback: false };
}
