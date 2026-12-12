import { createFileRoute } from "@tanstack/react-router";

import { ClubUpsellPage } from "../../funnel/wfk/v2/club";
import { WFK_V2_HEAD_LINKS } from "../../funnel/wfk/head";
import { CLUB_HEAD_META } from "../../funnel/wfk/v2/club-copy";

// Old path of the kit's one click upsell. Serves the same Business Growth Academy page as /digital-cgo (WFK.PATHS.UPSELL),
// rendered in place (no redirect) so a buyer already handed off here keeps the one click offer.
export const Route = createFileRoute("/website-funnel-kit/upsell")({
  head: () => ({
    meta: CLUB_HEAD_META,
    links: [
      ...WFK_V2_HEAD_LINKS,
      { rel: "canonical", href: "https://hire.trulyauthenticmarketing.com/digital-cgo" },
    ],
  }),
  component: ClubUpsellPage,
});
