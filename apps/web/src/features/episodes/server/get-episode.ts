import { cache } from "react";
import type { EpisodeDetail } from "../types";
import { readPublicEpisode } from "./public-episode-api";

export const getEpisode = cache(readPublicEpisode);

export async function getEpisodeDetail(slug: string): Promise<EpisodeDetail | null> {
  const episode = await getEpisode(slug);
  return episode ? { episode, content: { chapters: [], comments: [], resources: [] } } : null;
}
