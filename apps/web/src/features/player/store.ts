import { create } from "zustand";

import { isSameTrack } from "./player-controls";
import type { PlaybackStatus, Track } from "./types";

export type PlaybackRequest = { reload: boolean };

type PlayerState = {
  track: Track | null;
  status: PlaybackStatus;
  hasStarted: boolean;
  playRequest: PlaybackRequest | undefined;
  isMuted: boolean;
  mediaDuration: number | undefined;
  position: number;
  rate: number;
  seekRequest: { position: number } | undefined;
  load: (track: Track) => void;
  toggle: () => void;
  play: () => void;
  pause: () => void;
  seek: (position: number, track?: Track) => void;
  reportPlayback: (track: Track, request: PlaybackRequest | undefined, status: "loading" | "playing" | "failed") => void;
  setMediaDuration: (track: Track, durationSeconds: number) => void;
  setPosition: (position: number) => void;
  setRate: (rate: number) => void;
  toggleMuted: () => void;
};

const createPlayerStore = () => create<PlayerState>((set, get) => ({
  track: null,
  status: "ready",
  hasStarted: false,
  playRequest: undefined,
  isMuted: false,
  mediaDuration: undefined,
  position: 0,
  rate: 1,
  seekRequest: undefined,
  load: (track) => set({
    track, status: "loading", hasStarted: false, playRequest: { reload: false },
    position: 0, mediaDuration: undefined, seekRequest: { position: 0 }
  }),
  toggle: () => {
    const player = get();
    if (player.playRequest) player.pause();
    else player.play();
  },
  play: () => set((state) => state.track && !state.playRequest
    ? { status: "loading", playRequest: { reload: state.status === "failed" } }
    : state),
  pause: () => set((state) => state.playRequest
    ? { status: "paused", playRequest: undefined }
    : state),
  seek: (position, track) => set((state) => {
    if (track && !isSameTrack(state.track, track)) {
      return {
        track, position, seekRequest: { position },
        status: "paused", hasStarted: false, playRequest: undefined, mediaDuration: undefined
      };
    }

    return state.track ? { position, seekRequest: { position } } : state;
  }),
  reportPlayback: (track, request, status) => set((state) => {
    if (!request || state.track !== track || state.playRequest !== request || state.status === status) return state;
    if (status === "failed") return { status, playRequest: undefined };
    return { status, hasStarted: state.hasStarted || status === "playing" };
  }),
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

type DevelopmentWindow = Window & {
  __cafeDebugPlayerStore?: ReturnType<typeof createPlayerStore>;
};

// Fast Refresh can reload this module while the current audio element stays mounted.
const developmentWindow = process.env.NODE_ENV === "development" && typeof window !== "undefined"
  ? window as DevelopmentWindow
  : undefined;

export const usePlayer = developmentWindow
  ? (developmentWindow.__cafeDebugPlayerStore ??= createPlayerStore())
  : createPlayerStore();
