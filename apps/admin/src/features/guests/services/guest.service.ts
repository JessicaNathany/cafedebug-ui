import {
  normalizeApiError,
  type CreateGuestRequest,
  type UpdateGuestRequest,
} from "@cafedebug/api-client";
import { fetchProtectedAdminRoute } from "@/lib/api/protected-route-fetch.js";
import { guestPageSchema, guestProfileSchema } from "../schemas/guest.schema";
import type { GuestProfile } from "../types/guest.types";

const base = "/api/admin/guests";
async function request(path: string, method = "GET", body?: object) {
  const response = await fetchProtectedAdminRoute(base + path, {
    method,
    cache: "no-store",
    ...(body
      ? {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {}),
  });
  if (response.status === 204) return undefined;
  const data: unknown = await response.json();
  if (!response.ok) throw normalizeApiError(data, response.status);
  return data;
}
export const findGuests = async (
  search: string,
  status: string,
  page = 1,
  pageSize?: number,
) =>
  guestPageSchema.parse(
    await request(
      `?${new URLSearchParams({ search, status, page: String(page), ...(pageSize ? { pageSize: String(pageSize) } : {}) })}`,
    ),
  );
function parseGuestResponse(data: unknown, expectedId: number | undefined) {
  const profile = guestProfileSchema.parse(data);
  if (expectedId !== undefined && profile.id !== expectedId)
    throw new Error(
      "The server returned a different guest. Check the guest list before retrying.",
    );
  return profile;
}
export const getGuest = async (id: number) =>
  parseGuestResponse(await request(`/${id}`), id);
export const saveGuest = async (
  id: number | undefined,
  fields: CreateGuestRequest | UpdateGuestRequest,
) =>
  parseGuestResponse(
    await request(
      id === undefined ? "" : `/${id}`,
      id === undefined ? "POST" : "PATCH",
      fields,
    ),
    id,
  );
export const changeGuestStatus = async (guest: GuestProfile) =>
  parseGuestResponse(
    await request(`/${guest.id}/status`, "PATCH", {
      version: guest.version,
      isRetired: !guest.isRetired,
    }),
    guest.id,
  );
export const deleteGuest = (guest: GuestProfile) =>
  request(`/${guest.id}?version=${guest.version}`, "DELETE");
