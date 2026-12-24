import type { Track } from "@/features/player/types";

import type { Episode, EpisodeSummary } from "./types";

export function toEpisodeSummary(episode: Episode | EpisodeSummary): EpisodeSummary {
  if (!("durationMinutes" in episode)) return episode;

  return {
    slug: episode.slug,
    number: episode.number,
    title: episode.title,
    publishedAt: episode.publishedAt,
    dateLabel: episode.dateLabel,
    summary: episode.summary,
    artworkUrl: episode.artworkUrl,
    category: episode.category,
    categoryKey: episode.categoryKey,
    ...(episode.audioUrl ? { audioUrl: episode.audioUrl } : {}),
    ...(episode.durationMinutes !== null ? { durationSeconds: episode.durationMinutes * 60 } : {}),
    guests: episode.guests.map(({ id, name, profilePhotoUrl, jobTitle, company }) => ({
      id,
      name,
      ...(profilePhotoUrl ? { profilePhotoUrl } : {}),
      ...(jobTitle ? { jobTitle } : {}),
      ...(company ? { company } : {})
    }))
  };
}

export function episodeToTrack(episode: Episode | EpisodeSummary): Track | null {
  const { slug, title, guests, artworkUrl, audioUrl, omnyAudioUrl, durationSeconds, estimatedDurationSeconds } = toEpisodeSummary(episode);
  const src = omnyAudioUrl ?? audioUrl;
  if (!src) return null;

  return {
    id: slug,
    slug,
    title,
    ...(guests.length ? { artist: guests.map(({ name }) => name).join(", ") } : {}),
    ...(artworkUrl ? { artworkUrl } : {}),
    src,
    ...(!omnyAudioUrl && durationSeconds !== undefined ? { durationSeconds } : {}),
    ...(omnyAudioUrl && estimatedDurationSeconds !== undefined ? { estimatedDurationSeconds } : {})
  };
}
