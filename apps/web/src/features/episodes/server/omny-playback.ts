import "server-only";

import { z } from "zod";

import { publicHttpsUrl } from "../public-catalog-schema";
import type { EpisodeSummary } from "../types";
import { forOmnyRead } from "./catalog-telemetry";
import { CatalogReadError, readCatalog, type CatalogContext } from "./public-catalog";

const omnyPrograms = new Map([
  ["cafe-de-bug", {
    organizationId: "f7f86f6a-2fbd-4ac7-ab53-b01900e5d187",
    programId: "06aad3f7-5237-465a-af7b-b03c0125d480"
  }],
  ["caf-debug-seu-podcast-de-tecnologia", {
    organizationId: "4dc4c11a-5a07-47d5-a5d5-b3b50010fd77",
    programId: "3eac40a1-da0c-4b83-aff9-b3f5014eda26"
  }]
]);

const omnyPageHosts = new Set(["omny.fm"]);
const omnyAudioPrefixes = new Map([
  ["traffic.omny.fm", ""],
  ["www.omnycontent.com", ""],
  ["prfx.byspotify.com", "/e/traffic.omny.fm"],
  ["pscrb.fm", "/rss/p/traffic.omny.fm"]
]);
const episodePagePath = /^\/shows\/([a-z0-9-]+)\/([a-z0-9-]{1,150})\/?$/;
const clipSchema = z.object({
  Id: z.uuid(),
  Slug: z.string(),
  ProgramSlug: z.string(),
  OrganizationId: z.uuid(),
  ProgramId: z.uuid(),
  PublishState: z.literal("Published"),
  Visibility: z.enum(["Public", "Unlisted"]),
  AudioUrl: z.string().nullable(),
  DurationSeconds: z.number().positive().optional().catch(undefined)
});

type OmnyPlayback = {
  omnyAudioUrl: string;
  estimatedDurationSeconds?: number;
};

function readClipReference(episodeUrl: string | undefined) {
  const pageUrl = publicHttpsUrl(episodeUrl, omnyPageHosts);
  if (!pageUrl) return;
  const [, programSlug, clipSlug] = episodePagePath.exec(new URL(pageUrl).pathname) ?? [];
  if (!programSlug || !clipSlug) return;
  const program = omnyPrograms.get(programSlug);
  if (program) return { programSlug, clipSlug, ...program };
}

function readAudioUrl(source: string, clip: z.output<typeof clipSchema>): string | undefined {
  const checkedUrl = publicHttpsUrl(source);
  if (!checkedUrl) return;
  const url = new URL(checkedUrl);
  const prefix = omnyAudioPrefixes.get(url.hostname);
  const mediaPath = `/d/clips/${clip.OrganizationId}/${clip.ProgramId}/${clip.Id}/audio.mp3`;
  if (prefix !== undefined && url.pathname === prefix + mediaPath) return checkedUrl;
}

export async function resolveOmnyPlayback(episodeUrl: string | undefined, context: CatalogContext): Promise<OmnyPlayback | undefined> {
  const reference = readClipReference(episodeUrl);
  if (!reference) return;
  const endpoint = `https://api.omny.fm/programs/${reference.programSlug}/clips/${reference.clipSlug}`;

  try {
    return await readCatalog<OmnyPlayback | undefined>(forOmnyRead(context), async (options) => {
      const response = await fetch(endpoint, { ...options, headers: { accept: "application/json" } });
      const isJson = response.headers.get("content-type")?.split(";")[0]?.trim() === "application/json";
      const data: unknown = response.status === 200 && isJson ? await response.json() : undefined;
      return { status: response.status, headers: response.headers, data };
    }, ({ data, status }) => {
      if (status === 404) return { outcome: "not_found", value: undefined };
      if (status !== 200) throw new CatalogReadError("http_error");
      const clip = clipSchema.safeParse(data);
      if (
        !clip.success || clip.data.Slug !== reference.clipSlug || clip.data.ProgramSlug !== reference.programSlug
        || clip.data.OrganizationId !== reference.organizationId || clip.data.ProgramId !== reference.programId
      ) {
        throw new CatalogReadError("schema_error");
      }
      if (!clip.data.AudioUrl) return { outcome: "empty", value: undefined };
      const audioUrl = readAudioUrl(clip.data.AudioUrl, clip.data);
      if (!audioUrl) throw new CatalogReadError("schema_error");
      const estimatedDurationSeconds = clip.data.DurationSeconds;
      return {
        outcome: "ok",
        value: {
          omnyAudioUrl: audioUrl,
          ...(estimatedDurationSeconds !== undefined ? { estimatedDurationSeconds } : {})
        },
        itemCount: 1
      };
    });
  } catch (error) {
    if (!(error instanceof CatalogReadError)) throw error;
  }
}

export async function withOmnyPlayback<T extends EpisodeSummary>(episode: T, context: CatalogContext): Promise<T> {
  const playback = await resolveOmnyPlayback(episode.url, context);
  return playback ? { ...episode, ...playback } : episode;
}
