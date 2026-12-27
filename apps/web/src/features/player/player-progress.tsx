"use client";

import { clampPosition, formatDuration } from "./player-controls";

type PlayerProgressProps = {
  className?: string;
  disabled?: boolean;
  durationSeconds: number | undefined;
  onPositionChange: (position: number) => void;
  position: number;
  title: string;
};

export function PlayerProgress({ className, disabled, durationSeconds, onPositionChange, position, title }: PlayerProgressProps) {
  const currentPosition = clampPosition(position, durationSeconds);
  const positionLabel = formatDuration(currentPosition);
  const accessibleLabel = durationSeconds === undefined
    ? `Progresso de ${title}: ${positionLabel}`
    : `Progresso de ${title}: ${positionLabel} de ${formatDuration(durationSeconds)}`;

  return (
    <input
      aria-label={accessibleLabel}
      className={className}
      disabled={disabled || durationSeconds === undefined}
      max={durationSeconds ?? 1}
      min={0}
      onChange={(event) => onPositionChange(Number(event.currentTarget.value))}
      step={Number.isInteger(durationSeconds) ? 1 : "any"}
      type="range"
      value={durationSeconds === undefined ? 0 : currentPosition}
    />
  );
}
