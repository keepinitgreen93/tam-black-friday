/* Website Funnel Kit funnel: live configuration.
   Routes: /website-funnel-kit, /website-funnel-kit/checkout, /website-funnel-kit/upsell,
   /website-funnel-kit/thank-you. Separate from the Black Friday config in ../config.ts.

   PRICE PHASES
   - "early":   $27 kit, $97 upsell (Hire Your AI Agent in 3 Days, Live).
   - "regular": $50 kit, $297 one time upsell (replays).
   The switch is a date check: EARLY_ENDS_AT is Sunday Dec 6, 2026, 11:59 PM ET.
   FORCE_PHASE ("early" | "regular" | "") overrides the date; leave it empty in production.
   Build-time override for QA only: VITE_WFK_FORCE_PHASE.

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
  // One click upsell through Dec 6: the EXISTING $97 "Hire Your AI Agent in 3 Days, Live" (same IDs as ../config.ts).
  UPSELL_EARLY_PRODUCT_ID: "6afdd860c4fb2d0206de6150",
  UPSELL_EARLY_PRICE_ID: "6b04af7f7fad07d6e6a60fe4",
  // One click upsell from Dec 7: $297 one time, replays.
  UPSELL_REGULAR_PRODUCT_ID: "6b0b1b3c5a049c4a03c7dda0",
  UPSELL_REGULAR_PRICE_ID: "6b0b1b455a049c4a03c7e05f",

  // Main pack zip (Google Drive, anyone with the link can view). Thank-you page button for every buyer.
  WFK_DOWNLOAD_URL: "https://drive.google.com/uc?export=download&id=1yhzJ7B4lxHMjHDbR0A1CH08cVr25RzVf",
  // Local Pages bonus zip (Google Drive). Thank-you page shows it only to $17 bump buyers.
  LOCAL_PAGES_DOWNLOAD_URL: "https://drive.google.com/uc?export=download&id=1faOtiL9jZOWD7ZoVrC4DYgErw4H6vPQD",

  // Product Champ trial: Growth Challenger Pass, 30 days free, then $297 a month.
  PRODUCT_CHAMP_TRIAL_URL: "https://buy.stripe.com/6oUdR95Pp4wl4Jd2oi7g40a",

  PATHS: {
    SALES: "/website-funnel-kit",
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
export const upsellRef = (p: WfkPhase) =>
  p === "early"
    ? { productId: WFK.UPSELL_EARLY_PRODUCT_ID, priceId: WFK.UPSELL_EARLY_PRICE_ID, amount: 97 }
    : { productId: WFK.UPSELL_REGULAR_PRODUCT_ID, priceId: WFK.UPSELL_REGULAR_PRICE_ID, amount: 297 };
