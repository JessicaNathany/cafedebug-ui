import type { EpisodeSummary } from "../types";
import { createCatalogContext, listPublicEpisodes, type CatalogContext } from "./public-catalog";

export async function listEpisodes(context: CatalogContext = createCatalogContext("home")): Promise<EpisodeSummary[]> {
  const params = { page: 1, pageSize: 50, sortBy: "publishedAt", descending: true };
  const first = await listPublicEpisodes(params, context);
  const items = new Map(first.items.map((episode) => [episode.slug, episode]));
  for (let page = 2; page <= first.pageCount; page++) {
    const result = await listPublicEpisodes({ ...params, page }, context);
    for (const episode of result.items) {
      if (!items.has(episode.slug)) items.set(episode.slug, episode);
    }
  }
  return [...items.values()];
}
