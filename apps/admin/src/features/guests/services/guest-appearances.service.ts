import { normalizeApiError } from "@cafedebug/api-client";
import { fetchProtectedAdminRoute } from "@/lib/api/protected-route-fetch.js";
import {
  createRequestLimiter,
  guestAppearancePageSize,
  parseAppearances,
  type GuestAppearances,
} from "./guest-appearance-utils";
const limited = createRequestLimiter(3);
export async function fetchGuestAppearances(
  id: number,
  signal: AbortSignal,
): Promise<GuestAppearances> {
  return limited(signal, async () => {
    const params = new URLSearchParams({
      guestId: String(id),
      page: "1",
      pageSize: String(guestAppearancePageSize),
      sortBy: "number",
      descending: "true",
    });
    const response = await fetchProtectedAdminRoute(
      `/api/admin/episodes?${params}`,
      { cache: "no-store", signal },
    );
    const envelope: unknown = await response.json();
    if (!response.ok) throw normalizeApiError(envelope, response.status);
    if (!envelope || typeof envelope !== "object" || !("data" in envelope))
      throw new Error("Invalid episode response.");
    return parseAppearances(envelope.data);
  });
}
