import { createFileRoute } from "@tanstack/react-router";

import { serverClockNow } from "../../funnel/wfk/v2/clock";
import { SalesPageV2 } from "../../funnel/wfk/v2/sales";
import { WFK_V2_HEAD_LINKS } from "../../funnel/wfk/head";

export const Route = createFileRoute("/website-funnel-kit/")({
  head: () => ({
    meta: [
      { title: "Instant Authority Website and Funnel Kit | $50 | Truly Authentic Marketing" },
      { property: "og:title", content: "Instant Authority Website and Funnel Kit | $50 | Truly Authentic Marketing" },
      { name: "description", content: "The Instant Authority Website and Funnel Kit: your AI agent builds a professional website and three funnels on accounts you own. One time, $50." },
      { property: "og:description", content: "The Instant Authority Website and Funnel Kit: your AI agent builds a professional website and three funnels on accounts you own. One time, $50." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://hire.trulyauthenticmarketing.com/" },
    ],
    // Old URL for the kit sales page. Still served; the home page (/) is the canonical copy.
    links: [...WFK_V2_HEAD_LINKS, { rel: "canonical", href: "https://hire.trulyauthenticmarketing.com/" }],
  }),
  // Server time for the first render (see ../../funnel/wfk/v2/clock.ts): hydration matches, price follows the server clock.
  loader: () => ({ now: serverClockNow() }),
  component: function Page() {
    return <SalesPageV2 serverNow={Route.useLoaderData().now} />;
  },
});
