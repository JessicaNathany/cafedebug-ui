"use client";

import { useEffect } from "react";

import { clampPosition } from "./player-controls";
import { usePlayer } from "./store";

type MediaSessionWithPositionState = MediaSession & {
  setPositionState?: (state?: MediaPositionState) => void;
};

export function useMediaSession() {
  const { track, status, mediaDuration, pause, play, position, rate } = usePlayer();
  const durationSeconds = track?.durationSeconds ?? mediaDuration;

  useEffect(() => {
    if (!("mediaSession" in navigator) || !track) {
      return;
    }

    if (typeof MediaMetadata === "function") {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title,
        ...(track.artist ? { artist: track.artist } : {}),
        ...(track.artworkUrl ? { artwork: [{ src: track.artworkUrl }] } : {})
      });
    }

    navigator.mediaSession.setActionHandler("play", () => play());
    navigator.mediaSession.setActionHandler("pause", () => pause());
    const seekBy = (seconds: number) => {
      const player = usePlayer.getState();
      if (player.track !== track || durationSeconds === undefined) return;
      player.seek(clampPosition(player.position + seconds, durationSeconds));
    };
    navigator.mediaSession.setActionHandler("seekbackward", durationSeconds === undefined ? null : () => seekBy(-15));
    navigator.mediaSession.setActionHandler("seekforward", durationSeconds === undefined ? null : () => seekBy(30));
  }, [durationSeconds, pause, play, track]);

  useEffect(() => {
    if (!("mediaSession" in navigator) || !track) {
      return;
    }

    navigator.mediaSession.playbackState = status === "playing" ? "playing" : "paused";

    const mediaSession = navigator.mediaSession as MediaSessionWithPositionState;
    mediaSession.setPositionState?.(durationSeconds === undefined ? undefined : {
      duration: durationSeconds,
      playbackRate: rate,
      position: clampPosition(position, durationSeconds)
    });
  }, [durationSeconds, status, position, rate, track]);
}
