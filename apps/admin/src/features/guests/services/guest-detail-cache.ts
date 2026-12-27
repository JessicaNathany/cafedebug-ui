import type { QueryClient } from "@tanstack/react-query";
import type { GuestProfile } from "../types/guest.types";

export function latestGuestDetail(client: QueryClient, guest: GuestProfile) {
  const cached = client.getQueryData<GuestProfile>(["guest", guest.id]);
  return cached && cached.version > guest.version ? cached : guest;
}

/** Only a newer publication can supersede an active detail read. */
export async function publishGuestDetail(client: QueryClient, guest: GuestProfile) {
  const queryKey = ["guest", guest.id] as const;
  const cached = client.getQueryData<GuestProfile>(queryKey);
  if (cached && cached.version >= guest.version) return cached;
  await client.cancelQueries({ queryKey, exact: true });
  // Another publisher may have completed while cancellation was pending.
  const latest = latestGuestDetail(client, guest);
  if (latest === guest) client.setQueryData(queryKey, guest);
  return latest;
}
