import { create } from "zustand";

import type { Track } from "./types";

type PlayerState = {
  track: Track | null;
  isPlaying: boolean;
  isMuted: boolean;
  mediaDuration: number | undefined;
  position: number;
  rate: number;
  seekRequest: { position: number } | undefined;
  load: (track: Track) => void;
  toggle: () => void;
  play: () => void;
  pause: () => void;
  seek: (position: number) => void;
  setMediaDuration: (track: Track, durationSeconds: number) => void;
  setPosition: (position: number) => void;
  setRate: (rate: number) => void;
  toggleMuted: () => void;
};

export const usePlayer = create<PlayerState>((set) => ({
  track: null,
  isPlaying: false,
  isMuted: false,
  mediaDuration: undefined,
  position: 0,
  rate: 1,
  seekRequest: undefined,
  load: (track) => set({ track, isPlaying: true, position: 0, mediaDuration: undefined, seekRequest: { position: 0 } }),
  toggle: () => set((state) => ({ isPlaying: !state.isPlaying })),
  play: () => set({ isPlaying: true }),
  pause: () => set({ isPlaying: false }),
  seek: (position) => set((state) => state.track ? { position, seekRequest: { position } } : state),
  setMediaDuration: (track, durationSeconds) => set((state) => {
    if (state.track !== track || track.durationSeconds !== undefined) return state;

    const mediaDuration = Number.isFinite(durationSeconds) && durationSeconds > 0
      ? durationSeconds
      : undefined;
    return state.mediaDuration === mediaDuration ? state : { mediaDuration };
  }),
  setPosition: (position) => set({ position }),
  setRate: (rate) => set({ rate }),
  toggleMuted: () => set((state) => ({ isMuted: !state.isMuted }))
}));
