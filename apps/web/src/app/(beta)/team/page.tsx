import { getTeamMetadata } from "@/features/team/metadata";
import { TeamRoute } from "@/features/team/server/team-route";

export const metadata = getTeamMetadata();
export const dynamic = "force-dynamic";

export default function TeamPageRoute() {
  return <TeamRoute />;
}
