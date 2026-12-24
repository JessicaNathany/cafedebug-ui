"use client";

import { Pause, Play, SkipBack, SkipForward, Volume2, VolumeX } from "lucide-react";

import { Button } from "@/components/ui/button";
import { clampPosition, formatDuration, getNextPlaybackRate, isSameTrack } from "@/features/player/player-controls";
import { PlayerProgress } from "@/features/player/player-progress";
import { usePlayer } from "@/features/player/store";
import type { Track } from "@/features/player/types";

export function FeaturedPlayback({ track }: { track: Track }) {
  const player = usePlayer();
  const isCurrentTrack = isSameTrack(player.track, track);
  const isPlaying = isCurrentTrack && player.isPlaying;
  const durationSeconds = track.durationSeconds ?? (isCurrentTrack ? player.mediaDuration : undefined);
  const position = clampPosition(isCurrentTrack ? player.position : 0, durationSeconds);

  function seekTo(nextPosition: number) {
    if (durationSeconds === undefined) return;

    if (!isCurrentTrack) {
      player.load(track);
    }
    player.seek(clampPosition(nextPosition, durationSeconds));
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
        <span>{formatDuration(position)}</span>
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
          <Button aria-label={isPlaying ? "Pausar episódio em reprodução" : "Reproduzir episódio em destaque"} aria-pressed={isPlaying} className="h-13 w-13" onClick={togglePlayback} size="icon" variant="primary">
            {isPlaying ? <Pause aria-hidden size={20} /> : <Play aria-hidden size={20} />}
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
