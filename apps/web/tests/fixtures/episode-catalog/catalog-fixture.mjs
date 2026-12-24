const mediaOrigin = "https://cafedebug-uploads.s3.us-east-2.amazonaws.com";

const topics = [
  "Entrevista técnica",
  "Microsserviços",
  "Componentes acessíveis",
  "Deploy gradual",
  "Observabilidade",
  "Qualidade de dados",
  "Café com código",
  "Arquitetura modular",
  "Comunidades técnicas",
  "Design para mobile",
  "Planejamento de carreira",
  "Pesquisa com usuários",
  "Custos da nuvem"
];

export const fixtureAudioUrl = `${mediaOrigin}/test/episode-catalog.wav`;
export const fixtureAudioWithoutDurationUrl = `${mediaOrigin}/test/episode-catalog-no-duration.wav`;
const categories = [
  { key: "backend", name: "Backend" },
  { key: "frontend", name: "Frontend" },
  { key: "computacao-em-nuvem-2", name: "Computação em Nuvem" }
];

export const catalogEpisodes = topics.map((title, index) => ({
  slug: `catalogo-teste-${index + 1}`,
  number: 200 - index,
  title,
  shortDescription: index === 1 ? null : `Uma conversa sobre ${title.toLocaleLowerCase("pt-BR")}.`,
  publishedAt: `2026-02-${String(28 - index).padStart(2, "0")}`,
  imageUrl: null,
  category: index === 1 ? null : categories[index === 4 ? 2 : index % 2],
  audioUrl: [fixtureAudioUrl, fixtureAudioWithoutDurationUrl][index] ?? null,
  durationSeconds: [127, null, 184][index] ?? null,
  guests: index === 0 ? [
    { id: 31, name: "Flávia Costa", profilePhotoUrl: null },
    { id: 19, name: "João Silva", profilePhotoUrl: null }
  ] : []
}));

export function catalogDetail(slug) {
  const episode = catalogEpisodes.find((entry) => entry.slug === slug);
  if (!episode) return;

  const isFeatured = slug === "catalogo-teste-1";
  return {
    ...episode,
    description: isFeatured ? "<p>Notas sobre entrevistas técnicas.</p>" : null,
    guests: episode.guests.map((guest, index) => index === 0 ? {
      ...guest,
      jobTitle: "Engenheira",
      company: "Café Teste",
      shortDescription: "Uma convidada do catálogo.",
      linkedInUrl: "https://www.linkedin.com/in/test-guest"
    } : guest)
  };
}

export function catalogPage(params) {
  const category = params.get("category");
  const guestId = params.get("guestId");
  const search = removeAccents(params.get("search") ?? "");
  const page = Number(params.get("page") ?? 1);
  const pageSize = Number(params.get("pageSize") ?? 6);
  const matchingEpisodes = catalogEpisodes.filter((episode) => {
    const values = [
      episode.title,
      episode.shortDescription,
      episode.category?.name,
      ...episode.guests.map(({ name }) => name)
    ];
    return (!category || episode.category?.key === category)
      && (guestId === null || episode.guests.some(({ id }) => String(id) === guestId))
      && (!search || values.some((value) => value && removeAccents(value).includes(search)));
  });
  if (params.get("descending") === "false") {
    matchingEpisodes.reverse();
  }
  return {
    items: matchingEpisodes.slice((page - 1) * pageSize, page * pageSize),
    page,
    pageSize,
    pageCount: Math.ceil(matchingEpisodes.length / pageSize),
    totalCount: matchingEpisodes.length
  };
}

function removeAccents(value) {
  return value.toLocaleLowerCase("pt-BR").normalize("NFD").replace(/\p{Mark}/gu, "");
}
