/* Buyer name and email for the steps after the kit checkout.
   The sealed checkout never stores the buyer (readCheckoutOrder() has no buyer, and with an upsell path the block
   navigates before onSuccess runs). So the kit checkout page copies the name, email and phone the buyer types into
   its own form into sessionStorage (this tab only, cleared when the tab closes). The Accelerator payment form and
   the /foundation application read it back to prefill their fields. Nothing is sent anywhere by this module. */

const KEY = "tam.wfk.buyer.v1";

export type Buyer = { fullName: string; email: string; phone: string };

export function readBuyer(): Buyer | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(KEY);
    const v = raw ? (JSON.parse(raw) as Partial<Buyer>) : null;
    if (!v) return null;
    const b = {
      fullName: typeof v.fullName === "string" ? v.fullName : "",
      email: typeof v.email === "string" ? v.email : "",
      phone: typeof v.phone === "string" ? v.phone : "",
    };
    return b.fullName || b.email ? b : null;
  } catch {
    return null;
  }
}

export function writeBuyer(patch: Partial<Buyer>) {
  try {
    const cur = readBuyer() ?? { fullName: "", email: "", phone: "" };
    window.sessionStorage.setItem(KEY, JSON.stringify({ ...cur, ...patch }));
  } catch {
    /* storage refused: the next form simply starts empty */
  }
}

const FIELD: Record<string, keyof Buyer> = {
  "-fullName": "fullName",
  "-email": "email",
  "-phone": "phone",
};

function fieldOf(el: EventTarget | null): keyof Buyer | null {
  if (!(el instanceof HTMLInputElement) || !el.id) return null;
  for (const suffix of Object.keys(FIELD)) if (el.id.endsWith(suffix)) return FIELD[suffix] ?? null;
  return null;
}

/** Kit checkout: remember what the buyer types into the sealed form's name, email and phone fields. */
export function captureBuyer(host: HTMLElement): () => void {
  const on = (e: Event) => {
    const f = fieldOf(e.target);
    if (f) writeBuyer({ [f]: (e.target as HTMLInputElement).value.trim() });
  };
  host.addEventListener("input", on, true);
  host.addEventListener("change", on, true);
  return () => {
    host.removeEventListener("input", on, true);
    host.removeEventListener("change", on, true);
  };
}

function setInput(el: HTMLInputElement, value: string) {
  if (!value || el.value) return;
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
  if (setter) setter.call(el, value);
  else el.value = value;
  el.dispatchEvent(new Event("input", { bubbles: true }));
  el.dispatchEvent(new Event("change", { bubbles: true }));
}

/** Accelerator form: fill the sealed form's empty name and email fields from the kit checkout, once each. */
export function prefillBuyer(host: HTMLElement): () => void {
  const b = readBuyer();
  if (!b) return () => {};
  const done = new Set<string>();
  const run = () => {
    for (const el of host.querySelectorAll<HTMLInputElement>("input[id]")) {
      const f = fieldOf(el);
      if (!f || done.has(el.id)) continue;
      done.add(el.id);
      setInput(el, b[f]);
    }
  };
  const mo = new MutationObserver(run);
  mo.observe(host, { subtree: true, childList: true });
  run();
  return () => mo.disconnect();
}
