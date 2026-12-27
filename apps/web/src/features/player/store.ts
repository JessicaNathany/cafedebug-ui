import { create } from "zustand";

import type { Track } from "./types";

type PlayerState = {
  track: Track | null;
  isPlaying: boolean;
  isMuted: boolean;
  position: number;
  rate: number;
  load: (track: Track) => void;
  toggle: () => void;
  play: () => void;
  pause: () => void;
  setMediaDuration: (src: string, durationSeconds: number) => void;
  setPosition: (position: number) => void;
  setRate: (rate: number) => void;
  toggleMuted: () => void;
};

export const usePlayer = create<PlayerState>((set) => ({
  track: null,
  isPlaying: false,
  isMuted: false,
  position: 0,
  rate: 1,
  load: (track) => set({ track, isPlaying: true, position: 0 }),
  toggle: () => set((state) => ({ isPlaying: !state.isPlaying })),
  play: () => set({ isPlaying: true }),
  pause: () => set({ isPlaying: false }),
  setMediaDuration: (src, durationSeconds) => {
    if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) return;

    set((state) => {
      const { track, position } = state;
      if (!track || track.src !== src || track.durationSeconds === durationSeconds) return state;

      return {
        track: { ...track, durationSeconds },
        position: Math.min(position, durationSeconds)
      };
    });
  },
  setPosition: (position) => set({ position }),
  setRate: (rate) => set({ rate }),
  toggleMuted: () => set((state) => ({ isMuted: !state.isMuted }))
}));
