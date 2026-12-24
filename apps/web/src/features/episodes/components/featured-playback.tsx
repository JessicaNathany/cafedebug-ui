"use client";

import { SkipBack, SkipForward, Volume2, VolumeX } from "lucide-react";

import { Button } from "@/components/ui/button";
import { clampPosition, formatDuration, getNextPlaybackRate, isSameTrack, playbackButtonLabel, playbackStatusLabels } from "@/features/player/player-controls";
import { PlaybackIcon } from "@/features/player/playback-icon";
import { PlayerProgress } from "@/features/player/player-progress";
import { usePlayer } from "@/features/player/store";
import type { Track } from "@/features/player/types";

export function FeaturedPlayback({ track }: { track: Track }) {
  const player = usePlayer();
  const isCurrentTrack = isSameTrack(player.track, track);
  const status = isCurrentTrack ? player.status : "ready";
  const playbackNotice = status === "loading" || status === "failed" ? playbackStatusLabels[status] : undefined;
  const durationSeconds = track.durationSeconds ?? (isCurrentTrack ? player.mediaDuration : undefined);
  const displayedDuration = durationSeconds ?? track.estimatedDurationSeconds;
  const isEstimatedDuration = durationSeconds === undefined && displayedDuration !== undefined;
  const canSeek = isCurrentTrack && player.hasStarted && durationSeconds !== undefined && status !== "failed";
  const position = clampPosition(isCurrentTrack && player.hasStarted ? player.position : 0, durationSeconds);

  function seekTo(nextPosition: number) {
    if (!canSeek || durationSeconds === undefined) return;

    player.seek(clampPosition(nextPosition, durationSeconds), track);
  }

  function togglePlayback() {
    if (isCurrentTrack) {
      player.toggle();
    } else {
      player.load(track);
    }
  }

  return (
    <div className="grid gap-3 border-t border-transparent pt-4">
      <div className="flex items-center gap-3 font-primary text-xs tabular-nums text-muted-foreground">
        <span className="shrink-0"><span role="status">{playbackNotice}</span>{!playbackNotice ? formatDuration(position) : null}</span>
        <PlayerProgress className="h-1.5 min-w-0 flex-1 cursor-pointer accent-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-default disabled:opacity-60" disabled={!canSeek} durationSeconds={durationSeconds} onPositionChange={seekTo} position={position} title={track.title} />
        <span className="shrink-0">
          {isEstimatedDuration ? <><span className="sr-only">Duração estimada </span><span aria-hidden>~</span></> : null}
          {displayedDuration !== undefined ? formatDuration(displayedDuration) : <><span className="sr-only">Duração indisponível</span><span aria-hidden>—:—</span></>}
        </span>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center pt-1">
        <Button aria-label={`Velocidade de reprodução: ${player.rate}x`} className="h-8 justify-self-start px-2 font-primary text-xs sm:px-3" onClick={() => player.setRate(getNextPlaybackRate(player.rate))} variant="secondary">
          {player.rate === 1 ? "1.0x" : `${player.rate}x`}
        </Button>
        <div className="flex items-center gap-1 sm:gap-5">
          <Button aria-label="Voltar 15 segundos" className="bg-transparent text-muted-foreground hover:bg-transparent" disabled={!canSeek} onClick={() => seekTo(position - 15)} size="icon" variant="ghost">
            <SkipBack aria-hidden size={20} />
          </Button>
          <Button aria-label={status === "playing" ? "Pausar episódio em reprodução" : playbackButtonLabel(status, "Reproduzir episódio em destaque")} aria-pressed={status === "playing"} className="h-13 w-13" onClick={togglePlayback} size="icon" variant="primary">
            <PlaybackIcon status={status} size={20} />
          </Button>
          <Button aria-label="Avançar 15 segundos" className="bg-transparent text-muted-foreground hover:bg-transparent" disabled={!canSeek} onClick={() => seekTo(position + 15)} size="icon" variant="ghost">
            <SkipForward aria-hidden size={20} />
          </Button>
        </div>
        <Button aria-label={player.isMuted ? "Ativar volume" : "Silenciar"} aria-pressed={player.isMuted} className="justify-self-end bg-transparent text-muted-foreground hover:bg-transparent" onClick={player.toggleMuted} size="icon" variant="ghost">
          {player.isMuted ? <VolumeX aria-hidden size={20} /> : <Volume2 aria-hidden size={20} />}
        </Button>
      </div>
    </div>
  );
}
