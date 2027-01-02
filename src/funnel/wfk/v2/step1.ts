/* Step 1 of the order form, browser side: the name rules, the bot check and the save.
   The Worker saves the name and email (KV first, then the Product Champ contact with the tag "iak checkout started") so an
   unfinished order can be followed up. Nothing here holds up the sale: the page waits a short moment, then goes on to
   step 2 whatever happened, and the request keeps trying in the background. Only a name or email the Worker refuses stops
   the buyer. If the bot check does not load or does not pass, the save goes out without it: the Worker then keeps the lead
   as unverified, without the tag, so no emails start.
   This replaces readStep1 and saveStep1 in square.ts. Those copies are unused and were left there on purpose, so the
   payment file did not change in this release. Delete them with the next reviewed payment change. */
import { readAttribution } from "./attribution";
import { CF_ENV } from "./cf-config";
import { CF_URL, checkoutId } from "./square";
import { TEXT_VERSION } from "./text-consent";

/* ---------- First name: the same rules as the Worker (saveLead in src/lead.ts of convertfuse-square) ---------- */
// eslint-disable-next-line no-control-regex
export const cleanName = (v: string) => v.replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 60);
export function nameError(name: string): string {
  if (!name) return "Please enter your first name.";
  if (/[<>@]|:\/\/|www\./i.test(name)) return "Please enter just your first name, without a link or the symbols @ < >.";
  if (!/\p{L}/u.test(name)) return "Please enter your first name using letters.";
  return "";
}

/* ---------- Bot check: Cloudflare Turnstile, managed mode, shown only if a visitor has to tick a box ---------- */
const SITE_KEY = CF_ENV.mode === "sandbox" ? "1x00000000000000000000AA" /* Cloudflare's always pass test key */ : "0x4AAAAAAHOD4UXOvtk-zB9P";
const TOKEN_WAIT_MS = 1200; // only when the buyer is faster than the check
type Turnstile = { render: (el: HTMLElement, o: Record<string, unknown>) => string | undefined; remove: (id: string) => void };
let script: Promise<Turnstile | undefined> | null = null;
const api = () => (window as unknown as { turnstile?: Turnstile }).turnstile;
const load = () =>
  (script ??= new Promise((done) => {
    const s = document.createElement("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    s.async = true;
    s.onload = () => done(api());
    s.onerror = () => {
      script = null; // the next visit to step 1 may try again
      done(undefined);
    };
    document.head.appendChild(s);
  }));

export type BotCheck = { token: () => Promise<string>; stop: () => void };
/** Runs as soon as step 1 is on the page. token() answers "" when there is none in time. Never throws. */
export function startBotCheck(box: HTMLElement): BotCheck {
  let token = "";
  let widget: string | undefined;
  let stopped = false;
  let wake = () => {};
  const set = (t: string) => {
    token = t;
    wake();
  };
  void load()
    .then((t) => {
      if (stopped || !t) return;
      widget = t.render(box, {
        sitekey: SITE_KEY,
        appearance: "interaction-only",
        size: box.clientWidth < 300 ? "compact" : "flexible",
        theme: "light",
        "response-field": false,
        callback: set,
        "expired-callback": () => set(""),
        "error-callback": () => {
          set("");
          return true; // handled: nothing for the buyer to do
        },
        "before-interactive-callback": () => box.classList.add("is-on"),
        "after-interactive-callback": () => box.classList.remove("is-on"),
      });
    })
    .catch(() => {});
  return {
    token: async () => {
      if (!token) await new Promise<void>((done) => ((wake = done), window.setTimeout(done, TOKEN_WAIT_MS)));
      return token;
    },
    stop: () => {
      stopped = true;
      try {
        if (widget) api()?.remove(widget);
      } catch {
        /* already gone */
      }
    },
  };
}

/* ---------- The save ---------- */
const STEP1_KEY = "tam.wfk.step1.v1";
/* phone: E.164 or "". textOk: the permission box. They go to our Worker only, never to Square, Meta or a URL. */
export type Contact = { firstName: string; email: string; phone: string; textOk: boolean };
export type Step1 = Contact & { leadId: string; saved: boolean };
export type Step1Result = "saved" | "not_saved" | "name_invalid" | "email_invalid";
let step1Memory: Step1 | null = null;
const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `s1-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`;

export function readStep1(): Step1 | null {
  try {
    const v = JSON.parse(window.sessionStorage.getItem(STEP1_KEY) ?? "null") as Partial<Step1> | null;
    return v?.leadId && v.firstName && v.email ? { leadId: v.leadId, firstName: v.firstName, email: v.email, phone: v.phone ?? "", textOk: v.textOk === true, saved: v.saved === true } : step1Memory;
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

export async function saveStep1({ firstName, email, phone, textOk }: Contact, botToken: () => Promise<string>): Promise<Step1Result> {
  const old = readStep1();
  const same = old?.firstName === firstName && old.email === email && old.phone === phone && old.textOk === textOk;
  if (same && old.saved) return "saved";
  // The same answers keep their id (a repeat saves nothing twice). New answers get a new id and replace the old ones.
  const s: Step1 = same ? old : { leadId: newId(), firstName, email, phone, textOk, saved: false };
  writeStep1(s);
  const turnstile = await botToken();
  const body = JSON.stringify({ funnel: "wfk", leadId: s.leadId, checkoutId: checkoutId(), firstName, email, phone: phone || undefined, textOk: textOk || undefined, textVersion: textOk ? TEXT_VERSION : undefined, page: window.location.origin + window.location.pathname, attribution: readAttribution(), replaces: same ? undefined : old?.leadId, turnstile });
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
