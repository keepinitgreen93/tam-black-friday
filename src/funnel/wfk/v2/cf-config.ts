/* ConvertFUSE for Square: PUBLIC payment config, committed on purpose.
   Why not .env.production: AI Studio builds from the GitHub repo and it is not verified that its build reads
   .env.production (it regenerates .env for its own Payments). So the IDs live here and the build mode picks them:
   - preview build (VITE_BF_PREVIEW=1, only set by scripts/build-wfk-preview.mjs): Square SANDBOX via the dev Worker.
   - every other build (AI Studio preview and publish, `vite build`, `vite dev`): the production Worker and live Square.
   Everything here is public (a Worker URL, a Square application ID and a location ID; the browser sees them anyway).
   No secret belongs in this file: access tokens and signing keys live only in the Worker's Cloudflare secrets.
   Kill switch: build with VITE_CF_WORKER_URL=off to fall back to the HighLevel native checkout (the rollback state). */

export type CfMode = "sandbox" | "production";
export type CfEnv = { workerUrl: string; applicationId: string; locationId: string; mode: CfMode };

export const CF_PRODUCTION: CfEnv = {
  workerUrl: "https://convertfuse-square.ciglesia.workers.dev",
  applicationId: "sq0idp-h8cKmHX6oHge0CsQ2AX8GA",
  locationId: "LXRK3QZ3QRHGD",
  mode: "production",
};

export const CF_SANDBOX: CfEnv = {
  workerUrl: "https://convertfuse-square-dev.ciglesia.workers.dev",
  applicationId: "sandbox-sq0idb-gaIkBRV-iRmDgJljSwDYIg",
  locationId: "LB39GNXNZMY8G",
  mode: "sandbox",
};

/** Hosts that are always live: never sandbox, never a preview banner, whatever the build says. */
export const LIVE_HOSTS: readonly string[] = ["hire.trulyauthenticmarketing.com", "www.hire.trulyauthenticmarketing.com"];

export function onLiveHost(): boolean {
  return typeof window !== "undefined" && LIVE_HOSTS.includes(window.location.hostname.toLowerCase());
}

const previewFlag = import.meta.env["VITE_BF_PREVIEW"] === "1";
const killSwitch = String(import.meta.env["VITE_CF_WORKER_URL"] ?? "").trim().toLowerCase() === "off";

/** The Square environment this build may use. A preview build only ever on a non live host. */
export const CF_ENV: CfEnv = previewFlag && !onLiveHost() ? CF_SANDBOX : CF_PRODUCTION;
export const CF_DISABLED = killSwitch;
