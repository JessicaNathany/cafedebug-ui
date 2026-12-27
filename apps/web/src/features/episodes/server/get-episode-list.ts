import type { EpisodeListQuery, EpisodeListResult } from "../types";
import { withOmnyPlayback } from "./omny-playback";
import { listPublicEpisodes, type CatalogContext } from "./public-catalog";

export async function getEpisodeList({ page, q, category, guestId, sort }: EpisodeListQuery, context: CatalogContext): Promise<EpisodeListResult> {
  const result = await listPublicEpisodes({
    page,
    pageSize: 6,
    sortBy: "publishedAt",
    descending: sort !== "antigos",
    ...(q === undefined ? {} : { search: q }),
    ...(category === undefined ? {} : { category }),
    ...(guestId === undefined ? {} : { guestId })
  }, context);

  return {
    items: await Promise.all(result.items.map(episode => withOmnyPlayback(episode, context))),
    page,
    pageSize: 6,
    totalItems: result.totalCount,
    totalPages: result.pageCount,
    activeQuery: {
      ...(q === undefined ? {} : { q }),
      ...(category === undefined ? {} : { category }),
      ...(guestId === undefined ? {} : { guestId }),
      ...(sort === undefined ? {} : { sort })
    }
  };
}
