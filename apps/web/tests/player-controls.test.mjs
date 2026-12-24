import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import { episodeToTrack } from "../src/features/episodes/mappers.ts";
import { clampPosition, formatDuration, getNextPlaybackRate, isSameTrack } from "../src/features/player/player-controls.ts";
import { usePlayer } from "../src/features/player/store.ts";

const root = process.cwd();
const readSource = (file) => readFileSync(join(root, file), "utf8");

const track = {
  artist: "Café Debug",
  artworkUrl: "/mock/episode-142.svg",
  durationSeconds: 3200,
  id: "episode-142",
  slug: "como-passar-numa-entrevista-tecnica-em-2026",
  src: "/mock/sample-audio.m4a",
  title: "Como passar numa entrevista técnica em 2026"
};

test("player control helpers format, clamp and cycle playback rates consistently", () => {
  assert.equal(formatDuration(62), "1:02");
  assert.equal(formatDuration(3661), "1:01:01");
  assert.equal(clampPosition(-15, track.durationSeconds), 0);
  assert.equal(clampPosition(3300, track.durationSeconds), track.durationSeconds);
  assert.equal(clampPosition(130, 127.5), 127.5);
  assert.equal(clampPosition(30), 30);
  assert.equal(getNextPlaybackRate(1), 1.25);
  assert.equal(getNextPlaybackRate(1.25), 1.5);
  assert.equal(getNextPlaybackRate(1.5), 1);
});

test("an episode needs an audio URL for a track and preserves API duration independently", () => {
  const episode = {
    slug: "catalogue-episode",
    number: 142,
    title: "Entrevista técnica",
    publishedAt: "2026-01-01",
    dateLabel: "1 jan. 2026",
    guests: []
  };
  const audioUrl = "https://cafedebug-uploads.s3.us-east-2.amazonaws.com/fixture.wav";
  const withAudio = episodeToTrack({ ...episode, audioUrl });

  assert.equal(withAudio.src, audioUrl);
  assert.equal(withAudio.id, episode.slug);
  assert.equal("durationSeconds" in withAudio, false);
  assert.equal(episodeToTrack({ ...episode, audioUrl, durationSeconds: 127 }).durationSeconds, 127);
  assert.equal(episodeToTrack({ ...episode, durationSeconds: 127 }), null);
  assert.equal(episodeToTrack(episode), null);

  const omnyAudioUrl = "https://traffic.omny.fm/fixture.mp3";
  const omny = episodeToTrack({ ...episode, audioUrl, omnyAudioUrl, durationSeconds: 127 });
  assert.equal(omny.src, omnyAudioUrl);
  assert.equal(omny.id, episode.slug);
  assert.equal("durationSeconds" in omny, false);
});

test("the player accepts valid browser duration only for the loaded track with no API duration", (t) => {
  t.after(() => usePlayer.setState(usePlayer.getInitialState(), true));
  const { load, setMediaDuration } = usePlayer.getState();
  const audioOnly = { ...track, durationSeconds: undefined };
  const replacement = { ...audioOnly, src: "/mock/replacement.m4a" };

  load(track);
  setMediaDuration(track, 3100);
  assert.equal(usePlayer.getState().track.durationSeconds, 3200);
  assert.equal(usePlayer.getState().mediaDuration, undefined);

  load(audioOnly);
  for (const invalidDuration of [NaN, Infinity, 0, -1]) {
    setMediaDuration(audioOnly, invalidDuration);
    assert.equal(usePlayer.getState().mediaDuration, undefined);
  }
  setMediaDuration(audioOnly, 127.5);
  assert.equal(usePlayer.getState().mediaDuration, 127.5);
  assert.equal(usePlayer.getState().track.durationSeconds, undefined);
  setMediaDuration(audioOnly, Infinity);
  assert.equal(usePlayer.getState().mediaDuration, undefined);
  setMediaDuration(audioOnly, 127.5);

  assert.equal(isSameTrack(audioOnly, replacement), false);
  load(replacement);
  assert.equal(usePlayer.getState().mediaDuration, undefined);
  setMediaDuration(audioOnly, 127.5);
  assert.equal(usePlayer.getState().mediaDuration, undefined);
  setMediaDuration(replacement, 35);
  assert.equal(usePlayer.getState().mediaDuration, 35);
});

test("user seeks issue a new request while time updates only report position", (t) => {
  t.after(() => usePlayer.setState(usePlayer.getInitialState(), true));
  const { load, seek, setPosition } = usePlayer.getState();
  load(track);
  seek(1);
  const { seekRequest } = usePlayer.getState();
  assert.equal(seekRequest.position, 1);
  setPosition(1.25);
  assert.equal(usePlayer.getState().seekRequest, seekRequest);
  assert.equal(usePlayer.getState().position, 1.25);

  seek(1);
  const repeatedSeek = usePlayer.getState().seekRequest;
  assert.notEqual(repeatedSeek, seekRequest);
  assert.equal(usePlayer.getState().position, 1);
  load({ ...track, id: "another-episode" });
  assert.notEqual(usePlayer.getState().seekRequest, repeatedSeek);
  assert.equal(usePlayer.getState().seekRequest.position, 0);
});

test("seeking an unselected track stays paused and seeking the playing track keeps its request", (t) => {
  t.after(() => usePlayer.setState(usePlayer.getInitialState(), true));
  const { seek, play, pause, reportPlayback } = usePlayer.getState();

  seek(15, track);
  assert.equal(usePlayer.getState().track, track);
  assert.equal(usePlayer.getState().status, "paused");
  assert.equal(usePlayer.getState().hasStarted, false);
  assert.equal(usePlayer.getState().playRequest, undefined);
  assert.equal(usePlayer.getState().seekRequest.position, 15);

  play();
  const request = usePlayer.getState().playRequest;
  assert.equal(usePlayer.getState().status, "loading");
  reportPlayback(track, request, "playing");
  assert.equal(usePlayer.getState().hasStarted, true);
  seek(30, track);
  assert.equal(usePlayer.getState().status, "playing");
  assert.equal(usePlayer.getState().playRequest, request);

  pause();
  seek(45, track);
  assert.equal(usePlayer.getState().status, "paused");
  assert.equal(usePlayer.getState().hasStarted, true);
  assert.equal(usePlayer.getState().playRequest, undefined);
  assert.equal(usePlayer.getState().seekRequest.position, 45);
  usePlayer.getState().load({ ...track, id: "another-episode" });
  assert.equal(usePlayer.getState().hasStarted, false);
});

test("only the active playback request can confirm playback or fail, and failures can be retried", (t) => {
  t.after(() => usePlayer.setState(usePlayer.getInitialState(), true));
  const { load, pause, play, reportPlayback } = usePlayer.getState();

  load(track);
  const cancelledRequest = usePlayer.getState().playRequest;
  pause();
  reportPlayback(track, cancelledRequest, "failed");
  assert.equal(usePlayer.getState().status, "paused");

  play();
  const oldRequest = usePlayer.getState().playRequest;
  const nextTrack = { ...track, id: "next-episode" };
  load(nextTrack);
  const currentRequest = usePlayer.getState().playRequest;
  reportPlayback(track, oldRequest, "failed");
  reportPlayback(nextTrack, oldRequest, "playing");
  assert.equal(usePlayer.getState().status, "loading");

  reportPlayback(nextTrack, currentRequest, "failed");
  assert.equal(usePlayer.getState().status, "failed");
  assert.equal(usePlayer.getState().playRequest, undefined);
  play();
  const retryRequest = usePlayer.getState().playRequest;
  assert.equal(usePlayer.getState().status, "loading");
  assert.notEqual(retryRequest, currentRequest);
  assert.equal(retryRequest.reload, true);
  reportPlayback(nextTrack, retryRequest, "playing");
  assert.equal(usePlayer.getState().status, "playing");
});

test("both player surfaces use the shared accessible seek primitive", () => {
  const miniPlayerSource = readSource("src/features/player/mini-player.tsx");
  const fullPlayerSource = readSource("src/features/player/full-player.tsx");
  const progressSource = readSource("src/features/player/player-progress.tsx");

  assert.match(progressSource, /type="range"/);
  assert.match(progressSource, /aria-label=\{accessibleLabel\}/);
  assert.match(progressSource, /onPositionChange\(Number\(event\.currentTarget\.value\)\)/);
  assert.match(fullPlayerSource, /<PlayerProgress/);
  assert.match(fullPlayerSource, /onPositionChange=\{seekTo\}/);
  assert.match(fullPlayerSource, /<PlayerProgress[^>]*disabled=\{!canSeek\}/);
  assert.match(progressSource, /disabled=\{disabled \|\| durationSeconds === undefined\}/);
  assert.match(miniPlayerSource, /<PlayerProgress/);
  assert.match(miniPlayerSource, /onPositionChange=\{seek\}/);
});

test("compact player is fixed, reserves space and progressively discloses secondary controls", () => {
  const source = readSource("src/features/player/mini-player.tsx");

  assert.match(source, /fixed inset-x-0 bottom-0 z-40/);
  assert.match(source, /aria-hidden className="h-28 md:h-22"/);
  assert.match(source, /pb-\[env\(safe-area-inset-bottom\)\]/);
  assert.match(source, /Voltar 15 segundos/);
  assert.match(source, /Avançar 15 segundos/);
  assert.match(source, /aria-pressed=\{isMuted\}/);
  assert.match(source, /hidden lg:inline-flex/);
  assert.match(source, /md:hidden/);
  assert.match(source, /title=\{track\.title\}/);
});
