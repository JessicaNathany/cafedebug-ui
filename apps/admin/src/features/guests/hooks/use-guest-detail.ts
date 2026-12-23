"use client";

import { skipToken, useQuery, useQueryClient } from "@tanstack/react-query";
import { latestGuestDetail } from "../services/guest-detail-cache";
import { getGuest } from "../services/guest.service";

export function useGuestDetail(id: number | undefined, options: {
  refetchOnMount?: "always";
  retry?: boolean;
} = {}) {
  const client = useQueryClient();
  return useQuery({
    queryKey: ["guest", id],
    queryFn: id === undefined
      ? skipToken
      : async () => latestGuestDetail(client, await getGuest(id)),
    ...options
  });
}
