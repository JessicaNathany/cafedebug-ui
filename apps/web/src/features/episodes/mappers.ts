import type { Track } from "@/features/player/types";

import type { Episode } from "./types";

export function episodeToTrack(episode: Episode): Track | null {
  if (!episode.audioUrl) return null;

  return {
    id: `${episode.number}`,
    slug: episode.slug,
    title: episode.title,
    artist: episode.guests.map((guest) => guest.name).join(", ") || "CaféDebug",
    artworkUrl: episode.artworkUrl,
    src: episode.audioUrl,
    durationSeconds: episode.durationMinutes === null ? null : Math.round(episode.durationMinutes * 60)
  };
}
