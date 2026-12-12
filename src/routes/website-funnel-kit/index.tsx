import { createFileRoute } from "@tanstack/react-router";

import { serverClockNow } from "../../funnel/wfk/v2/clock";
import { SalesPageV2 } from "../../funnel/wfk/v2/sales";
import { WFK_V2_HEAD_LINKS, wfkSalesMeta } from "../../funnel/wfk/head";

export const Route = createFileRoute("/website-funnel-kit/")({
  head: ({ loaderData }) => ({
    meta: wfkSalesMeta(loaderData?.now),
    // Old URL for the kit sales page. Still served; the home page (/) is the canonical copy.
    links: [...WFK_V2_HEAD_LINKS, { rel: "canonical", href: "https://hire.trulyauthenticmarketing.com/" }],
  }),
  // Server time for the first render (see ../../funnel/wfk/v2/clock.ts): hydration matches, price follows the server clock.
  loader: () => ({ now: serverClockNow() }),
  component: function Page() {
    return <SalesPageV2 serverNow={Route.useLoaderData().now} />;
  },
});
