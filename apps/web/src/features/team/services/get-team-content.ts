import { z } from "zod";

import { env } from "@/lib/env";

import { mockGitHubContributors, teamHeroContent } from "../mock/team-content.mock";
import type { TeamContent, TeamMember, TeamSocialLink } from "../types";

const apiTeamMemberSchema = z.object({
  id: z.number().optional(),
  name: z.string().nullish(),
  email: z.string().nullish(),
  bio: z.string().nullish(),
  podcastRole: z.string().nullish(),
  gitHubUrl: z.string().nullish(),
  linkedInUrl: z.string().nullish(),
  profilePhotoUrl: z.string().nullish(),
  jobTitle: z.string().nullish(),
  joinedAt: z.string().nullish(),
  isActive: z.boolean().optional()
});

const apiTeamMembersPayloadSchema = z.union([
  z.array(apiTeamMemberSchema),
  z.object({ items: z.array(apiTeamMemberSchema).nullish() }),
  z.object({ data: z.array(apiTeamMemberSchema).nullish() }),
  z.object({ result: z.array(apiTeamMemberSchema).nullish() }),
  z.object({ value: z.array(apiTeamMemberSchema).nullish() })
]);

type ApiTeamMember = z.infer<typeof apiTeamMemberSchema>;

function extractTeamMembers(payload: unknown): readonly ApiTeamMember[] {
  const parsed = apiTeamMembersPayloadSchema.parse(payload);

  if (Array.isArray(parsed)) {
    return parsed;
  }

  if ("items" in parsed) {
    return parsed.items ?? [];
  }

  if ("data" in parsed) {
    return parsed.data ?? [];
  }

  if ("result" in parsed) {
    return parsed.result ?? [];
  }

  if ("value" in parsed) {
    return parsed.value ?? [];
  }

  return [];
}

function mapTeamMember(member: ApiTeamMember): TeamMember | null {
  const memberId = member.id;
  const name = member.name?.trim();
  const role = member.podcastRole?.trim() || member.jobTitle?.trim() || "Team member";
  const bio = member.bio?.trim() || "Membro da equipe Café Debug.";

  if (memberId == null || !name) {
    return null;
  }

  const socials: TeamSocialLink[] = [];

  if (member.gitHubUrl) {
    socials.push({
      label: `GitHub de ${name}`,
      platform: "github" as const,
      url: member.gitHubUrl
    });
  }

  if (member.linkedInUrl) {
    socials.push({
      label: `LinkedIn de ${name}`,
      platform: "linkedin" as const,
      url: member.linkedInUrl
    });
  }

  return {
    id: memberId.toString(),
    name,
    role,
    bio,
    avatarUrl: member.profilePhotoUrl ?? null,
    socials
  };
}

async function listActiveTeamMembersFromBackend(): Promise<readonly TeamMember[]> {
  const endpoint = new URL("/api/v1/public/team-members", env.WEB_API_BASE_URL);
  endpoint.searchParams.set("page", "1");
  endpoint.searchParams.set("pageSize", "10");

  const response = await fetch(endpoint.toString(), {
    method: "GET",
    headers: { Accept: "application/json" },
    next: { revalidate: 60 }
  });

  if (!response.ok) {
    throw new Error(`Failed to load team members from ${endpoint.toString()} (status ${response.status}).`);
  }

  const members = extractTeamMembers(await response.json());

  return members
    .filter((member) => member.isActive !== false)
    .map(mapTeamMember)
    .filter((member): member is TeamMember => member !== null);
}

export async function getTeamContent(): Promise<TeamContent> {
  const teamMembers = await listActiveTeamMembersFromBackend();

  return {
    hero: teamHeroContent,
    sections: [
      {
        id: "team-members",
        title: "Team members",
        description: "Pessoas que trabalham diretamente no projeto.",
        members: teamMembers
      },
      {
        id: "github-contributors",
        title: "GitHub contributors",
        description: "Mock inicial até conectarmos com backend/API do GitHub.",
        members: mockGitHubContributors
      }
    ]
  };
}
