/* ConvertFUSE for Square: browser side. Build flag VITE_CF_WORKER_URL (the ConvertFUSE-Square Worker).
   Unset (AI Studio, live): CF_ENABLED is false and nothing here runs, the sealed Payments blocks stay in charge.
   Set: the kit checkout takes the card ONCE (Square Web Payments SDK token -> Worker /v1/checkout), the Worker keeps the
   card on file, and every upsell is one POST with the signed session token (Worker /v1/upsell, idempotent per order and offer). */

export const CF_URL: string = ((import.meta.env["VITE_CF_WORKER_URL"] as string | undefined) ?? "").replace(/\/$/, "");
export const CF_ENABLED = CF_URL !== "";

const SESSION_KEY = "tam.cf.session.v1";
export type CfSession = { orderId: string; session: string };

export function readCfSession(): CfSession | null {
  if (typeof window === "undefined") return null;
  try {
    const v = JSON.parse(window.sessionStorage.getItem(SESSION_KEY) ?? "null") as Partial<CfSession> | null;
    return v && v.orderId && v.session ? { orderId: v.orderId, session: v.session } : null;
  } catch {
    return null;
  }
}
export function writeCfSession(s: CfSession | null) {
  try {
    if (s) window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(s));
    else window.sessionStorage.removeItem(SESSION_KEY);
  } catch {
    /* storage refused: upsells fall back to the kit page */
  }
}

async function post<T>(path: string, body: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${CF_URL}${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  } catch {
    throw new Error("We could not reach the payment service. Check your connection and try again.");
  }
  const j = (await res.json().catch(() => ({}))) as { error?: string; detail?: string } & Record<string, unknown>;
  if (!res.ok) {
    if (j.error === "square_error") throw new Error("Your card was declined. Please check the details or try another card.");
    if (j.error === "forbidden") throw new Error("Your order session expired. Please start again from the kit page.");
    throw new Error("Something went wrong with the payment. You were not charged twice. Please try again.");
  }
  return j as T;
}

export type CheckoutResult = { ok: true; orderId: string; session: string; cents: number; eventId: string };
export const cfCheckout = (b: { email: string; name: string; phone: string; sourceId: string; bump: boolean }) =>
  post<CheckoutResult>("/v1/checkout", { funnel: "wfk", ...b });

export type UpsellResult = { ok: true; alreadyPaid?: boolean; offerId: string; paymentId: string; eventId: string };
export type OfferId = "academy" | "academy-downsell" | "accelerator" | "accelerator-split";
/** One click: no card. Safe to call twice (refresh, double click): the Worker never charges the same offer twice. */
export async function cfUpsell(offerId: OfferId): Promise<UpsellResult> {
  const s = readCfSession();
  if (!s) throw new Error("Your order session expired. Please start again from the kit page.");
  return post<UpsellResult>("/v1/upsell", { session: s.session, offerId });
}

let sdk: Promise<void> | null = null;
export function loadSquareSdk(): Promise<void> {
  if (typeof window === "undefined") return Promise.reject(new Error("no window"));
  if ((window as unknown as { Square?: unknown }).Square) return Promise.resolve();
  sdk ??= new Promise<void>((ok, fail) => {
    const s = document.createElement("script");
    s.src = "https://sandbox.web.squarecdn.com/v1/square.js"; // SANDBOX SDK. The live build swaps this for web.squarecdn.com.
    s.async = true;
    s.onload = () => ok();
    s.onerror = () => fail(new Error("The card field could not load."));
    document.head.appendChild(s);
  });
  return sdk;
}
export async function cfConfig(): Promise<{ applicationId: string; locationId: string }> {
  const r = await fetch(`${CF_URL}/v1/config`);
  return r.json();
}
