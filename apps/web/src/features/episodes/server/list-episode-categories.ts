import type { EpisodeCategory } from "../types";
import { createCatalogContext } from "./catalog-telemetry";
import { listEpisodes } from "./list-episodes";

export async function listEpisodeCategories(): Promise<EpisodeCategory[]> {
  // The categories endpoint omits keys. Episode responses carry the exact filter keys.
  const categories = new Map<string, EpisodeCategory>();
  for (const { categoryKey, category } of await listEpisodes(createCatalogContext("categories"))) {
    if (categoryKey && category && !categories.has(categoryKey)) {
      categories.set(categoryKey, { key: categoryKey, label: category });
    }
  }
  return [...categories.values()].sort((a, b) => a.label.localeCompare(b.label, "pt-BR") || a.key.localeCompare(b.key));
}
