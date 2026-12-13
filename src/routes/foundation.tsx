import { createFileRoute } from "@tanstack/react-router";

import { FunnelPage } from "../funnel/FunnelPage";
import { initFoundation } from "../funnel/foundation";
import html from "../funnel/pages/foundation.html?raw";
import { WFK_V2_HEAD_LINKS } from "../funnel/wfk/head";

// The AI Growth Foundation ($5,000, 90 days, by application). Kit v2 look since 2026-12-13:
// wfk-v2.css (tokens, buttons, testimonial) plus foundation-v2.css (fd- classes).
export const Route = createFileRoute("/foundation")({
  head: () => ({
    meta: [
      { title: "AI Growth Foundation: Apply | Truly Authentic Marketing" },
      {
        name: "description",
        content:
          "The AI Growth Foundation: 90 days working together. Your website revamped and your funnels built for you, plus a realistic revenue roadmap. $5,000, by application.",
      },
    ],
    links: [...WFK_V2_HEAD_LINKS, { rel: "stylesheet", href: "/static/css/foundation-v2.css" }],
  }),
  component: FoundationPage,
});

function FoundationPage() {
  return <FunnelPage html={html} onReady={initFoundation} />;
}
