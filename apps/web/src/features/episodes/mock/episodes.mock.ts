import type { Episode } from "../types";

// P1 taxonomy decision: retain the established visible fixture labels for card compatibility and
// search, while assigning the stable filter keys below. Arquitetura/Testes map to Backend, IA to
// IA & Dados, and the cross-discipline Produto conversation maps to Comunidade. Frontend, DevOps,
// and Mobile intentionally have no fixture yet so their valid filters exercise the empty state.
export const mockEpisodes = [
  {
    slug: "entrevista-tecnica-2026",
    number: 142,
    category: "CARREIRA",
    categoryKey: "carreira",
    title: "Como passar numa entrevista técnica em 2026",
    summary: "Princípios práticos para preparar storytelling técnico, algoritmo e arquitetura sem decorar respostas.",
    publishedAt: "2026-06-12",
    dateLabel: "12 Jun 2026",
    durationMinutes: 48,
    durationLabel: "48 min",
    plays: "8.4k reproduções",
    audioUrl: "/mock/sample-audio.m4a",
    artworkUrl: "/mock/episode-142.svg",
    guests: [{ id: 1, name: "Ana Ribeiro", profilePhotoUrl: "/mock/hero-guest-ana.jpg", jobTitle: "Engenheira de Software · Google" }],
    showNotesHtml:
      "<p>Falamos sobre preparação de entrevistas técnicas em ciclos reais de produto e como estudar com foco no problema de negócio.</p><p>Discutimos sinais de senioridade, arquitetura para comunicação em entrevistas e formas de transformar experiência em narrativa.</p><p>No final, listamos um checklist enxuto de revisão para os sete dias anteriores à entrevista.</p>"
  },
  {
    slug: "negociacao-salarial-senior",
    number: 141,
    category: "CARREIRA",
    categoryKey: "carreira",
    title: "Negociação salarial: como pedir o aumento que você merece",
    summary: "Táticas reais de negociação para devs em todos os níveis.",
    publishedAt: "2026-06-05",
    dateLabel: "5 Jun 2026",
    durationMinutes: 52,
    durationLabel: "52 min",
    plays: "6.2k reproduções",
    audioUrl: "/mock/sample-audio.m4a",
    artworkUrl: "/mock/episode-141.jpg",
    guests: [{ id: 2, name: "Marcos Vinícius", profilePhotoUrl: "/mock/guest-marcos.jpg", jobTitle: "Especialista em carreira técnica" }],
    showNotesHtml:
      "<p>Exploramos abordagem para negociação orientada por valor entregue e contexto de mercado.</p><p>Também cobrimos como estruturar contra-propostas sem tornar a conversa binária.</p>"
  },
  {
    slug: "microservicos-valem-a-pena",
    number: 140,
    category: "ARQUITETURA",
    categoryKey: "backend",
    title: "Microsserviços valem a pena? Lições de quem migrou",
    summary: "Os trade-offs reais entre monolito e microsserviços na prática.",
    publishedAt: "2026-05-29",
    dateLabel: "29 Mai 2026",
    durationMinutes: 64,
    durationLabel: "1h 04min",
    plays: "7.1k reproduções",
    audioUrl: "/mock/sample-audio.m4a",
    artworkUrl: "/mock/episode-140.jpg",
    guests: [{ id: 3, name: "Letícia Souza", profilePhotoUrl: "/mock/guest-leticia.jpg", jobTitle: "Especialista em arquitetura distribuída" }],
    showNotesHtml:
      "<p>Passamos por critérios de separação de domínios, times e plataforma para evitar monólito distribuído.</p><p>A conversa inclui sinais de maturidade de observabilidade e governança de contratos.</p>"
  },
  {
    slug: "programando-com-ia",
    number: 139,
    category: "IA",
    categoryKey: "ia-dados",
    title: "Programando com IA: o novo fluxo de trabalho do dev",
    summary: "Como agentes de código estão mudando o dia a dia da engenharia.",
    publishedAt: "2026-05-22",
    dateLabel: "22 Mai 2026",
    durationMinutes: 47,
    durationLabel: "47 min",
    plays: "9.0k reproduções",
    audioUrl: "/mock/sample-audio.m4a",
    artworkUrl: "/mock/episode-139.jpg",
    guests: [{ id: 4, name: "Rafael Lima", profilePhotoUrl: "/mock/guest-rafael.jpg", jobTitle: "Especialista em desenvolvimento assistido por IA" }],
    showNotesHtml:
      "<p>Discutimos limites e oportunidades de IA no dia a dia de engenharia, com foco em validação e contexto de domínio.</p><p>Fechamos com padrões para revisão de código assistida e métricas de qualidade.</p>"
  },
  {
    slug: "tdd-sem-dogma",
    number: 138,
    category: "TESTES",
    categoryKey: "backend",
    title: "TDD sem dogma: o que realmente vale a pena testar",
    summary: "Onde investir esforço em testes e onde parar de perder tempo.",
    publishedAt: "2026-05-15",
    dateLabel: "15 Mai 2026",
    durationMinutes: 39,
    durationLabel: "39 min",
    plays: "5.8k reproduções",
    audioUrl: "/mock/sample-audio.m4a",
    artworkUrl: "/mock/episode-138.jpg",
    guests: [{ id: 5, name: "Camila Ferreira", profilePhotoUrl: "/mock/guest-camila.jpg", jobTitle: "Especialista em qualidade de software" }],
    showNotesHtml:
      "<p>Conversamos sobre onde testes automatizados geram confiança e onde a busca por cobertura deixa de entregar valor.</p><p>Camila compartilha critérios práticos para equilibrar TDD, integração e velocidade de entrega.</p>"
  },
  {
    slug: "de-pleno-a-senior",
    number: 137,
    category: "CARREIRA",
    categoryKey: "carreira",
    title: "De pleno a sênior: o que muda de verdade",
    summary: "As habilidades que ninguém te conta na hora da promoção.",
    publishedAt: "2026-05-08",
    dateLabel: "8 Mai 2026",
    durationMinutes: 58,
    durationLabel: "58 min",
    plays: "6.5k reproduções",
    audioUrl: "/mock/sample-audio.m4a",
    artworkUrl: "/mock/episode-137.jpg",
    guests: [{ id: 6, name: "Diego Andrade", profilePhotoUrl: "/mock/guest-diego.jpg", jobTitle: "Líder de engenharia" }],
    showNotesHtml:
      "<p>Diego explica como autonomia, influência e leitura de contexto diferenciam senioridade de tempo de carreira.</p><p>A conversa traz exemplos de decisões técnicas, mentoria e comunicação entre times.</p>"
  },
  {
    slug: "dev-e-produto",
    number: 136,
    category: "PRODUTO",
    categoryKey: "comunidade",
    title: "Dev e produto: como parar de brigar e começar a construir",
    summary: "Alinhando engenharia e produto sem perder velocidade.",
    publishedAt: "2026-05-01",
    dateLabel: "1 Mai 2026",
    durationMinutes: 44,
    durationLabel: "44 min",
    plays: "4.9k reproduções",
    audioUrl: "/mock/sample-audio.m4a",
    artworkUrl: "/mock/episode-136.jpg",
    guests: [{ id: 7, name: "Juliana Prado", profilePhotoUrl: "/mock/guest-juliana.jpg", jobTitle: "Líder de produto digital" }],
    showNotesHtml:
      "<p>Exploramos como engenharia e produto podem construir contexto compartilhado antes de discutir soluções.</p><p>Juliana apresenta rituais leves para alinhar descoberta, entrega e decisões de escopo.</p>"
  }
] satisfies readonly Episode[];
