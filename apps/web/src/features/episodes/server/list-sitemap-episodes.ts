import { connection } from "next/server";

import { createCatalogContext } from "./catalog-telemetry";
import { listEpisodes } from "./list-episodes";

export async function listSitemapEpisodes() {
  await connection();

  return listEpisodes(createCatalogContext("sitemap"));
}
