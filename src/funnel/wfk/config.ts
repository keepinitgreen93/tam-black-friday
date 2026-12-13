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

   UPSELL (one slot, one click, right after the kit checkout). From 2026-12-12 (branch club-upsell):
   the Business Growth Academy, $97 a month, at /digital-cgo (src/funnel/wfk/v2/club.tsx), with a same page
   downsell of $48.50 for the first month then $97 a month. Price IDs: CLUB_PRICE_ID and
   CLUB_DOWNSELL_PRICE_ID below. The retired $97 one time live build (UPSELL_* below) and the $297
   replays product (6b0b1b3c5a049c4a03c7dda0 / 6b0b1b455a049c4a03c7e05f) stay in Product Champ, unused.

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
  // RETIRED one click upsell (until 2026-12-12): the $97 one time "Hire Your Digital Chief Growth Officer in 3 Days, Live".
  // Nothing in the kit funnel reads these any more; kept for reference and rollback.
  UPSELL_PRODUCT_ID: "6afdd860c4fb2d0206de6150",
  UPSELL_PRICE_ID: "6b04af7f7fad07d6e6a60fe4",
  UPSELL_AMOUNT: 97,

  // Kit delivery (2026-12-13): kit buyers get ONLY the "Instant Authority Website and Funnel Kit" course in the client
  // portal, never the Business Growth Academy community (premium, Academy and Product Champ members only).
  // Product Champ workflows f1580dd7 and 9c5bd6c8 grant the course and email a client portal login link.
  // Logged out, this URL lands on the portal login and returns to the kit course after sign in.
  // The old public Google Drive zip link was removed and that file is now restricted.
  PORTAL_LOGIN_URL: "https://portal.productchamp.io/courses/products/36a65019-5d68-48e7-b2fe-75ffeb6d843b",
  // Business Growth Academy community home. Only the retired /thank-you redirect uses it (unchanged behavior).
  ACADEMY_COMMUNITY_URL: "https://portal.productchamp.io/communities/groups/business-growth-academy/home",
  // Local Pages bonus zip (Google Drive). Thank-you page shows it only to $17 bump buyers.
  LOCAL_PAGES_DOWNLOAD_URL: "https://drive.google.com/uc?export=download&id=1faOtiL9jZOWD7ZoVrC4DYgErw4H6vPQD",

  PATHS: {
    SALES: "/", // home page; /website-funnel-kit still serves the same page
    CHECKOUT: "/website-funnel-kit/checkout",
    // The kit checkout hands its one click token to this page (PaymentCheckoutBlock upsellPath).
    UPSELL: "/digital-cgo",
    // Old upsell path: still serves the same Academy page, so an in flight buyer never lands on a 404.
    UPSELL_LEGACY: "/website-funnel-kit/upsell",
    THANK_YOU: "/website-funnel-kit/thank-you",
    // Step after the Academy (yes or no): the $997 2027 Growth Accelerator (src/funnel/wfk/v2/accelerator.tsx).
    ACCELERATOR: "/growth-accelerator",
    // Step after an Accelerator "no": the AI Growth Foundation application (the existing /foundation page).
    FOUNDATION: "/foundation",
  },
} as const;

/* 2027 GROWTH ACCELERATOR (the step after the Academy, branch accelerator-step, 2026-12-12).
   Live IDs read from the public /items catalog (project 1794979071005660821) on 2026-12-12:
     product 6b04af7fd86ba9a7bf202974 "2027 Growth Accelerator", price 6b04af7f821bd6411d26f139 = $997 one time
     product 6b166ce1ca17d70c161f309c "2027 Growth Accelerator - 3 Payment Plan",
       price 6b166ce1398668c300250c01 = $347 a month, 3 payments ($1,041)
   The old 6 x $197 plan (6b04af8c...) stays in the catalog, unused. Pixel values: GA_VALUE and GA_PLAN_VALUE. */
export const GA_PRICE_ID: string = "6b04af7f821bd6411d26f139";
export const GA_PLAN_PRICE_ID: string = "6b166ce1398668c300250c01";
export const GA_VALUE = 997;
export const GA_PLAN_VALUE = 347;

/* DIGITAL CGO CLUB (the one click upsell after the kit checkout).
   Price IDs come from this project's Payments catalog (public /items catalog, project 1794979071005660821).
   The page resolves each price's product from the live catalog. If a price is empty here or missing from the
   catalog, that offer's buy buttons are hidden and a quiet "Continue to your kit" link shows instead.
   Pixel values (Purchase on a successful Academy charge) are CLUB_VALUE and CLUB_DOWNSELL_VALUE. */
export const CLUB_PRICE_ID: string = "6b1d7f000df1339d52cdbf28"; // $97 a month (product 6b1d7ef1606c296154f8e150 "Business Growth Academy")
export const CLUB_DOWNSELL_PRICE_ID: string = "6b1d7f00e35ff8f5911ff202"; // $97 a month, 30 day trial + $48.50 setup fee = $48.50 today, then $97 a month
export const CLUB_VALUE = 97;
export const CLUB_DOWNSELL_VALUE = 48.5;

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
