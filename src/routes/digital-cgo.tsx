import { createFileRoute } from "@tanstack/react-router";

import { ClubUpsellPage } from "../funnel/wfk/v2/club";
import { WFK_V2_HEAD_LINKS } from "../funnel/wfk/head";
import { CLUB_HEAD_META } from "../funnel/wfk/v2/club-copy";

// The kit's one click upsell step: the Digital CGO Club (src/funnel/wfk/v2/club.tsx). WFK.PATHS.UPSELL.
// Replaced the retired $97 live build sales page (src/funnel/pages/index.html, still served at /install).
// /digital-assistant 301s here; /website-funnel-kit/upsell serves the same page.
export const Route = createFileRoute("/digital-cgo")({
  head: () => ({
    meta: CLUB_HEAD_META,
    links: [
      ...WFK_V2_HEAD_LINKS,
      { rel: "canonical", href: "https://hire.trulyauthenticmarketing.com/digital-cgo" },
    ],
  }),
  component: ClubUpsellPage,
});
