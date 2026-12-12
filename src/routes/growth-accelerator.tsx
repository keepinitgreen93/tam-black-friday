import { createFileRoute } from "@tanstack/react-router";

import { AcceleratorPage } from "../funnel/wfk/v2/accelerator";
import { GA_HEAD_META } from "../funnel/wfk/v2/accelerator-copy";
import { WFK_V2_HEAD_LINKS } from "../funnel/wfk/head";

// The kit funnel step after the Business Growth Academy (WFK.PATHS.ACCELERATOR): the $997 2027 Growth Accelerator,
// or 3 payments of $347, in the kit v2 look (src/funnel/wfk/v2/accelerator.tsx). Branch accelerator-step, 2026-12-12.
// Replaced the retired Black Friday page here (one click after the retired $97 order). Rollback: the old page is
// still in the repo (src/funnel/pages/growth-accelerator.html with src/funnel/UpsellOffer.tsx); git show 9d09129:src/routes/growth-accelerator.tsx
export const Route = createFileRoute("/growth-accelerator")({
  head: () => ({
    meta: GA_HEAD_META,
    links: WFK_V2_HEAD_LINKS,
  }),
  component: AcceleratorPage,
});
