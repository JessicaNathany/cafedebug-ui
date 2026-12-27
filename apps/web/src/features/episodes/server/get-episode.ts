import { cache } from "react";

import { createCatalogContext, getPublicEpisode } from "./public-catalog";

export const getEpisodeDetail = cache(async (identifier: string) => {
  const context = createCatalogContext("detail");
  return { context, result: await getPublicEpisode(identifier, context) };
});
