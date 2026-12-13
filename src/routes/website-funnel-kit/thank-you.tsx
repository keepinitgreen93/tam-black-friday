import { createFileRoute } from "@tanstack/react-router";

// v2 look since 2026-12-13 (src/funnel/wfk/v2/thankyou.tsx). Rollback: the old page is still ThankYouPage in ../../funnel/wfk/pages with WFK_HEAD_LINKS.
import { ThankYouPageV2 } from "../../funnel/wfk/v2/thankyou";
import { WFK_V2_HEAD_LINKS } from "../../funnel/wfk/head";

export const Route = createFileRoute("/website-funnel-kit/thank-you")({
  head: () => ({
    meta: [
      { title: "Your Instant Authority Kit | Order confirmed" },
      { name: "description", content: "Your order is confirmed. Check your email for your login." },
    ],
    links: WFK_V2_HEAD_LINKS,
  }),
  component: ThankYouPageV2,
});
