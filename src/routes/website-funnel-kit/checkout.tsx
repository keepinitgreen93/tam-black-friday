import { createFileRoute } from "@tanstack/react-router";

import { serverClockNow } from "../../funnel/wfk/v2/clock";
import { CheckoutPageV2 } from "../../funnel/wfk/v2/checkout";
import { WFK_V2_HEAD_LINKS } from "../../funnel/wfk/head";

// Checkout v2 (Ryan Collins style around the same sealed payment block). Rollback: import CheckoutPage from
// "../../funnel/wfk/pages" and WFK_HEAD_LINKS from "../../funnel/wfk/head" again.
export const Route = createFileRoute("/website-funnel-kit/checkout")({
  head: () => ({
    meta: [
      { title: "Checkout | Instant Authority Kit" },
      {
        name: "description",
        content: "Order the Instant Authority Kit. Instant delivery. All sales final.",
      },
    ],
    links: WFK_V2_HEAD_LINKS,
  }),
  // Server time for the first render (see ../../funnel/wfk/v2/clock.ts): hydration matches, price follows the server clock.
  loader: () => ({ now: serverClockNow() }),
  component: function Page() {
    return <CheckoutPageV2 serverNow={Route.useLoaderData().now} />;
  },
});
