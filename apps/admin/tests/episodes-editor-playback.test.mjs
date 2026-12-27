import assert from "node:assert/strict";
import test from "node:test";

import { parseEpisodeRecord } from "../src/features/episodes/parsers.ts";
import { episodeEditorSchema, episodeUpdateSchema } from "../src/features/episodes/schemas/episode.schema.ts";
import { toEpisodeEditorDefaults, toEpisodeRequestPayload } from "../src/features/episodes/transformers.ts";

const audioUrl = "https://example.com/episode.mp3";
const episode = { id: 42, title: "Episode 42", version: 3, url: "https://example.com/show" };

test("existing episodes with missing playback can be saved, archived and published", () => {
  for (const fields of [{}, { audioUrl: null, durationSeconds: null }]) {
    const defaults = toEpisodeEditorDefaults(parseEpisodeRecord({ ...episode, ...fields }));
    assert.equal(defaults.audioUrl, "");
    assert.equal(defaults.durationSeconds, "");
    const values = episodeUpdateSchema.parse({ ...defaults, title: "Updated title" });

    for (const action of ["save-draft", "archive", "publish"]) {
      const payload = toEpisodeRequestPayload({ values, action });
      assert.equal(payload.title, "Updated title");
      assert.equal(payload.url, episode.url);
      assert.equal("audioUrl" in payload, false);
      assert.equal("durationSeconds" in payload, false);
    }
  }
});

test("edit saves each playback field independently and omits cleared values", () => {
  const defaults = toEpisodeEditorDefaults(parseEpisodeRecord({ ...episode, audioUrl, durationSeconds: 90 }));
  const save = (changes) => toEpisodeRequestPayload({
    values: episodeUpdateSchema.parse({ ...defaults, ...changes }),
    action: "save-draft"
  });
  const audioOnly = save({ audioUrl: "  http://example.com/new.mp3 ", durationSeconds: " " });
  assert.equal(audioOnly.audioUrl, "http://example.com/new.mp3");
  assert.equal("durationSeconds" in audioOnly, false);

  const durationOnly = save({ audioUrl: "  ", durationSeconds: " 123 " });
  assert.equal("audioUrl" in durationOnly, false);
  assert.equal(durationOnly.durationSeconds, 123);
});

test("adding playback metadata does not create an episode link on the next save", () => {
  const record = parseEpisodeRecord({ ...episode, url: null, audioUrl, durationSeconds: null });
  const defaults = toEpisodeEditorDefaults(record);
  assert.equal(defaults.url, "");
  assert.equal(defaults.audioUrl, audioUrl);
  const values = episodeUpdateSchema.parse({ ...defaults, durationSeconds: "42" });
  const payload = toEpisodeRequestPayload({ values, action: "publish" });
  assert.equal("url" in payload, false);
  assert.equal(payload.audioUrl, audioUrl);
  assert.equal(payload.durationSeconds, 42);
});

test("new episodes still require both playback fields", () => {
  const values = { ...toEpisodeEditorDefaults(null), title: episode.title, audioUrl, durationSeconds: "90" };
  assert.ok(episodeEditorSchema.safeParse(values).success);
  for (const field of ["audioUrl", "durationSeconds"]) {
    const result = episodeEditorSchema.safeParse({ ...values, [field]: " " });
    assert.equal(result.success, false);
    assert.deepEqual(result.error.issues[0].path, [field]);
  }
});

test("editing rejects invalid playback even when the other field is blank", () => {
  const values = toEpisodeEditorDefaults(parseEpisodeRecord(episode));
  for (const badUrl of ["ftp://example.com/file", "not a URL", audioUrl + "x".repeat(2000)]) {
    assert.equal(episodeUpdateSchema.safeParse({ ...values, audioUrl: badUrl }).success, false);
  }
  for (const durationSeconds of ["0", "-1", "1.5", "1e2", "2147483648"]) {
    assert.equal(episodeUpdateSchema.safeParse({ ...values, durationSeconds }).success, false);
  }
});
