/* Head links shared by the Instant Authority Kit routes. The Black Friday stylesheet (fonts, tokens) loads in the root; this adds the kit layer. */
export const WFK_HEAD_LINKS = [{ rel: "stylesheet", href: "/static/css/wfk.css" }];

/* Sales page v2 (Ryan Collins style rebuild, src/funnel/wfk/v2/sales.tsx): its own stylesheet and fonts. */
export const WFK_V2_HEAD_LINKS = [
  { rel: "preload", href: "/static/fonts/intertight-var-latin.woff2", as: "font", type: "font/woff2", crossOrigin: "anonymous" as const },
  { rel: "stylesheet", href: "/static/css/wfk-v2.css" },
];
