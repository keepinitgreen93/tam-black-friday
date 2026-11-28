import { createFileRoute } from "@tanstack/react-router";

import { SalesPage } from "../../funnel/wfk/pages";
import { WFK_HEAD_LINKS } from "../../funnel/wfk/head";

export const Route = createFileRoute("/website-funnel-kit/")({
  head: () => ({
    meta: [
      { title: "Get a website and funnel | Website Funnel Kit" },
      { name: "description", content: "The Website Funnel Kit: your AI agent builds a professional website and three funnels on accounts you own. Early Cyber Monday price through Sunday, Dec 6." },
    ],
    links: WFK_HEAD_LINKS,
  }),
  component: SalesPage,
});
