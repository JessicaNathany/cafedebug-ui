"use client";
import { useQuery } from "@tanstack/react-query";
import { fetchGuestAppearances } from "../services/guest-appearances.service";
export const guestAppearancesKey = (id: number) =>
  ["guest-appearances", id] as const;
export function useGuestAppearances(id: number) {
  return useQuery({
    queryKey: guestAppearancesKey(id),
    queryFn: ({ signal }) => fetchGuestAppearances(id, signal),
    staleTime: 0,
    refetchOnMount: true,
  });
}
