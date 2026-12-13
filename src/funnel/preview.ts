/* Static preview build switch.
   VITE_BF_PREVIEW=1 (set by scripts/build-static-preview.mjs) builds the pages for the
   Cloudflare Pages preview (tam-bf-2026-preview) with payments, forms and CRM tracking
   switched off. Unset, as in the AI Studio build, nothing here changes.
   The live host (cf-config.ts LIVE_HOSTS) is never a preview, so no preview or sandbox banner can render there. */
import { onLiveHost } from "./wfk/v2/cf-config";

export const IS_PREVIEW = import.meta.env["VITE_BF_PREVIEW"] === "1" && !onLiveHost();

export const PREVIEW_FOOT_NOTE = "Preview build. No payment, form or tracking is connected.";
