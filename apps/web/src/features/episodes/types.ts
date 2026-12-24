export const episodeCategoryKeys = [
  "carreira",
  "backend",
  "frontend",
  "ia-dados",
  "devops",
  "mobile",
  "comunidade"
] as const;

export const episodeSortKeys = ["recentes", "antigos"] as const;

export type EpisodeSort = (typeof episodeSortKeys)[number];

export type EpisodeSortOption = {
  key: EpisodeSort;
  label: string;
};

export const episodeSortOptions = [
  { key: "recentes", label: "Mais recentes" },
  { key: "antigos", label: "Mais antigos" }
] as const satisfies readonly EpisodeSortOption[];

export type EpisodeCategory = {
  key: string;
  label: string;
};

export const episodeCategories: readonly EpisodeCategory[] = [
  { key: "carreira", label: "Carreira" },
  { key: "backend", label: "Backend" },
  { key: "frontend", label: "Frontend" },
  { key: "ia-dados", label: "IA & Dados" },
  { key: "devops", label: "DevOps" },
  { key: "mobile", label: "Mobile" },
  { key: "comunidade", label: "Comunidade" }
];

export function isEpisodeSort(value: string): value is EpisodeSort {
  return (episodeSortKeys as readonly string[]).includes(value);
}

export function getEpisodeCategoryLabel(category: string): string {
  return episodeCategories.find((item) => item.key === category)?.label ?? category;
}

type LegacyEpisodeGuest = {
  id: number;
  name: string;
  profilePhotoUrl: string | null;
  jobTitle?: string | null | undefined;
  company?: string | null | undefined;
  linkedInUrl?: string | null | undefined;
  gitHubUrl?: string | null | undefined;
  shortDescription?: string | null | undefined;
};

export type Episode = {
  slug: string;
  number: number;
  category: string;
  categoryKey: string;
  title: string;
  summary: string;
  publishedAt: string;
  dateLabel: string;
  durationMinutes: number | null;
  durationLabel: string | null;
  plays: string;
  audioUrl: string | null;
  artworkUrl: string;
  guests: LegacyEpisodeGuest[];
  showNotesHtml: string;
};

export type EpisodeGuest = {
  id: number;
  name: string;
  profilePhotoUrl?: string;
  jobTitle?: string;
  company?: string;
  shortDescription?: string;
  linkedInUrl?: string;
  gitHubUrl?: string;
};

export type EpisodeSummary = {
  slug: string;
  number: number;
  title: string;
  publishedAt: string;
  dateLabel: string;
  summary?: string;
  artworkUrl?: string;
  category?: string;
  categoryKey?: string;
  guests: readonly EpisodeGuest[];
  url?: string;
  audioUrl?: string;
  omnyAudioUrl?: string;
  durationSeconds?: number;
  estimatedDurationSeconds?: number;
};

export type PublicEpisodeDetail = EpisodeSummary & {
  showNotesHtml?: string;
};

export type EpisodeChapter = {
  id: string;
  startSeconds: number;
  timestamp: string;
  title: string;
};

export type EpisodeResourceIcon = "book-open" | "file-text" | "github" | "link" | "play-circle";

export type EpisodeResource = {
  href: string;
  icon: EpisodeResourceIcon;
  label: string;
};

export type EpisodeComment = {
  author: string;
  avatarUrl: string;
  body: string;
  id: string;
  likes: number;
  meta: string;
};

export type EpisodeDetailContent = {
  chapters: readonly EpisodeChapter[];
  comments: readonly EpisodeComment[];
  resources: readonly EpisodeResource[];
};

export type EpisodeDetail = {
  content: EpisodeDetailContent;
  episode: Episode;
};

export type EpisodeListActiveQuery = {
  q?: string;
  guestId?: number;
  category?: string;
  sort?: EpisodeSort;
};

export type EpisodeListQuery = EpisodeListActiveQuery & {
  page: number;
};

export type EpisodeListUrlInput = Partial<EpisodeListQuery>;

export type EpisodeListResult = {
  items: EpisodeSummary[];
  totalItems: number;
  totalPages: number;
  page: number;
  pageSize: 6;
  activeQuery: EpisodeListActiveQuery;
};
