import type { EpisodeListQuery, EpisodeListResult } from "../types";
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
    items: result.items,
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
