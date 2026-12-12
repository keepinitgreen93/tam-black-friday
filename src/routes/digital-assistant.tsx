import { createFileRoute, redirect } from "@tanstack/react-router";

// Old path of the retired $97 page (2026-12-12: now goes to the kit sales page, not /digital-cgo, which needs an order).
// Permanent redirect to the kit sales page (/). The server handler answers with a 301 and passes the query
// string through byte for byte, so UTMs and long ad click ids are never re-parsed.
// beforeLoad only covers navigation inside the app, which never reaches the server.
export const Route = createFileRoute("/digital-assistant")({
  server: {
    handlers: {
      GET: ({ request }) =>
        new Response(null, {
          status: 301,
          headers: { Location: `/${new URL(request.url).search}` },
        }),
    },
  },
  beforeLoad: ({ location }) => {
    throw redirect({ href: `/${location.searchStr}`, statusCode: 301 });
  },
});
