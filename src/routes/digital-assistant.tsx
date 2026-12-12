import { createFileRoute, redirect } from "@tanstack/react-router";

// Old path of the $97 page. Permanent redirect to /digital-cgo (now the Digital CGO Club one click upsell).
// The server handler answers the request with a 301 and passes the query string through
// byte for byte, so UTMs and long ad click ids are never re-parsed.
// beforeLoad only covers navigation inside the app, which never reaches the server.
export const Route = createFileRoute("/digital-assistant")({
  server: {
    handlers: {
      GET: ({ request }) =>
        new Response(null, {
          status: 301,
          headers: { Location: `/digital-cgo${new URL(request.url).search}` },
        }),
    },
  },
  beforeLoad: ({ location }) => {
    throw redirect({ href: `/digital-cgo${location.searchStr}`, statusCode: 301 });
  },
});
