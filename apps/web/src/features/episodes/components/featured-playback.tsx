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
  const position = clampPosition(isCurrentTrack ? player.position : 0, durationSeconds);

  function seekTo(nextPosition: number) {
    if (durationSeconds === undefined) return;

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
      {durationSeconds !== undefined ? (
        <PlayerProgress className="h-1.5 w-full cursor-pointer accent-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" durationSeconds={durationSeconds} onPositionChange={seekTo} position={position} title={track.title} />
      ) : null}
      <div className="flex items-center justify-between font-primary text-xs text-muted-foreground">
        <span><span role="status">{playbackNotice}</span>{!playbackNotice ? formatDuration(position) : null}</span>
        {durationSeconds !== undefined ? <span>{formatDuration(durationSeconds)}</span> : null}
      </div>
      <div className="flex items-center justify-between pt-1">
        <Button aria-label={`Velocidade de reprodução: ${player.rate}x`} className="h-8 px-3 font-primary text-xs" onClick={() => player.setRate(getNextPlaybackRate(player.rate))} variant="secondary">
          {player.rate === 1 ? "1.0x" : `${player.rate}x`}
        </Button>
        <div className="flex items-center gap-5">
          {durationSeconds !== undefined ? (
            <Button aria-label="Voltar 15 segundos" className="bg-transparent text-muted-foreground hover:bg-transparent" onClick={() => seekTo(position - 15)} size="icon" variant="ghost">
              <SkipBack aria-hidden size={20} />
            </Button>
          ) : null}
          <Button aria-label={status === "playing" ? "Pausar episódio em reprodução" : playbackButtonLabel(status, "Reproduzir episódio em destaque")} aria-pressed={status === "playing"} className="h-13 w-13" onClick={togglePlayback} size="icon" variant="primary">
            <PlaybackIcon status={status} size={20} />
          </Button>
          {durationSeconds !== undefined ? (
            <Button aria-label="Avançar 15 segundos" className="bg-transparent text-muted-foreground hover:bg-transparent" onClick={() => seekTo(position + 15)} size="icon" variant="ghost">
              <SkipForward aria-hidden size={20} />
            </Button>
          ) : null}
        </div>
        <Button aria-label={player.isMuted ? "Ativar volume" : "Silenciar"} aria-pressed={player.isMuted} className="bg-transparent text-muted-foreground hover:bg-transparent" onClick={player.toggleMuted} size="icon" variant="ghost">
          {player.isMuted ? <VolumeX aria-hidden size={20} /> : <Volume2 aria-hidden size={20} />}
        </Button>
      </div>
    </div>
  );
}
