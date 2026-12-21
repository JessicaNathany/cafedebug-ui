import type { Episode } from "../types";
import { readPublicEpisodes } from "./public-episode-api";

export async function listEpisodes(revalidate?: number): Promise<Episode[]> {
  const first = await readPublicEpisodes({ page: 1 }, 50, revalidate);
  const items = [...first.items];
  for (let page = 2; page <= first.pageCount; page++) {
    items.push(...(await readPublicEpisodes({ page }, 50, revalidate)).items);
  }
  return items;
}
