"use client";

import { FastForward, Gauge, Rewind, SkipBack, SkipForward, Volume2, VolumeX } from "lucide-react";

import { Button } from "@/components/ui/button";

import { clampPosition, formatDuration, getNextPlaybackRate, isSameTrack, playbackButtonLabel, playbackStatusLabels } from "./player-controls";
import { PlaybackIcon } from "./playback-icon";
import { PlayerProgress } from "./player-progress";
import { usePlayer } from "./store";
import type { Track } from "./types";

type FullPlayerProps = {
  track: Track;
};

export function FullPlayer({ track }: FullPlayerProps) {
  const { hasStarted, isMuted, mediaDuration, position, rate, setRate, status, toggleMuted, track: activeTrack } = usePlayer();
  const isCurrentTrack = isSameTrack(activeTrack, track);
  const durationSeconds = track.durationSeconds ?? (isCurrentTrack ? mediaDuration : undefined);
  const displayedDuration = durationSeconds ?? track.estimatedDurationSeconds;
  const isEstimatedDuration = durationSeconds === undefined && displayedDuration !== undefined;
  const canSeek = isCurrentTrack && hasStarted && durationSeconds !== undefined && status !== "failed";
  const playbackStatus = isCurrentTrack ? status : "ready";

  const playOrPause = () => {
    const player = usePlayer.getState();
    if (isSameTrack(player.track, track)) player.toggle();
    else player.load(track);
  };

  const seekTo = (nextPosition: number) => {
    if (!canSeek || durationSeconds === undefined) return;

    usePlayer.getState().seek(clampPosition(nextPosition, durationSeconds), track);
  };

  const seekBy = (amount: number) => {
    const player = usePlayer.getState();
    const startingPosition = isSameTrack(player.track, track) ? player.position : 0;
    seekTo(startingPosition + amount);
  };
  const skipBack = () => seekBy(-15);
  const rewind = () => seekBy(-5);
  const fastForward = () => seekBy(5);
  const skipForward = () => seekBy(15);

  const cycleRate = () => {
    setRate(getNextPlaybackRate(rate));
  };

  const currentPosition = clampPosition(isCurrentTrack && hasStarted ? position : 0, durationSeconds);

  return (
    <section aria-label="Player do episódio" className="min-h-45 rounded-m border border-border bg-card p-6 shadow-card dark:shadow-none md:h-45">
      <div className="flex h-full flex-col justify-between gap-5 md:gap-0">
        <div className="flex h-14 min-w-0 items-center gap-2 sm:gap-4">
          <Button aria-label={playbackButtonLabel(playbackStatus)} className="h-14 w-14 shrink-0" onClick={playOrPause} size="icon" variant="primary">
            <PlaybackIcon status={playbackStatus} size={24} />
          </Button>
          <div className="min-w-0 flex-1">
            <p className="font-primary text-[10px] leading-tight font-semibold uppercase tracking-wide text-primary sm:text-[11px] sm:tracking-[0.15em]" role="status">
              {playbackStatusLabels[playbackStatus]}
            </p>
            <h2 className="truncate font-secondary text-[15px] font-semibold leading-[19px] text-foreground">{track.title}</h2>
          </div>
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <Button aria-label={isMuted ? "Ativar volume" : "Silenciar"} aria-pressed={isMuted} className="h-10 w-10 bg-transparent p-0 text-muted-foreground hover:bg-transparent hover:text-foreground" onClick={toggleMuted} size="icon" variant="ghost">
              {isMuted ? <VolumeX aria-hidden size={16} /> : <Volume2 aria-hidden size={16} />}
            </Button>
            <Button aria-label={`Velocidade de reprodução: ${rate}x`} className="h-10 w-12 bg-transparent p-0 hover:bg-transparent sm:w-20" onClick={cycleRate} variant="ghost">
              <span className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-pill bg-secondary font-primary text-[13px] font-medium text-secondary-foreground"><Gauge aria-hidden className="hidden sm:block" size={14} />{rate}x</span>
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-3 font-primary text-[13px] tabular-nums text-muted-foreground">
          <span>{formatDuration(currentPosition)}</span>
          <PlayerProgress className="h-1.5 min-w-0 flex-1 cursor-pointer accent-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-default disabled:opacity-60" disabled={!canSeek} durationSeconds={durationSeconds} onPositionChange={seekTo} position={currentPosition} title={track.title} />
          <span className="shrink-0">
            {isEstimatedDuration ? <><span className="sr-only">Duração estimada </span><span aria-hidden>~</span></> : null}
            {displayedDuration !== undefined ? formatDuration(displayedDuration) : <><span className="sr-only">Duração indisponível</span><span aria-hidden>—:—</span></>}
          </span>
        </div>

        <div className="flex min-h-10 items-center justify-center gap-3 sm:gap-6 md:h-10">
          <Button aria-label="Voltar 15 segundos" className="h-10 bg-transparent px-0 font-primary text-xs text-muted-foreground hover:bg-transparent hover:text-foreground" disabled={!canSeek} onClick={skipBack} variant="ghost">
            <SkipBack aria-hidden size={16} /><span><span className="hidden sm:inline">Voltar </span>15s</span>
          </Button>
          <div className="flex items-center gap-1">
            <Button aria-label="Retroceder 5 segundos" className="h-10 w-10 bg-transparent p-0 text-muted-foreground hover:bg-transparent hover:text-foreground" disabled={!canSeek} onClick={rewind} size="icon" variant="ghost">
              <Rewind aria-hidden size={16} />
            </Button>
            <Button aria-label="Avançar 5 segundos" className="h-10 w-10 bg-transparent p-0 text-muted-foreground hover:bg-transparent hover:text-foreground" disabled={!canSeek} onClick={fastForward} size="icon" variant="ghost">
              <FastForward aria-hidden size={16} />
            </Button>
          </div>
          <Button aria-label="Avançar 15 segundos" className="h-10 bg-transparent px-0 font-primary text-xs text-muted-foreground hover:bg-transparent hover:text-foreground" disabled={!canSeek} onClick={skipForward} variant="ghost">
            <SkipForward aria-hidden size={16} /><span><span className="hidden sm:inline">Avançar </span>15s</span>
          </Button>
        </div>
      </div>
    </section>
  );
}
