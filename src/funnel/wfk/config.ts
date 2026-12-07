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
export const kitPriceId = (p: WfkPhase) =>
  p === "early" ? WFK.KIT_PRICE_EARLY_ID : WFK.KIT_PRICE_REGULAR_ID;
