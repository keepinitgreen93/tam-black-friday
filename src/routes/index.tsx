import { createFileRoute } from "@tanstack/react-router";

import { serverClockNow } from "../funnel/wfk/v2/clock";
import { SalesPageV2 } from "../funnel/wfk/v2/sales";
import { WFK_V2_HEAD_LINKS, wfkSalesMeta } from "../funnel/wfk/head";

// Home page = the $27 (from Dec 31, 2026 11:59:59 PM ET, $50) Instant Authority Website and Funnel Kit sales page (same component as
// /website-funnel-kit). /digital-cgo is the kit's one click upsell, the Business Growth Academy (/digital-assistant 301s there).
// The retired $97 live build page is still served at /install.
export const Route = createFileRoute("/")({
  head: ({ loaderData }) => ({
    meta: wfkSalesMeta(loaderData?.now),
    links: [...WFK_V2_HEAD_LINKS, { rel: "canonical", href: "https://hire.trulyauthenticmarketing.com/" }],
  }),
  // Server time for the first render (see ../funnel/wfk/v2/clock.ts): hydration matches, price follows the server clock.
  loader: () => ({ now: serverClockNow() }),
  component: function Page() {
    return <SalesPageV2 serverNow={Route.useLoaderData().now} />;
  },
});
