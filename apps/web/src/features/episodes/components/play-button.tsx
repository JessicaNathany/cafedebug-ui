"use client";

import { Play } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { episodeToTrack } from "@/features/episodes/mappers";
import { isSameTrack } from "@/features/player/player-controls";
import { usePlayer } from "@/features/player/store";

import type { Episode, EpisodeSummary } from "../types";

type PlayButtonProps = {
  episode: Episode | EpisodeSummary;
  label?: string;
  className?: string;
  iconOnly?: boolean;
  iconSize?: number;
};

export function PlayButton({ className, episode, iconOnly = false, iconSize = 16, label = "Reproduzir" }: PlayButtonProps) {
  const track = episodeToTrack(episode);
  if (!track) {
    return null;
  }

  const playEpisode = () => {
    const player = usePlayer.getState();
    if (isSameTrack(player.track, track)) {
      player.play();
    } else {
      player.load(track);
    }
  };

  return (
    <Button
      aria-label={label}
      className={cn(className)}
      onClick={playEpisode}
      size={iconOnly ? "icon" : "default"}
      variant="primary"
    >
      <Play aria-hidden size={iconSize} />
      {!iconOnly ? label : null}
    </Button>
  );
}
