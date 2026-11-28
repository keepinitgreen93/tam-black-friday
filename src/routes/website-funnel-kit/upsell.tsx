import { createFileRoute } from "@tanstack/react-router";

import { UpsellPage } from "../../funnel/wfk/pages";
import { WFK_HEAD_LINKS } from "../../funnel/wfk/head";

export const Route = createFileRoute("/website-funnel-kit/upsell")({
  head: () => ({
    meta: [
      { title: "One quick offer | Website Funnel Kit" },
      { name: "description", content: "One quick offer before you open your Website Funnel Kit." },
    ],
    links: WFK_HEAD_LINKS,
  }),
  component: UpsellPage,
});
