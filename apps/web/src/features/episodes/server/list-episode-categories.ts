import type { EpisodeCategory } from "../types";
import { listEpisodes } from "./list-episodes";

export async function listEpisodeCategories(): Promise<EpisodeCategory[]> {
  // The categories endpoint omits keys. Episode responses carry the exact filter keys.
  const categories = new Map<string, EpisodeCategory>();
  for (const episode of await listEpisodes(60)) {
    if (!categories.has(episode.categoryKey)) {
      categories.set(episode.categoryKey, { key: episode.categoryKey, label: episode.category });
    }
  }
  return [...categories.values()].sort((a, b) => a.label.localeCompare(b.label, "pt-BR") || a.key.localeCompare(b.key));
}
