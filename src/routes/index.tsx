import { createFileRoute } from "@tanstack/react-router";

import { SalesPageV2 } from "../funnel/wfk/v2/sales";
import { WFK_V2_HEAD_LINKS, wfkSalesMeta } from "../funnel/wfk/head";

// Home page = the $27 Instant Authority Website and Funnel Kit sales page (same component as
// /website-funnel-kit). /digital-cgo is the kit's one click upsell, the Business Growth Academy (/digital-assistant 301s there).
// The retired $97 live build page is still served at /install.
export const Route = createFileRoute("/")({
  head: () => ({
    meta: wfkSalesMeta(),
    links: [...WFK_V2_HEAD_LINKS, { rel: "canonical", href: "https://hire.trulyauthenticmarketing.com/" }],
  }),
  component: SalesPageV2,
});
