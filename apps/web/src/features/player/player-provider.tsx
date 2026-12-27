"use client";

import type { ReactNode } from "react";
import { useEffect, useRef } from "react";

import { useMediaSession } from "./media-session";
import { usePlayer, type PlaybackRequest } from "./store";
import type { Track } from "./types";

function reportFailure(track: Track, request: PlaybackRequest) {
  const player = usePlayer.getState();
  if (player.track !== track || player.playRequest !== request || player.status === "failed") return;
  player.reportPlayback(track, request, "failed");
  console.warn("episode_player.playback_failed");
}

export function PlayerProvider({ children }: { children: ReactNode }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const confirmedRequest = useRef<PlaybackRequest | undefined>(undefined);
  const { isMuted, playRequest, rate, seekRequest, track } = usePlayer();
  const appliedSeekRequest = useRef<typeof seekRequest>(undefined);

  useMediaSession();

  useEffect(() => {
    const audio = audioRef.current;
    const current = usePlayer.getState();
    if (!audio || !track || !seekRequest || current.track !== track
        || current.seekRequest !== seekRequest || appliedSeekRequest.current === seekRequest) return;

    const normalizedSrc = new URL(track.src, window.location.origin).href;
    if (audio.src !== normalizedSrc) {
      audio.src = track.src;
    }
    if (audio.currentTime !== seekRequest.position) {
      audio.currentTime = seekRequest.position;
    }
    appliedSeekRequest.current = seekRequest;
  }, [seekRequest, track]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !track) return;

    const expectedSrc = new URL(track.src, window.location.origin).href;
    const isCurrentSource = () => usePlayer.getState().track === track && audio.currentSrc === expectedSrc;
    const readDuration = () => {
      if (isCurrentSource()) usePlayer.getState().setMediaDuration(track, audio.duration);
    };
    const handleTimeUpdate = () => {
      if (isCurrentSource() && audio.readyState >= audio.HAVE_METADATA && !audio.seeking) {
        usePlayer.getState().setPosition(audio.currentTime);
      }
    };
    const handlePlaying = () => {
      const player = usePlayer.getState();
      if (isCurrentSource() && !audio.paused && !audio.error && player.playRequest) {
        confirmedRequest.current = player.playRequest;
        player.reportPlayback(track, player.playRequest, "playing");
      }
    };
    const handleWaiting = () => {
      if (isCurrentSource() && !audio.paused && audio.readyState < audio.HAVE_FUTURE_DATA) {
        const player = usePlayer.getState();
        player.reportPlayback(track, player.playRequest, "loading");
      }
    };
    const handlePause = () => {
      const player = usePlayer.getState();
      if (!isCurrentSource() || !audio.paused || audio.error) return;
      if (player.hasStarted) handleTimeUpdate();
      if (player.playRequest && confirmedRequest.current === player.playRequest) {
        player.pause();
      }
    };
    const handleEnded = () => {
      if (isCurrentSource() && audio.ended) usePlayer.getState().pause();
    };
    const handleError = () => {
      const { playRequest } = usePlayer.getState();
      if (isCurrentSource() && audio.error && playRequest) reportFailure(track, playRequest);
    };

    const listeners = {
      durationchange: readDuration,
      timeupdate: handleTimeUpdate,
      playing: handlePlaying,
      waiting: handleWaiting,
      pause: handlePause,
      ended: handleEnded,
      error: handleError
    };

    readDuration();
    for (const [event, listener] of Object.entries(listeners)) {
      audio.addEventListener(event, listener);
    }
    return () => {
      for (const [event, listener] of Object.entries(listeners)) {
        audio.removeEventListener(event, listener);
      }
    };
  }, [track]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.defaultPlaybackRate = rate;
    audio.playbackRate = rate;
    audio.muted = isMuted;
  }, [isMuted, rate, track]);

  useEffect(() => {
    const audio = audioRef.current;
    const player = usePlayer.getState();
    if (!audio || !track || player.track !== track || player.playRequest !== playRequest) return;

    if (!playRequest) {
      audio.pause();
      return;
    }

    if (playRequest.reload || audio.error) {
      audio.load();
      audio.currentTime = player.position;
    }

    let disposed = false;
    const isCurrentRequest = () => {
      const current = usePlayer.getState();
      return !disposed && current.track === track && current.playRequest === playRequest;
    };
    void audio.play()
      .then(() => {
        if (isCurrentRequest() && !audio.paused && audio.readyState >= audio.HAVE_FUTURE_DATA) {
          confirmedRequest.current = playRequest;
          player.reportPlayback(track, playRequest, "playing");
        }
      })
      .catch((error: unknown) => {
        if (!isCurrentRequest()) return;
        if (error instanceof DOMException && error.name === "AbortError") player.pause();
        else reportFailure(track, playRequest);
      });
    return () => { disposed = true; };
  }, [playRequest, track]);

  return (
    <>
      {children}
      <audio aria-hidden className="hidden" preload="none" ref={audioRef} />
    </>
  );
}
