import { createFileRoute } from "@tanstack/react-router";

import { serverClockNow } from "../funnel/wfk/v2/clock";
import { SalesPageV2 } from "../funnel/wfk/v2/sales";
import { WFK_V2_HEAD_LINKS } from "../funnel/wfk/head";

// Home page = the $50 Instant Authority Website and Funnel Kit sales page (same component as
// /website-funnel-kit). The $97 Hire Your Digital Chief Growth Officer page lives at /digital-cgo
// (/digital-assistant 301s there).
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Instant Authority Website and Funnel Kit | $50 | Truly Authentic Marketing" },
      { property: "og:title", content: "Instant Authority Website and Funnel Kit | $50 | Truly Authentic Marketing" },
      { name: "description", content: "The Instant Authority Website and Funnel Kit: your AI agent builds a professional website and three funnels on accounts you own. One time, $50." },
      { property: "og:description", content: "The Instant Authority Website and Funnel Kit: your AI agent builds a professional website and three funnels on accounts you own. One time, $50." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://hire.trulyauthenticmarketing.com/" },
    ],
    links: [...WFK_V2_HEAD_LINKS, { rel: "canonical", href: "https://hire.trulyauthenticmarketing.com/" }],
  }),
  // Server time for the first render (see ../funnel/wfk/v2/clock.ts): hydration matches, price follows the server clock.
  loader: () => ({ now: serverClockNow() }),
  component: function Page() {
    return <SalesPageV2 serverNow={Route.useLoaderData().now} />;
  },
});
