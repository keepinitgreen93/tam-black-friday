import { createFileRoute, redirect } from "@tanstack/react-router";

import { WFK } from "../funnel/wfk/config";

// Retired $97 live event thank-you page (retired 2026-12-12). Buyers now get everything in the Business Growth
// Academy client area, so this path sends them to the Academy community home (ACADEMY_COMMUNITY_URL).
// Not the kit thank-you page (/website-funnel-kit/thank-you).
export const Route = createFileRoute("/thank-you")({
  server: {
    handlers: {
      GET: () =>
        new Response(null, {
          status: 301,
          headers: { Location: WFK.ACADEMY_COMMUNITY_URL },
        }),
    },
  },
  beforeLoad: () => {
    throw redirect({ href: WFK.ACADEMY_COMMUNITY_URL, statusCode: 301 });
  },
});
