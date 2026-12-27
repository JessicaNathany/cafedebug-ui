import { readPublicEpisodes } from "./public-episode-api";
import type { EpisodeListQuery, EpisodeListResult } from "../types";

export async function getEpisodeList({ page, ...activeQuery }: EpisodeListQuery): Promise<EpisodeListResult> {
  const pageSize = 6;
  const result = await readPublicEpisodes({ page, ...activeQuery }, pageSize);
  return {
    items: result.items,
    page: result.page,
    pageSize,
    totalItems: result.totalCount,
    totalPages: result.pageCount,
    activeQuery
  };
}
