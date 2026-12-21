import { z } from "zod";

import { env } from "../../../lib/env";
import { episodeCategoryKeySchema, episodeGuestSchema } from "../schemas";
import type { Episode, EpisodeListQuery } from "../types";

const episodeItemSchema = z.object({
  slug: z.string().min(1),
  number: z.number().int().positive(),
  title: z.string(),
  shortDescription: z.string(),
  publishedAt: z.iso.date(),
  durationSeconds: z.number().int().positive().nullish(),
  audioUrl: z.url({ protocol: /^https?$/ }).nullish(),
  imageUrl: z.url({ protocol: /^https?$/ }),
  category: z.object({ key: episodeCategoryKeySchema, name: z.string() }),
  guests: z.array(episodeGuestSchema)
});
const episodeDetailSchema = episodeItemSchema.extend({ description: z.string() });
const pageSchema = z.object({
  items: z.array(episodeItemSchema),
  page: z.number().int().positive(),
  pageCount: z.number().int().nonnegative(),
  totalCount: z.number().int().nonnegative()
});

const dateFormat = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const endpoint = "/api/v1/public/episodes";

function mapEpisode(episode: z.infer<typeof episodeItemSchema>, showNotesHtml = ""): Episode {
  const seconds = episode.durationSeconds;
  const durationMinutes = seconds == null ? null : seconds / 60;
  return {
    slug: episode.slug,
    number: episode.number,
    title: episode.title,
    summary: episode.shortDescription,
    publishedAt: episode.publishedAt,
    dateLabel: dateFormat.format(new Date(episode.publishedAt)),
    durationMinutes,
    durationLabel: durationMinutes === null ? null : durationMinutes >= 1 ? `${Math.floor(durationMinutes)} min` : `${seconds} s`,
    audioUrl: episode.audioUrl ?? null,
    artworkUrl: episode.imageUrl,
    category: episode.category.name,
    categoryKey: episode.category.key,
    plays: "N/A",
    guests: episode.guests,
    showNotesHtml
  };
}

export function buildPublicEpisodesRequest(baseUrl: string, query: EpisodeListQuery, pageSize: number): URL {
  const url = new URL(endpoint, baseUrl);
  url.searchParams.set("page", String(query.page));
  url.searchParams.set("pageSize", String(pageSize));
  url.searchParams.set("sortBy", "publishedAt");
  url.searchParams.set("descending", String(query.sort !== "antigos"));
  if (query.q !== undefined) url.searchParams.set("search", query.q);
  if (query.category !== undefined) url.searchParams.set("category", query.category);
  if (query.guestId !== undefined) url.searchParams.set("guestId", String(query.guestId));
  return url;
}

async function read(url: URL, revalidate?: number) {
  return fetch(url, {
    headers: { Accept: "application/json" },
    ...(revalidate === undefined ? { cache: "no-store" } : { next: { revalidate } })
  });
}

export async function readPublicEpisodes(query: EpisodeListQuery, pageSize: number, revalidate?: number) {
  const response = await read(buildPublicEpisodesRequest(env.WEB_API_BASE_URL, query, pageSize), revalidate);
  if (!response.ok) throw new Error(`Could not load episodes (${response.status}).`);
  const page = pageSchema.parse(await response.json());
  return { ...page, items: page.items.map((episode) => mapEpisode(episode)) };
}

export async function readPublicEpisode(identifier: string): Promise<Episode | null> {
  const response = await read(new URL(`${endpoint}/${encodeURIComponent(identifier)}`, env.WEB_API_BASE_URL));
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Could not load the episode (${response.status}).`);
  const item = episodeDetailSchema.parse(await response.json());
  return mapEpisode(item, item.description);
}
