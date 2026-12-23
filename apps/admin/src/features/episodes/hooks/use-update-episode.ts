"use client";

import type { UpdateEpisodeRequest } from "@cafedebug/api-client";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { updateEpisode, episodesQueryKeys } from "../services/episodes.service";
import type {
  AdminRouteError,
  EpisodeRecord
} from "../types/episode.types";

type UpdateEpisodeInput = {
  id: number;
  payload: UpdateEpisodeRequest;
};

export const useUpdateEpisode = () => {
  const queryClient = useQueryClient();

  return useMutation<EpisodeRecord, AdminRouteError, UpdateEpisodeInput>(
    {
      mutationFn: updateEpisode,
      onSuccess: async (saved, { id }) => {
        const queryKey = episodesQueryKeys.detail(id);
        await queryClient.cancelQueries({ queryKey, exact: true });
        queryClient.setQueryData(queryKey, saved);
        queryClient.invalidateQueries({ queryKey: episodesQueryKeys.all });
        queryClient.invalidateQueries({ queryKey: ["guest-appearances"] });
      }
    }
  );
};
