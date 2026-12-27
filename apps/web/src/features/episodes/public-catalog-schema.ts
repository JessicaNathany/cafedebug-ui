import { z } from "zod";

import { episodeCategoryKeySchema } from "./schemas";
import type { EpisodeGuest, EpisodeSummary } from "./types";

const storageHost = "cafedebug-uploads.s3.us-east-2.amazonaws.com";
const imageHosts = new Set([storageHost, "avatars.githubusercontent.com"]);
const linkedInHosts = new Set(["linkedin.com", "www.linkedin.com"]);
const gitHubHosts = new Set(["github.com", "www.github.com"]);

const canonicalSlug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const digitsOnly = /^\d+$/;

export function isEpisodeSlug(value: string): boolean {
  return value.length <= 150 && canonicalSlug.test(value) && !digitsOnly.test(value);
}

export function toLegacyEpisodeId(value: string): string | undefined {
  const number = Number(value);
  return digitsOnly.test(value) && Number.isInteger(number) && number > 0 && number <= 2_147_483_647
    ? String(number)
    : undefined;
}

const episodeNumber = z.int32().positive();
const nonblankText = z.string().trim().min(1);
const episodeSchema = z.object({
  slug: z.string().refine(isEpisodeSlug),
  number: episodeNumber,
  title: nonblankText,
  publishedAt: z.iso.date(),
  shortDescription: z.unknown(),
  imageUrl: z.unknown(),
  category: z.unknown(),
  guests: z.unknown(),
  url: z.unknown(),
  audioUrl: z.unknown(),
  durationSeconds: z.unknown()
});

export const publicEpisodeDetailSchema = episodeSchema.extend({ description: z.unknown() });

export const publicEpisodeListSchema = z.object({
  items: z.array(episodeSchema),
  page: z.int32().positive(),
  pageSize: z.int32().min(1).max(50),
  pageCount: z.int32().nonnegative(),
  totalCount: z.int32().nonnegative()
});

const guestSchema = z.object({
  id: episodeNumber,
  name: nonblankText,
  profilePhotoUrl: z.unknown(),
  jobTitle: z.unknown(),
  company: z.unknown(),
  shortDescription: z.unknown(),
  linkedInUrl: z.unknown(),
  gitHubUrl: z.unknown()
});

type OptionalField =
  | "shortDescription"
  | "imageUrl"
  | "category"
  | "guests"
  | "profilePhotoUrl"
  | "jobTitle"
  | "company"
  | "guestShortDescription"
  | "linkedInUrl"
  | "gitHubUrl"
  | "audioUrl"
  | "durationSeconds"
  | "url"
  | "description";

export type DroppedOptionalFields = Partial<Record<OptionalField, number>>;

export function recordDroppedField(fields: DroppedOptionalFields, field: OptionalField) {
  fields[field] = Math.min((fields[field] ?? 0) + 1, 100);
}

export function publicHttpsUrl(value: unknown, hosts?: ReadonlySet<string>): string | undefined {
  if (typeof value !== "string") return;
  const trimmed = value.trim();
  if (!/^https:\/\//i.test(trimmed) || !URL.canParse(trimmed)) return;
  const url = new URL(trimmed);
  if (url.protocol !== "https:" || url.username || url.password || url.port) return;
  if (hosts) return hosts.has(url.hostname) ? url.href : undefined;

  const hostname = url.hostname;
  const publicHostname = /^(?:[a-z\d](?:[a-z\d-]*[a-z\d])?\.)+[a-z][a-z\d-]*$/i;
  const privateSuffix = /\.(?:localhost|local|internal|lan|home|test|invalid|onion)$/i;
  if (publicHostname.test(hostname) && !privateSuffix.test(hostname)) return url.href;
}

function readOptional<S extends z.ZodType>(
  schema: S,
  value: unknown,
  field: OptionalField,
  dropped: DroppedOptionalFields
): z.output<S> | undefined {
  if (value == null || (typeof value === "string" && !value.trim())) return;
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  recordDroppedField(dropped, field);
}

function readOptionalUrl(
  value: unknown,
  field: OptionalField,
  dropped: DroppedOptionalFields,
  hosts?: ReadonlySet<string>
): string | undefined {
  if (value == null || (typeof value === "string" && !value.trim())) return;
  const url = publicHttpsUrl(value, hosts);
  if (!url) recordDroppedField(dropped, field);
  return url;
}

function mapGuests(
  source: unknown,
  dropped: DroppedOptionalFields,
  detail: boolean
): EpisodeGuest[] {
  if (source == null) return [];
  if (!Array.isArray(source)) {
    recordDroppedField(dropped, "guests");
    return [];
  }

  const guests: EpisodeGuest[] = [];
  const seen = new Set<number>();
  for (const item of source) {
    const result = guestSchema.safeParse(item);
    if (!result.success || seen.has(result.data.id)) {
      recordDroppedField(dropped, "guests");
      continue;
    }

    const { id, name, profilePhotoUrl, jobTitle, company, shortDescription, linkedInUrl, gitHubUrl } = result.data;
    seen.add(id);
    const guest: EpisodeGuest = { id, name };
    const photo = readOptionalUrl(profilePhotoUrl, "profilePhotoUrl", dropped, imageHosts);
    if (photo !== undefined) guest.profilePhotoUrl = photo;
    if (detail) {
      const role = readOptional(nonblankText, jobTitle, "jobTitle", dropped);
      const employer = readOptional(nonblankText, company, "company", dropped);
      const bio = readOptional(nonblankText, shortDescription, "guestShortDescription", dropped);
      const linkedIn = readOptionalUrl(linkedInUrl, "linkedInUrl", dropped, linkedInHosts);
      const gitHub = readOptionalUrl(gitHubUrl, "gitHubUrl", dropped, gitHubHosts);
      if (role !== undefined) guest.jobTitle = role;
      if (employer !== undefined) guest.company = employer;
      if (bio !== undefined) guest.shortDescription = bio;
      if (linkedIn !== undefined) guest.linkedInUrl = linkedIn;
      if (gitHub !== undefined) guest.gitHubUrl = gitHub;
    }
    guests.push(guest);
  }
  return guests;
}

const categorySchema = z.object({
  key: z.unknown(),
  name: z.string().trim().optional().nullable()
});
const audioHosts = new Set([storageHost]);
const dateFormatter = new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium", timeZone: "UTC" });

export function mapPublicEpisode(
  item: z.output<typeof episodeSchema>,
  dropped: DroppedOptionalFields,
  detail = false
): EpisodeSummary {
  const { slug, number, title, publishedAt } = item;
  const dateLabel = dateFormatter.format(new Date(`${publishedAt}T00:00:00Z`));
  const summary = readOptional(nonblankText, item.shortDescription, "shortDescription", dropped);
  const category = readOptional(categorySchema, item.category, "category", dropped);
  const categoryKey = readOptional(episodeCategoryKeySchema, category?.key, "category", dropped);
  const artworkUrl = readOptionalUrl(item.imageUrl, "imageUrl", dropped, imageHosts);
  const url = readOptionalUrl(item.url, "url", dropped);
  const audioUrl = readOptionalUrl(item.audioUrl, "audioUrl", dropped, audioHosts);
  const durationSeconds = readOptional(episodeNumber, item.durationSeconds, "durationSeconds", dropped);

  return {
    slug,
    number,
    title,
    publishedAt,
    dateLabel,
    guests: mapGuests(item.guests, dropped, detail),
    ...(summary !== undefined && { summary }),
    ...(category?.name && { category: category.name }),
    ...(categoryKey !== undefined && { categoryKey }),
    ...(artworkUrl !== undefined && { artworkUrl }),
    ...(url !== undefined && { url }),
    ...(audioUrl !== undefined && { audioUrl }),
    ...(durationSeconds !== undefined && { durationSeconds })
  };
}
