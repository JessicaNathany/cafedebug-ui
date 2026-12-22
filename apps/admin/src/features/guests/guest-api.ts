import { normalizeApiError } from "@cafedebug/api-client";
import { z } from "zod";
import { fetchProtectedAdminRoute } from "@/lib/api/protected-route-fetch.js";

export const guestProfileSchema = z.object({
  id: z.number().int().positive(),
  version: z.number().int().positive(),
  name: z.string().min(1),
  isRetired: z.boolean(),
  profilePhotoUrl: z.string().nullable(),
  jobTitle: z.string().nullable(),
  company: z.string().nullable(),
  linkedInUrl: z.string().nullable(),
  gitHubUrl: z.string().nullable(),
  shortDescription: z.string().nullable()
});
export type GuestProfile = z.infer<typeof guestProfileSchema>;

const pageSchema = z.object({
  items: z.array(guestProfileSchema),
  page: z.number(),
  pageCount: z.number(),
  totalCount: z.number().int().nonnegative().optional()
});
const base = "/api/admin/guests";

async function request(path: string, method = "GET", body?: object) {
  const response = await fetchProtectedAdminRoute(base + path, {
    method,
    cache: "no-store",
    ...(body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {})
  });
  if (response.status === 204) return undefined;
  const data: unknown = await response.json();
  if (!response.ok) throw normalizeApiError(data, response.status);
  return data;
}

export const findGuests = async (search: string, status: string, page = 1) =>
  pageSchema.parse(await request(`?${new URLSearchParams({ search, status, page: String(page) })}`));
export const getGuest = async (id: number) => guestProfileSchema.parse(await request(`/${id}`));
export const saveGuest = async (id: number | undefined, fields: object) =>
  guestProfileSchema.parse(await request(id === undefined ? "" : `/${id}`, id === undefined ? "POST" : "PATCH", fields));
export const changeGuestStatus = async (guest: GuestProfile) =>
  guestProfileSchema.parse(await request(`/${guest.id}/status`, "PATCH", { version: guest.version, isRetired: !guest.isRetired }));
export const deleteGuest = (guest: GuestProfile) => request(`/${guest.id}?version=${guest.version}`, "DELETE");
