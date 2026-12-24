export type Track = {
  id: string;
  title: string;
  artist?: string;
  artworkUrl?: string;
  src: string;
  durationSeconds?: number;
  estimatedDurationSeconds?: number;
  slug: string;
};

export type PlaybackStatus = "ready" | "loading" | "playing" | "paused" | "failed";
