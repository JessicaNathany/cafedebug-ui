import type { PlaybackStatus, Track } from "./types";

export const playbackRates = [1, 1.25, 1.5] as const;

export const playbackStatusLabels: Record<PlaybackStatus, string> = {
  ready: "Pronto para ouvir",
  loading: "Carregando áudio…",
  playing: "Tocando agora",
  paused: "Pausado",
  failed: "Falha no áudio"
};

export function playbackButtonLabel(status: PlaybackStatus, playLabel = "Reproduzir") {
  if (status === "loading") return "Cancelar carregamento";
  if (status === "playing") return "Pausar";
  if (status === "failed") return "Tentar novamente";
  return playLabel;
}

export function isSameTrack(active: Track | null, requested: Track): boolean {
  return active?.id === requested.id && active.src === requested.src;
}

export function formatDuration(seconds: number) {
  const normalizedSeconds = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(normalizedSeconds / 3600);
  const minutes = Math.floor((normalizedSeconds % 3600) / 60);
  const rest = normalizedSeconds % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(rest).padStart(2, "0")}`;
  }

  return `${minutes}:${String(rest).padStart(2, "0")}`;
}

export function clampPosition(position: number, durationSeconds?: number) {
  return Math.min(durationSeconds ?? Infinity, Math.max(0, position));
}

export function getNextPlaybackRate(rate: number) {
  const currentIndex = playbackRates.indexOf(rate as (typeof playbackRates)[number]);

  return playbackRates[(currentIndex + 1) % playbackRates.length] ?? playbackRates[0];
}
