/* Ad attribution: where this buyer came from (UTM tags and Meta's fbclid).
   Captured on the first kit page a visitor lands on, kept in localStorage for 30 days, sent once with the kit payment.
   The ConvertFUSE-Square Worker stores it on the order and writes it to the buyer's Product Champ contact.
   The newest tagged visit wins. An untagged visit never erases an earlier tagged one. */
const KEY = "tam.wfk.attr.v1";
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
const PARAMS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid"] as const;

export type Attribution = Partial<Record<(typeof PARAMS)[number] | "landing_path" | "captured_at", string>>;

export function captureAttribution() {
  if (typeof window === "undefined") return;
  const q = new URLSearchParams(window.location.search);
  const a: Attribution = {};
  for (const k of PARAMS) {
    const v = q.get(k)?.trim();
    if (v) a[k] = v.slice(0, 500);
  }
  if (!Object.keys(a).length) return;
  const old = readAttribution();
  // The query string is passed on to the checkout: same tags there means same visit, so keep the first landing page.
  if (old && PARAMS.every((k) => old[k] === a[k])) return;
  a.landing_path = window.location.pathname;
  a.captured_at = new Date().toISOString();
  try {
    window.localStorage.setItem(KEY, JSON.stringify(a));
  } catch {
    /* storage refused: the sale still goes through, only without its ad source */
  }
}

export function readAttribution(): Attribution | undefined {
  try {
    const a = JSON.parse(window.localStorage.getItem(KEY) ?? "null") as Attribution | null;
    return a && Date.now() - Date.parse(a.captured_at ?? "") < MAX_AGE_MS ? a : undefined;
  } catch {
    return undefined;
  }
}
