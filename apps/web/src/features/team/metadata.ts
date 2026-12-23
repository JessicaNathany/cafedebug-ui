import type { Metadata } from "next";

const teamDescription =
  "Conheça os team members do Café Debug e os contribuidores do GitHub que ajudam a evoluir o projeto.";

export function getTeamMetadata(): Metadata {
  const canonicalUrl = "/team";

  return {
    title: "Time",
    description: teamDescription,
    alternates: { canonical: canonicalUrl },
    robots: { follow: true, index: true },
    openGraph: {
      type: "website",
      title: "Time | Café Debug",
      description: teamDescription,
      url: canonicalUrl
    },
    twitter: {
      card: "summary_large_image"
    }
  };
}
