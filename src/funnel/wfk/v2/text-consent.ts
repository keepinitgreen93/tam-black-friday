/* Best number to reach the buyer, and the permission beside it (step 1 of the order form). Both are optional.
   The words are proof of consent. Never edit a version that has been live: add a new version here and in TEXT_WORDING in
   src/lead.ts of convertfuse-square, which stores the exact words with every yes. The two must match, letter for letter. */
export const TEXT_VERSION = "iak-text-2027-01-02";
export const TEXT_BEFORE_LINKS =
  "Yes, Truly Authentic Marketing may send me reminder and marketing texts and calls about this order at the number above. They may be automated, written by AI, or use an AI or prerecorded voice. Consent is not required to buy. Message frequency varies. Message and data rates may apply. Reply STOP to opt out or HELP for help. See our ";
export const TERMS_URL = "https://trulyauthenticmarketing.com/terms-of-service";
export const PRIVACY_URL = "https://trulyauthenticmarketing.com/privacy-policy";

const digits = (v: string) => v.replace(/\D/g, "").replace(/^1(?=\d)/, "");

/** The same rule as usPhone in the Worker: a US or Canada number, or "". */
export function cleanPhone(v: string): string {
  if (/[^\d\s().+\-\u2010-\u2015]/.test(v)) return "";
  const d = digits(v);
  return /^[2-9]\d{2}[2-9]\d{6}$/.test(d) && !/^.11/.test(d) ? `+1${d}` : "";
}

/** (203) 555-0123 while typing. Anything that cannot be a US number is left as typed. */
export function formatPhone(v: string): string {
  const d = digits(v);
  if (/[^\d\s().+\-\u2010-\u2015]/.test(v) || d.length > 10 || /^\s*\+(?!1)/.test(v)) return v;
  if (d.length < 4) return d;
  return d.length < 7 ? `(${d.slice(0, 3)}) ${d.slice(3)}` : `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
}

/* Meta's pixel reads every form field, both with field.value and with new FormData(form), and sends a scrambled copy of a phone
   number (seen 2027-01-02: udff[ph]). The number must not go to Meta, so once this script runs the field has no name (FormData
   then skips it; StepOne.tsx does that part, because React writes the name back on every render) and answers "" to any other script. Only readPhone sees what is typed. Without the script nothing is hidden and
   a plain form post still sends it. Check after any change here: scripts/qa/phone-privacy.py. */
const native = () => Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!;
export const readPhone = (el: HTMLInputElement): string => native().get!.call(el) as string;
export const writePhone = (el: HTMLInputElement, v: string) => native().set!.call(el, v);
export function hidePhone(el: HTMLInputElement) {
  Object.defineProperty(el, "value", { configurable: true, get: () => "", set: (v: string) => writePhone(el, v) });
}
