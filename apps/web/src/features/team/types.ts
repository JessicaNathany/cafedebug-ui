export const teamSectionIds = ["team-members", "github-contributors"] as const;

export type TeamSectionId = (typeof teamSectionIds)[number];

export const teamSocialPlatforms = ["github", "linkedin", "website"] as const;

export type TeamSocialPlatform = (typeof teamSocialPlatforms)[number];

export type TeamSocialLink = {
  label: string;
  platform: TeamSocialPlatform;
  url: string;
};

export type TeamMember = {
  avatarUrl?: string | null;
  bio: string;
  id: string;
  name: string;
  role: string;
  socials: readonly TeamSocialLink[];
};

export type TeamSection = {
  description: string;
  id: TeamSectionId;
  title: string;
  members: readonly TeamMember[];
};

export type TeamContent = {
  hero: {
    eyebrow: string;
    heading: string;
    description: string;
  };
  sections: readonly TeamSection[];
};
