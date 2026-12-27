import assert from "node:assert/strict";
import test from "node:test";

import { podcastEpisodeJsonLd, serializeJsonLd } from "../src/features/episodes/structured-data.ts";

const episode = {
  slug: "entrevista-tecnica-2026",
  title: "Como passar numa entrevista técnica em 2026",
  publishedAt: "2026-06-12"
};
const site = "https://cafedebug.com.br";

test("episode JSON-LD keeps canonical identity and omits absent media", () => {
  const result = podcastEpisodeJsonLd(episode, site);
  assert.equal(result["@type"], "PodcastEpisode");
  assert.equal(result.name, episode.title);
  assert.equal(result.url, `${site}/episodes/${episode.slug}`);
  assert.equal(result.datePublished, episode.publishedAt);
  assert.equal("duration" in result, false);
  assert.equal("associatedMedia" in result, false);
});

test("episode JSON-LD uses exact duration and safely serializes HTML-sensitive content", () => {
  const title = "</script> Café & Debug";
  const audioUrl = "https://media.example.com/episode.mp3";
  const data = podcastEpisodeJsonLd({ ...episode, title, audioUrl, durationSeconds: 121 }, site);
  assert.equal(data.duration, "PT121S");
  assert.equal(data.associatedMedia.contentUrl, audioUrl);

  const serialized = serializeJsonLd(data);
  assert.doesNotMatch(serialized, /[<>&]/);
  assert.equal(JSON.parse(serialized).name, title);
});
