import { createFileRoute, redirect } from "@tanstack/react-router";

// The old player home now lives in the Market.
export const Route = createFileRoute("/_authenticated/play")({
  beforeLoad: () => {
    throw redirect({ to: "/market", replace: true });
  },
});
