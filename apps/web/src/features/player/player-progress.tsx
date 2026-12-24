"use client";

import { clampPosition, formatDuration } from "./player-controls";

type PlayerProgressProps = {
  className?: string;
  durationSeconds: number;
  onPositionChange: (position: number) => void;
  position: number;
  title: string;
};

export function PlayerProgress({ className, durationSeconds, onPositionChange, position, title }: PlayerProgressProps) {
  const currentPosition = clampPosition(position, durationSeconds);
  const accessibleLabel = `Progresso de ${title}: ${formatDuration(currentPosition)} de ${formatDuration(durationSeconds)}`;

  return (
    <input
      aria-label={accessibleLabel}
      className={className}
      max={durationSeconds}
      min={0}
      onChange={(event) => onPositionChange(Number(event.currentTarget.value))}
      step={Number.isInteger(durationSeconds) ? 1 : "any"}
      type="range"
      value={currentPosition}
    />
  );
}
