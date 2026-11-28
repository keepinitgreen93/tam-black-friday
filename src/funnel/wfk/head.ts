/* Head links shared by the Website Funnel Kit routes: brand fonts (Barlow Condensed, Inter) and the page stylesheet. */
export const WFK_HEAD_LINKS = [
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" as const },
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800;900&family=Inter:wght@400;500;600;700;800;900&display=swap",
  },
  { rel: "stylesheet", href: "/static/css/wfk.css" },
];
