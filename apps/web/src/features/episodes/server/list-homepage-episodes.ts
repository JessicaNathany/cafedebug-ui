import { connection } from "next/server";

import { createCatalogContext, listPublicEpisodes } from "./public-catalog";

export async function listHomepageEpisodes() {
  await connection();

  const result = await listPublicEpisodes({
    page: 1,
    pageSize: 7,
    sortBy: "publishedAt",
    descending: true
  }, createCatalogContext("home"));

  return result.items;
}
