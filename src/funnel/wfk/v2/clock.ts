/* Server corrected clock for the kit sales page and checkout.

   Each route's loader returns { now } (serverClockNow()). The first render on the server AND in the browser
   uses that one value, so hydration always matches (no React #418 when a visitor's clock is off or the
   deadline passes while the page loads). After hydration, effects read correctedNow():
     Date.now() + (serverNow - clientNowAtLoad)
   so the price phase and the checkout price follow the server's clock, not the device clock.

   Static preview (IS_PREVIEW): the HTML is rendered once at build time, so its `now` is the build time,
   not the visit time. There the offset stays 0 (the device clock is used after hydration); the first
   render still uses the baked value, so hydration still matches. */
import { IS_PREVIEW } from "../../preview";

let offset = 0;
let synced = false;

/** Loader value. On the server: the server's clock. On a client side navigation: the corrected clock. */
export function serverClockNow(): number {
  return typeof window === "undefined" ? Date.now() : correctedNow();
}

/** Record the server time from the first loader payload this page load saw (once per page load). */
export function syncServerClock(serverNow: number): void {
  if (synced || typeof window === "undefined" || !Number.isFinite(serverNow)) return;
  synced = true;
  if (IS_PREVIEW) return;
  offset = serverNow - Date.now();
}

/** Current time on the server's clock (browser only; equals Date.now() on the server). */
export function correctedNow(): number {
  return Date.now() + offset;
}
