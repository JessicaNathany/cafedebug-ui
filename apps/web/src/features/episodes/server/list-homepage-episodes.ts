import type { Episode } from "../types";
import { readPublicEpisodes } from "./public-episode-api";

export async function listHomepageEpisodes(): Promise<Episode[]> {
  return (await readPublicEpisodes({ page: 1 }, 7)).items;
}
