import { TeamPage } from "../components/team-page";
import { getTeamContent } from "../services/get-team-content";

export async function TeamRoute() {
  const content = await getTeamContent();

  return <TeamPage content={content} />;
}
