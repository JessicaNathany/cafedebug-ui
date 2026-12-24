import { connection } from "next/server";

import { withOmnyPlayback } from "./omny-playback";
import { createCatalogContext, listPublicEpisodes } from "./public-catalog";

export async function listHomepageEpisodes() {
  await connection();

  const context = createCatalogContext("home");
  const result = await listPublicEpisodes({
    page: 1,
    pageSize: 7,
    sortBy: "publishedAt",
    descending: true
  }, context);

  return Promise.all(result.items.map(episode => withOmnyPlayback(episode, context)));
}
