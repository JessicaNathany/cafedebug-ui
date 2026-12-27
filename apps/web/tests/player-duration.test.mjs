import assert from "node:assert/strict";
import test from "node:test";

import { clampPosition } from "../src/features/player/player-controls.ts";
import { usePlayer } from "../src/features/player/store.ts";

const episode86 = {
  artist: "Café Debug",
  artworkUrl: "/episode-86.jpg",
  durationSeconds: 3352,
  id: "episode-86",
  slug: "episode-86",
  src: "/episode-86.mp3",
  title: "Episode 86"
};

const episode91 = {
  ...episode86,
  durationSeconds: 3453,
  id: "episode-91",
  slug: "episode-91",
  src: "/episode-91.mp3",
  title: "Episode 91"
};

test("the seek range expands beyond the manifest duration when the audio is longer", () => {
  usePlayer.getState().load(episode86);
  assert.equal(clampPosition(3400, usePlayer.getState().track), 3352);

  usePlayer.getState().setMediaDuration(episode86.src, 3412.376);

  assert.equal(clampPosition(3400, usePlayer.getState().track), 3400);
  assert.equal(clampPosition(3500, usePlayer.getState().track), 3412.376);
});

test("unavailable metadata keeps the manifest fallback and audio-only tracks can learn their duration", () => {
  usePlayer.getState().load(episode91);
  for (const unavailableDuration of [NaN, Infinity, 0, -1]) {
    usePlayer.getState().setMediaDuration(episode91.src, unavailableDuration);
    assert.equal(clampPosition(3500, usePlayer.getState().track), 3453);
  }

  usePlayer.getState().load({ ...episode91, durationSeconds: null });
  assert.equal(usePlayer.getState().track.durationSeconds, null);
  usePlayer.getState().setMediaDuration(episode91.src, 3513.678);
  assert.equal(clampPosition(3600, usePlayer.getState().track), 3513.678);
});

test("later audio updates can shorten the seek range and clamp the current position", () => {
  usePlayer.getState().load(episode91);
  usePlayer.getState().setMediaDuration(episode91.src, 3513.678);
  usePlayer.getState().setPosition(3490);
  usePlayer.getState().setMediaDuration(episode91.src, 3420);

  assert.equal(usePlayer.getState().position, 3420);
  assert.equal(clampPosition(3490, usePlayer.getState().track), 3420);
  assert.equal(episode91.durationSeconds, 3453);
});

test("a new episode starts with its own fallback and ignores duration updates from the old audio", () => {
  usePlayer.getState().load(episode86);
  usePlayer.getState().setMediaDuration(episode86.src, 3412.376);
  usePlayer.getState().load(episode91);
  usePlayer.getState().setMediaDuration(episode86.src, 3412.376);

  assert.equal(clampPosition(3500, usePlayer.getState().track), 3453);
  usePlayer.getState().setMediaDuration(episode91.src, 3513.678);
  assert.equal(clampPosition(3500, usePlayer.getState().track), 3500);
});
