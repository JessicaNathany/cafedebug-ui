import { z } from "zod";

const isValidUrl = (value: string): boolean => {
  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
};

const isValidDateTime = (value: string): boolean => {
  const parsedDate = new Date(value);
  return !Number.isNaN(parsedDate.getTime());
};

export const episodeEditorSchema = z.object({
  guestIds: z.array(z.number().int().positive()),
  version: z.number().int().positive().nullable(),
  title: z
    .string()
    .trim()
    .min(1, "Title is required.")
    .max(140, "Title must have at most 140 characters."),
  shortDescription: z
    .string()
    .trim()
    .max(500, "Short description must have at most 500 characters."),
  description: z
    .string()
    .trim()
    .max(20_000, "Description is too long."),
  url: z
    .string()
    .trim()
    .refine(
      (value) => value.length === 0 || isValidUrl(value),
      "Episode link must be a valid URL."
    ),
  audioUrl: z
    .string()
    .trim()
    .max(2000, "Direct audio URL must have at most 2000 characters.")
    .pipe(z.url({ protocol: /^https?$/, error: "Enter a direct HTTP or HTTPS audio URL." })),
  durationSeconds: z
    .string()
    .trim()
    .regex(/^\d+$/, "Enter the duration in whole seconds.")
    .refine(
      (value) => Number(value) > 0 && Number(value) <= 2147483647,
      "Duration must be between 1 and 2,147,483,647 seconds."
    ),
  slug: z
    .string()
    .trim()
    .max(150, "Slug must have at most 150 characters.")
    .refine(
      (value) => value === "" || (/^[a-z0-9]+(-[a-z0-9]+)*$/.test(value) && !/^\d+$/.test(value)),
      "Use lowercase letters, digits, and hyphens with at least one letter or hyphen."
    ),
  imageUrl: z
    .string()
    .trim()
    .refine(
      (value) => value.length === 0 || isValidUrl(value),
      "Cover image URL must be a valid URL."
    ),
  tags: z
    .string()
    .trim()
    .max(500, "Tags field is too long."),
  publishedAt: z
    .string()
    .trim()
    .refine(
      (value) => value.length === 0 || isValidDateTime(value),
      "Publish datetime is invalid."
    ),
  number: z
    .string()
    .trim()
    .regex(/^\d*$/, "Episode number must be numeric."),
  categoryId: z
    .string()
    .trim()
    .regex(/^\d*$/, "Category ID must be numeric.")
});

export const episodeUpdateSchema = episodeEditorSchema.extend({
  audioUrl: z.string().trim().pipe(episodeEditorSchema.shape.audioUrl.or(z.literal(""))),
  durationSeconds: z.string().trim().pipe(episodeEditorSchema.shape.durationSeconds.or(z.literal("")))
});

export type EpisodeEditorSchemaValues = z.output<typeof episodeEditorSchema>;
