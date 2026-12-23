import { z } from "zod";

const nullableText = z.string().nullable().default(null);
export const guestProfileSchema = z.object({
  id: z.number().int().positive().max(2147483647),
  version: z.number().int().positive(),
  name: z.string().trim().min(1),
  isRetired: z.boolean(),
  profilePhotoUrl: nullableText,
  jobTitle: nullableText,
  company: nullableText,
  linkedInUrl: nullableText,
  gitHubUrl: nullableText,
  shortDescription: nullableText,
});

// An empty array is a legitimate retry. A partial set must never be confirmed.
export const guestDuplicateCandidatesSchema = z
  .array(guestProfileSchema.partial({ version: true, isRetired: true }))
  .refine(
    (matches) => new Set(matches.map(({ id }) => id)).size === matches.length,
  );

// URL() alone repairs missing slashes and backslashes in HTTP authorities.
const absoluteHttp = /^https?:\/\/[^/\\\s?#]+(?:[/?#]|$)/i;
function photoUrl(value: string) {
  if (!value) return true;
  if (!absoluteHttp.test(value)) return false;
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) && !!url.hostname;
  } catch {
    return false;
  }
}
function socialUrl(value: string, kind: "github" | "linkedin") {
  if (!value) return true;
  if (!absoluteHttp.test(value)) return false;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.port || url.username || url.password)
      return false;
    const parts = url.pathname.slice(1).replace(/\/+$/, "").split("/");
    if (kind === "github")
      return (
        ["github.com", "www.github.com"].includes(url.hostname) &&
        parts.length === 1 &&
        /^(?!-)(?!.*--)[a-z\d-]+(?<!-)$/i.test(parts[0] ?? "") &&
        !["settings", "login", "explore", "orgs", "topics", "search"].includes(
          (parts[0] ?? "").toLowerCase(),
        )
      );
    return (
      /^(?:www\.|[a-z]{2}\.)?linkedin\.com$/.test(url.hostname) &&
      parts.length === 2 &&
      parts[0] === "in" &&
      /^[\p{L}\p{Nd}._-]+$/u.test(decodeURIComponent(parts[1] ?? ""))
    );
  } catch {
    return false;
  }
}
const optional = (limit: number) => z.string().trim().max(limit);
export const guestFormSchema = z.object({
  name: z.string().trim().min(1, "A guest name is required.").max(150),
  profilePhotoUrl: optional(2000).refine(
    photoUrl,
    "Use an absolute HTTP or HTTPS image URL.",
  ),
  jobTitle: optional(100),
  company: optional(150),
  linkedInUrl: optional(500).refine(
    (v) => socialUrl(v, "linkedin"),
    "Use an HTTPS LinkedIn personal profile URL under /in/.",
  ),
  gitHubUrl: optional(500).refine(
    (v) => socialUrl(v, "github"),
    "Use an HTTPS GitHub account URL.",
  ),
  shortDescription: optional(1000),
});
export const guestPageSchema = z.object({
  items: z.array(guestProfileSchema),
  page: z.number(),
  pageCount: z.number(),
  totalCount: z.number().int().nonnegative().optional(),
});
