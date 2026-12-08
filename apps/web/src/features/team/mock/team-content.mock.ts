import type { TeamContent, TeamMember } from "../types";

export const teamHeroContent = {
  eyebrow: "// Debuggers",
  heading: "As pessoas por trás do Café Debug",
  description:
    "Quem constrói o projeto no dia a dia e quem já contribuiu com código para fortalecer a comunidade."
} as const satisfies TeamContent["hero"];

export const mockGitHubContributors = [
  {
    id: "dev-luiz",
    name: "Luiz Santos",
    role: "Contributor",
    bio: "Contribuições em componentes de layout e melhorias de responsividade.",
    socials: [{ label: "GitHub de Luiz Santos", platform: "github", url: "https://example.com/contrib/luiz/github" }]
  },
  {
    id: "dev-maria",
    name: "Maria Fernanda",
    role: "Contributor",
    bio: "Ajustes de testes de interface e refinamento de estados de tema.",
    socials: [{ label: "GitHub de Maria Fernanda", platform: "github", url: "https://example.com/contrib/maria/github" }]
  },
  {
    id: "dev-carlos",
    name: "Carlos Lima",
    role: "Contributor",
    bio: "Suporte em documentação técnica e padronização da arquitetura frontend.",
    socials: [{ label: "GitHub de Carlos Lima", platform: "github", url: "https://example.com/contrib/carlos/github" }]
  }
] as const satisfies readonly TeamMember[];
