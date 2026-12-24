import { Suspense } from "react";

import RouteLoading from "@/components/layout/route-loading";

import { getTeamMetadata } from "@/features/team/metadata";
import { TeamRoute } from "@/features/team/server/team-route";

export const metadata = getTeamMetadata();
export const dynamic = "force-dynamic";

export default function TeamPageRoute() {
  return (
    <Suspense fallback={<RouteLoading />}>
      <TeamRoute />
    </Suspense>
  );
}
