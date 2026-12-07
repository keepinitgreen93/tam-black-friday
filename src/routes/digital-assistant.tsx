import { createFileRoute } from "@tanstack/react-router";

import { FunnelPage } from "../funnel/FunnelPage";
import html from "../funnel/pages/index.html?raw";

export const Route = createFileRoute("/digital-assistant")({
  head: () => ({
    meta: [
      { title: "Land More Clients Through the 2027 Slowdown | Truly Authentic Marketing" },
      { property: "og:title", content: "Land More Clients Through the 2027 Slowdown | Truly Authentic Marketing" },
      {
        name: "description",
        content:
          "How I help local service businesses land more clients through the 2027 slowdown, without learning tech, copying and pasting prompts, or hiring another person. 3 live sessions, December 8 to 10. $97 for you and a teammate.",
      },
      { property: "og:description", content: "How I help local service businesses land more clients through the 2027 slowdown, without learning tech, copying and pasting prompts, or hiring another person. 3 live sessions, December 8 to 10. $97 for you and a teammate." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://hire.trulyauthenticmarketing.com/digital-assistant" },
    ],
    links: [{ rel: "canonical", href: "https://hire.trulyauthenticmarketing.com/digital-assistant" }],
  }),
  component: SalesPage,
});

function SalesPage() {
  return <FunnelPage html={html} />;
}
