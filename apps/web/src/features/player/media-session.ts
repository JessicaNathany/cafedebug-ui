"use client";

import { useEffect } from "react";

import { clampPosition } from "./player-controls";
import { usePlayer } from "./store";

type MediaSessionWithPositionState = MediaSession & {
  setPositionState?: (state?: MediaPositionState) => void;
};

export function useMediaSession(audioRef: React.RefObject<HTMLAudioElement | null>) {
  const { track, isPlaying, pause, play, setPosition } = usePlayer();

  useEffect(() => {
    if (!("mediaSession" in navigator) || !track) {
      return;
    }

    navigator.mediaSession.metadata = new MediaMetadata({
      title: track.title,
      artist: track.artist,
      artwork: [{ src: track.artworkUrl, sizes: "512x512", type: "image/svg+xml" }]
    });

    navigator.mediaSession.setActionHandler("play", () => play());
    navigator.mediaSession.setActionHandler("pause", () => pause());
    navigator.mediaSession.setActionHandler("seekbackward", () => {
      const audio = audioRef.current;
      if (!audio) {
        return;
      }

      const next = clampPosition(audio.currentTime - 15, track);
      setPosition(next);
      audio.currentTime = next;
    });
    navigator.mediaSession.setActionHandler("seekforward", () => {
      const audio = audioRef.current;
      if (!audio) {
        return;
      }

      const next = clampPosition(audio.currentTime + 30, track);
      setPosition(next);
      audio.currentTime = next;
    });
  }, [audioRef, pause, play, setPosition, track]);

  useEffect(() => {
    if (!("mediaSession" in navigator)) {
      return;
    }

    navigator.mediaSession.playbackState = isPlaying ? "playing" : "paused";

    const audio = audioRef.current;
    if (!audio) {
      return;
    }

    const mediaSession = navigator.mediaSession as MediaSessionWithPositionState;
    const duration = track?.durationSeconds;
    if (!duration) {
      mediaSession.setPositionState?.();
      return;
    }
    mediaSession.setPositionState?.({
      duration,
      playbackRate: audio.playbackRate || 1,
      position: Math.min(audio.currentTime || 0, duration)
    });
  }, [audioRef, isPlaying, track?.durationSeconds]);
}
