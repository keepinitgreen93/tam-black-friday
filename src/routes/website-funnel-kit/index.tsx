import { createFileRoute } from "@tanstack/react-router";

import { SalesPageV2 } from "../../funnel/wfk/v2/sales";
import { WFK_V2_HEAD_LINKS, wfkSalesMeta } from "../../funnel/wfk/head";

export const Route = createFileRoute("/website-funnel-kit/")({
  head: () => ({
    meta: wfkSalesMeta(),
    // Old URL for the kit sales page. Still served; the home page (/) is the canonical copy.
    links: [...WFK_V2_HEAD_LINKS, { rel: "canonical", href: "https://hire.trulyauthenticmarketing.com/" }],
  }),
  component: SalesPageV2,
});
