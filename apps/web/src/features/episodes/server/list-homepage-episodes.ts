import { connection } from "next/server";

import type { EpisodeSummary } from "../types";
import { withOmnyPlayback } from "./omny-playback";
import { CatalogReadError, createCatalogContext, getPublicEpisode, listPublicEpisodes, type CatalogContext } from "./public-catalog";

async function getFeaturedGuests(episode: EpisodeSummary, context: CatalogContext): Promise<EpisodeSummary["guests"]> {
  const [guest] = episode.guests;
  if (!guest || episode.guests.length !== 1) return episode.guests;

  try {
    const detail = await getPublicEpisode(episode.slug, { ...context, operation: "featured_guest" });
    if (detail.kind !== "found") return episode.guests;

    const profile = detail.episode.guests.find(({ id }) => id === guest.id);
    if (!profile) return episode.guests;

    const { jobTitle, company } = profile;
    return [{
      ...guest,
      ...(jobTitle !== undefined && { jobTitle }),
      ...(company !== undefined && { company })
    }];
  } catch (error) {
    if (!(error instanceof CatalogReadError)) throw error;
    return episode.guests;
  }
}

export async function listHomepageEpisodes() {
  await connection();

  const context = createCatalogContext("home");
  const result = await listPublicEpisodes({
    page: 1,
    pageSize: 7,
    sortBy: "publishedAt",
    descending: true
  }, context);

  const [featured, ...recent] = result.items;
  if (!featured) return [];

  const [guests, featuredEpisode, recentEpisodes] = await Promise.all([
    getFeaturedGuests(featured, context),
    withOmnyPlayback(featured, context),
    Promise.all(recent.map(episode => withOmnyPlayback(episode, context)))
  ]);

  return [{ ...featuredEpisode, guests }, ...recentEpisodes];
}
