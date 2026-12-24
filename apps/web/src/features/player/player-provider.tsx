"use client";

import type { ReactNode } from "react";
import { useEffect, useRef } from "react";

import { useMediaSession } from "./media-session";
import { usePlayer } from "./store";

export function PlayerProvider({ children }: { children: ReactNode }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const { isMuted, isPlaying, pause, rate, seekRequest, setMediaDuration, setPosition, track } = usePlayer();

  useMediaSession();

  useEffect(() => {
    const audio = audioRef.current;
    const current = usePlayer.getState();
    if (!audio || !track || !seekRequest || current.track !== track || current.seekRequest !== seekRequest) return;

    const normalizedSrc = new URL(track.src, window.location.origin).toString();
    if (audio.src !== normalizedSrc) {
      audio.src = track.src;
    }
    if (audio.currentTime !== seekRequest.position) {
      audio.currentTime = seekRequest.position;
    }
  }, [seekRequest, track]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !track) return;

    audio.playbackRate = rate;
    audio.muted = isMuted;

    if (!isPlaying) {
      audio.pause();
      return;
    }

    const playPromise = audio.play();
    if (playPromise) {
      playPromise.catch((error) => {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }

        console.error("Failed to autoplay track", error);
        if (usePlayer.getState().track === track) pause();
      });
    }
  }, [isMuted, isPlaying, pause, rate, track]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !track || track.durationSeconds !== undefined) return;

    const expectedSrc = new URL(track.src, window.location.origin).href;
    const readDuration = () => {
      if (audio.currentSrc === expectedSrc) {
        setMediaDuration(track, audio.duration);
      }
    };

    readDuration();
    audio.addEventListener("durationchange", readDuration);
    return () => audio.removeEventListener("durationchange", readDuration);
  }, [setMediaDuration, track]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) {
      return;
    }

    const isCurrentSource = () => {
      const { track: activeTrack } = usePlayer.getState();
      return activeTrack && audio.currentSrc === new URL(activeTrack.src, window.location.origin).href;
    };
    const handleTimeUpdate = () => {
      if (isCurrentSource()) setPosition(audio.currentTime);
    };
    const handleEnded = () => {
      if (isCurrentSource()) pause();
    };

    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("ended", handleEnded);

    return () => {
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("ended", handleEnded);
    };
  }, [pause, setPosition]);

  return (
    <>
      {children}
      <audio aria-hidden className="hidden" preload="metadata" ref={audioRef} />
    </>
  );
}
