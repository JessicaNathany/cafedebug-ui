import assert from "node:assert/strict";
import test from "node:test";

import { episodeToTrack } from "../src/features/episodes/mappers.ts";
import { readPublicEpisode, readPublicEpisodes } from "../src/features/episodes/server/public-episode-api.ts";
import { listEpisodeCategories } from "../src/features/episodes/server/list-episode-categories.ts";
import { podcastEpisodeJsonLd } from "../src/features/episodes/structured-data.ts";
import { clampPosition, formatDuration, isSameTrack } from "../src/features/player/player-controls.ts";

const audioUrl = "https://media.example.test/episode.mp3";
const item = {
  slug: "episode-1", number: 1, title: "Episode one", shortDescription: "Episode summary",
  publishedAt: "2026-01-01", imageUrl: "https://example.test/cover.jpg",
  category: { key: "backend", name: "Backend" }, guests: []
};

test("a mixed catalog keeps missing, partial and complete playback fields independent", async (t) => {
  const items = [
    { ...item, audioUrl: null, durationSeconds: null },
    { ...item, audioUrl, durationSeconds: null },
    { ...item, durationSeconds: 45 },
    { ...item, audioUrl, durationSeconds: 121 }
  ];
  t.mock.method(globalThis, "fetch", async () => Response.json({ items, page: 1, pageCount: 1, totalCount: 4 }));
  const page = await readPublicEpisodes({ page: 1 }, 4);
  const [missing, audioOnly, durationOnly, complete] = page.items;
  assert.deepEqual(page.items.map((episode) => episode.durationLabel), [null, null, "45 s", "2 min"]);
  assert.equal(episodeToTrack(missing), null);
  assert.equal(episodeToTrack(durationOnly), null);
  const track = episodeToTrack(audioOnly);
  assert.equal(track.src, audioUrl);
  assert.equal(track.durationSeconds, null);
  assert.equal(clampPosition(30, track), 30);
  assert.equal(formatDuration(track.durationSeconds), "–:––");
  assert.equal(episodeToTrack(complete).durationSeconds, 121);

  const base = "https://example.test";
  assert.equal("duration" in podcastEpisodeJsonLd(audioOnly, base), false);
  assert.equal("associatedMedia" in podcastEpisodeJsonLd(durationOnly, base), false);
  assert.equal(podcastEpisodeJsonLd(complete, base).associatedMedia.contentUrl, audioUrl);
  assert.equal(podcastEpisodeJsonLd(complete, base).duration, "PT121S");
});

test("detail remains readable when the API omits both playback fields", async (t) => {
  t.mock.method(globalThis, "fetch", async () => Response.json({ ...item, description: "Show notes" }));
  const detail = await readPublicEpisode(item.slug);
  assert.equal(detail.showNotesHtml, "Show notes");
  assert.equal(detail.audioUrl, null);
  assert.equal(detail.durationMinutes, null);
  assert.equal(episodeToTrack(detail), null);
});

test("duplicate episode numbers map to distinct tracks even when the media URL matches", async (t) => {
  const items = [{ ...item, audioUrl }, { ...item, slug: "another-episode", audioUrl }];
  t.mock.method(globalThis, "fetch", async () => Response.json({ items, page: 1, pageCount: 1, totalCount: 2 }));
  const { items: [first, second] } = await readPublicEpisodes({ page: 1 }, 2);
  const firstTrack = episodeToTrack(first);
  const secondTrack = episodeToTrack(second);
  assert.equal(firstTrack.id, first.slug);
  assert.equal(secondTrack.id, second.slug);
  assert.equal(isSameTrack(firstTrack, secondTrack), false);
  assert.equal(isSameTrack(firstTrack, { ...firstTrack, durationSeconds: 121 }), true);
  assert.equal(isSameTrack(firstTrack, { ...firstTrack, src: "https://media.example.test/replacement.mp3" }), false);
});

test("filter options use exact keys from every unfiltered catalog page", async (t) => {
  const cloud = { ...item, category: { key: "computacao-em-nuvem-2", name: "Computação em Nuvem" } };
  const fetchMock = t.mock.method(globalThis, "fetch", async (url) => {
    const page = Number(url.searchParams.get("page"));
    const category = url.searchParams.get("category");
    const items = category ? [cloud] : page === 1 ? [item] : [item, cloud];
    return Response.json({ items, page, pageCount: category ? 1 : 2, totalCount: category ? 1 : 3 });
  });
  assert.deepEqual(await listEpisodeCategories(), [
    { key: "backend", label: "Backend" },
    { key: "computacao-em-nuvem-2", label: "Computação em Nuvem" }
  ]);
  const list = await readPublicEpisodes({ page: 1, category: "computacao-em-nuvem-2", guestId: 42 }, 6);
  assert.equal(list.items[0].categoryKey, "computacao-em-nuvem-2");
  assert.deepEqual(fetchMock.mock.calls.map(({ arguments: [url] }) => [
    url.searchParams.get("page"), url.searchParams.get("category"), url.searchParams.get("guestId")
  ]), [["1", null, null], ["2", null, null], ["1", "computacao-em-nuvem-2", "42"]]);
});

test("invalid supplied metadata still fails validation", async (t) => {
  const data = { ...item, description: "Show notes", audioUrl: "file:///invalid", durationSeconds: 60 };
  t.mock.method(globalThis, "fetch", async () => Response.json(data));
  await assert.rejects(readPublicEpisode(item.slug), { name: "ZodError" });
  data.audioUrl = audioUrl;
  data.durationSeconds = 0;
  await assert.rejects(readPublicEpisode(item.slug), { name: "ZodError" });
});
