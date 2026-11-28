import { createFileRoute } from "@tanstack/react-router";

import { ThankYouPage } from "../../funnel/wfk/pages";
import { WFK_HEAD_LINKS } from "../../funnel/wfk/head";

export const Route = createFileRoute("/website-funnel-kit/thank-you")({
  head: () => ({
    meta: [
      { title: "Your Instant Authority Kit | Download and start" },
      { name: "description", content: "Download your Instant Authority Kit and start your first build." },
    ],
    links: WFK_HEAD_LINKS,
  }),
  component: ThankYouPage,
});
