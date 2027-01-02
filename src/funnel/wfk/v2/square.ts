/* ConvertFUSE for Square: browser side. Worker URL and Square IDs come from cf-config.ts (committed, public), picked by
   build mode: preview build = sandbox Worker, every other build = production Worker. VITE_CF_WORKER_URL=off is the kill
   switch: CF_ENABLED is false, nothing here runs and the sealed HighLevel Payments blocks stay in charge (rollback state).
   Enabled: the kit checkout takes the card ONCE (Square Web Payments SDK token -> Worker /v1/checkout), the Worker keeps the
   card on file, and every upsell is one POST with the signed session token (Worker /v1/upsell, idempotent per order and offer). */

import { readAttribution } from "./attribution";
import { CF_DISABLED, CF_ENV, onLiveHost, type CfMode } from "./cf-config";

export const CF_URL: string = CF_DISABLED ? "" : CF_ENV.workerUrl.replace(/\/$/, "");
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

/* One checkout id per checkout page, kept in sessionStorage. The Worker uses it as the order id and derives every Square
   idempotency key of the kit charge from it, so pressing Pay again (or a reload) after a lost response can never charge
   twice: the Worker returns the first payment. Only a real decline (card_declined) gets a new id, so the next try can pay. */
const CHECKOUT_ID_KEY = "tam.cf.checkout-id.v1";
const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `ck-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`;
let memoryId = "";
export function checkoutId(rotate = false): string {
  try {
    const have = window.sessionStorage.getItem(CHECKOUT_ID_KEY);
    if (have && !rotate) return have;
    const id = newId();
    window.sessionStorage.setItem(CHECKOUT_ID_KEY, id);
    return id;
  } catch {
    return (memoryId = rotate || !memoryId ? newId() : memoryId);
  }
}
export function clearCheckoutId() {
  try {
    window.sessionStorage.removeItem(CHECKOUT_ID_KEY);
  } catch {
    /* ignore */
  }
  memoryId = "";
}

export class CfError extends Error {
  constructor(
    message: string,
    public code: string,
    public cents?: number,
  ) {
    super(message);
  }
}

async function post<T>(path: string, body: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${CF_URL}${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  } catch {
    throw new CfError("We could not reach the payment service. Check your connection, then press the button again. A retry never charges you twice.", "network");
  }
  const j = (await res.json().catch(() => ({}))) as { error?: string; detail?: string; cents?: number } & Record<string, unknown>;
  if (!res.ok) {
    const code = j.error ?? "unknown";
    if (code === "card_declined") throw new CfError("Your card was declined. Please check the details or try another card.", code);
    if (code === "in_progress") throw new CfError("Your payment is already going through. Give it a moment, then refresh this page.", code);
    if (code === "forbidden") throw new CfError("Your order session expired. Please start again from the kit page.", code);
    if (code === "price_changed") throw new CfError("The price on this page is out of date. We updated it. Please check your total and press Pay again.", code, j.cents);
    if (code === "checkout_used") throw new CfError("This order is already paid. Taking you to your next step now.", code);
    if (code === "rate_limited") throw new CfError("Too many tries in a short time. Please wait 10 minutes, then try again.", code);
    // Unknown outcome (timeout, service error). The retry uses the same checkout id or offer key, so it cannot charge twice.
    throw new CfError("We could not confirm your payment. Please press the button again in a moment. A retry never charges you twice.", code);
  }
  return j as T;
}

export type CheckoutResult = { ok: true; orderId: string; session: string; cents: number; eventId: string; alreadyPaid?: boolean };
/** expectedCents: the total this page showed. The Worker charges its own price and refuses a mismatch (price_changed). */
export async function cfCheckout(b: { email: string; name: string; phone: string; sourceId: string; bump: boolean; expectedCents: number }) {
  try {
    const r = await post<CheckoutResult>("/v1/checkout", { funnel: "wfk", checkoutId: checkoutId(), attribution: readAttribution(), ...b });
    clearCheckoutId(); // paid: a new purchase later in this tab gets its own id
    return r;
  } catch (e) {
    if (e instanceof CfError && e.code === "card_declined") checkoutId(true); // nothing was charged: the next try is a new attempt
    throw e;
  }
}

/* ---------- Step 1 of the order form: first name and email ----------
   The Worker saves them (KV first, then the Product Champ contact with the tag "iak checkout started") so an unfinished
   order can be followed up. It never holds up the sale: the page waits a short moment, then goes on to step 2 whatever
   happened, and the request keeps trying in the background. Only a name or email the Worker refuses stops the buyer. */
const STEP1_KEY = "tam.wfk.step1.v1";
export type Step1 = { leadId: string; firstName: string; email: string; saved: boolean };
export type Step1Result = "saved" | "not_saved" | "name_invalid" | "email_invalid";
let step1Memory: Step1 | null = null;

export function readStep1(): Step1 | null {
  try {
    const v = JSON.parse(window.sessionStorage.getItem(STEP1_KEY) ?? "null") as Partial<Step1> | null;
    return v?.leadId && v.firstName && v.email ? { leadId: v.leadId, firstName: v.firstName, email: v.email, saved: v.saved === true } : step1Memory;
  } catch {
    return step1Memory;
  }
}
function writeStep1(s: Step1) {
  step1Memory = s;
  try {
    window.sessionStorage.setItem(STEP1_KEY, JSON.stringify(s));
  } catch {
    /* storage refused: a reload starts at step 1 again */
  }
}

export async function saveStep1(firstName: string, email: string): Promise<Step1Result> {
  const old = readStep1();
  const same = old?.firstName === firstName && old.email === email;
  if (same && old.saved) return "saved";
  // The same answers keep their id (a repeat saves nothing twice). New answers get a new id and replace the old ones.
  const s: Step1 = same ? old : { leadId: newId(), firstName, email, saved: false };
  writeStep1(s);
  const body = JSON.stringify({ funnel: "wfk", leadId: s.leadId, checkoutId: checkoutId(), firstName, email, attribution: readAttribution(), replaces: same ? undefined : old?.leadId });
  for (const wait of [0, 3000, 10000]) {
    if (wait) await new Promise((r) => window.setTimeout(r, wait));
    if (readStep1()?.leadId !== s.leadId) return "not_saved"; // the buyer changed the answers meanwhile
    try {
      const res = await fetch(`${CF_URL}/v1/lead`, { method: "POST", headers: { "content-type": "application/json" }, body, keepalive: true });
      const j = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (res.ok && j.ok) {
        if (readStep1()?.leadId === s.leadId) writeStep1({ ...s, saved: true });
        return "saved";
      }
      if (j.error === "name_invalid" || j.error === "email_invalid") return j.error;
      if (res.status < 500 && res.status !== 429) return "not_saved";
    } catch {
      /* no connection: try again */
    }
  }
  return "not_saved";
}

export type UpsellResult = { ok: true; alreadyPaid?: boolean; offerId: string; paymentId: string; eventId: string };
export type OfferId = "academy" | "academy-downsell" | "accelerator" | "accelerator-split";
/** One click: no card. Safe to call twice (refresh, double click): the Worker never charges the same offer twice. */
export async function cfUpsell(offerId: OfferId): Promise<UpsellResult> {
  const s = readCfSession();
  if (!s) throw new Error("Your order session expired. Please start again from the kit page.");
  return post<UpsellResult>("/v1/upsell", { session: s.session, offerId });
}

export type PaidItem = { id: string; cents: number };
/** What this order bought so far (thank-you page). Needs the signed session from the kit checkout. */
export async function cfOrder(): Promise<{ ok: true; orderId: string; items: PaidItem[] }> {
  const s = readCfSession();
  if (!s) throw new Error("no session");
  return post("/v1/order", { session: s.session });
}

export type { CfMode };
export type CfConfig = { applicationId: string; locationId: string; mode: CfMode };

/* Which Square the build may use is decided by the build mode (cf-config.ts), never by anything in the URL.
   The Worker's /v1/config must report exactly the committed mode, application ID and location ID, and a live host
   only ever accepts production. Any mismatch: the card field refuses to load, so a preview can never take a real
   payment and the live site can never run on test cards. */
export async function cfConfig(): Promise<CfConfig> {
  const r = await fetch(`${CF_URL}/v1/config`);
  const c = (await r.json()) as CfConfig;
  const ok =
    r.ok &&
    c.mode === CF_ENV.mode &&
    c.applicationId === CF_ENV.applicationId &&
    c.locationId === CF_ENV.locationId &&
    (!onLiveHost() || c.mode === "production");
  if (!ok) throw new Error("The card field could not load.");
  return { applicationId: CF_ENV.applicationId, locationId: CF_ENV.locationId, mode: CF_ENV.mode };
}

let sdk: Promise<void> | null = null;
export function loadSquareSdk(mode: CfMode): Promise<void> {
  if (typeof window === "undefined") return Promise.reject(new Error("no window"));
  if ((window as unknown as { Square?: unknown }).Square) return Promise.resolve();
  sdk ??= new Promise<void>((ok, fail) => {
    const s = document.createElement("script");
    s.src = mode === "production" ? "https://web.squarecdn.com/v1/square.js" : "https://sandbox.web.squarecdn.com/v1/square.js";
    s.async = true;
    s.onload = () => ok();
    s.onerror = () => fail(new Error("The card field could not load."));
    document.head.appendChild(s);
  });
  return sdk;
}
