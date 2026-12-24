import { LoaderCircle, Pause, Play, RotateCcw } from "lucide-react";

import type { PlaybackStatus } from "./types";

export function PlaybackIcon({ status, size }: { status: PlaybackStatus; size: number }) {
  const Icon = {
    ready: Play,
    loading: LoaderCircle,
    playing: Pause,
    paused: Play,
    failed: RotateCcw
  }[status];

  return <Icon aria-hidden className={status === "loading" ? "motion-safe:animate-spin" : undefined} size={size} />;
}
