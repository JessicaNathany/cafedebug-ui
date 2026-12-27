import type { EpisodeRequest, UpdateEpisodeRequest } from "@cafedebug/api-client";

import { getAdminApiClient } from "./admin-client";
import {
  type BackendApiResult,
  withBackendAuthHeaders,
  toConfigurationErrorResult,
  normalizeBackendResult
} from "./backend-api.utils";

export type BackendEpisodesQuery = {
  page?: number;
  pageSize?: number;
  sortBy?: string;
  descending?: boolean;
  search?: string;
  guestId?: number;
};

export type EpisodeMutationInput = EpisodeRequest;

export type BackendEpisodeApiResult = BackendApiResult;

export const listEpisodesFromBackend = async ({
  cookieHeader,
  query
}: {
  cookieHeader: string;
  query: BackendEpisodesQuery;
}): Promise<BackendEpisodeApiResult> => {
  const adminClient = getAdminApiClient();

  if (!adminClient) {
    return toConfigurationErrorResult();
  }

  const response = await adminClient.episodes.list(query, {
    cache: "no-store",
    headers: withBackendAuthHeaders(cookieHeader)
  });

  return normalizeBackendResult(response);
};

export const getEpisodeFromBackend = async ({
  cookieHeader,
  id
}: {
  cookieHeader: string;
  id: number;
}): Promise<BackendEpisodeApiResult> => {
  const adminClient = getAdminApiClient();

  if (!adminClient) {
    return toConfigurationErrorResult();
  }

  const response = await adminClient.episodes.get(id, {
    cache: "no-store",
    headers: withBackendAuthHeaders(cookieHeader)
  });

  return normalizeBackendResult(response);
};

export const createEpisodeInBackend = async ({
  cookieHeader,
  payload
}: {
  cookieHeader: string;
  payload: EpisodeMutationInput;
}): Promise<BackendEpisodeApiResult> => {
  const adminClient = getAdminApiClient();

  if (!adminClient) {
    return toConfigurationErrorResult();
  }

  const response = await adminClient.episodes.create(payload, {
    cache: "no-store",
    headers: withBackendAuthHeaders(cookieHeader)
  });

  return normalizeBackendResult(response);
};

export const updateEpisodeInBackend = async ({
  cookieHeader,
  id,
  payload
}: {
  cookieHeader: string;
  id: number;
  payload: UpdateEpisodeRequest;
}): Promise<BackendEpisodeApiResult> => {
  const adminClient = getAdminApiClient();

  if (!adminClient) {
    return toConfigurationErrorResult();
  }

  const response = await adminClient.episodes.update(id, payload, {
    cache: "no-store",
    headers: withBackendAuthHeaders(cookieHeader)
  });

  return normalizeBackendResult(response);
};

export const deleteEpisodeInBackend = async (cookieHeader: string, id: number, version: number) => {
  const client = getAdminApiClient();
  if (!client) return toConfigurationErrorResult();
  return normalizeBackendResult(await client.episodes.remove(id, version, {
    cache: "no-store",
    headers: withBackendAuthHeaders(cookieHeader)
  }));
};
