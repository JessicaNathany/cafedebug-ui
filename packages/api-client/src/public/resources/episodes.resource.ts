import type { GetApiV1PublicEpisodesParams } from "../../generated/models";
import {
  getApiV1PublicEpisodes,
  getApiV1PublicEpisodesIdentifier
} from "../../generated/public-episodes/public-episodes";

export const createPublicEpisodesResource = () => ({
  list: (params?: GetApiV1PublicEpisodesParams, options?: RequestInit) =>
    getApiV1PublicEpisodes(params, options),

  get: (identifier: string | number, options?: RequestInit) =>
    getApiV1PublicEpisodesIdentifier(String(identifier), options)
});
