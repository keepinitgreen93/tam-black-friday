import { createFileRoute } from "@tanstack/react-router";

import { CheckoutPage } from "../../funnel/wfk/pages";
import { WFK_HEAD_LINKS } from "../../funnel/wfk/head";

export const Route = createFileRoute("/website-funnel-kit/checkout")({
  head: () => ({
    meta: [
      { title: "Checkout | Instant Authority Kit" },
      { name: "description", content: "Order the Instant Authority Kit. Instant delivery. All sales final." },
    ],
    links: WFK_HEAD_LINKS,
  }),
  component: CheckoutPage,
});
