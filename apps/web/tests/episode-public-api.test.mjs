import assert from "node:assert/strict";
import { once } from "node:events";
import http from "node:http";
import { register } from "node:module";
import test from "node:test";

import { episodeToTrack } from "../src/features/episodes/mappers.ts";
import { podcastEpisodeJsonLd } from "../src/features/episodes/structured-data.ts";
import { isSameTrack } from "../src/features/player/player-controls.ts";

// The application bundler interprets `server-only` and Orval's extensionless barrels.
// This test runs without a Next.js process and supplies their Node equivalents.
register(`data:text/javascript,${encodeURIComponent(`
  export async function resolve(specifier, context, nextResolve) {
    if (specifier === "server-only") {
      return { url: "data:text/javascript,export%20{}", shortCircuit: true };
    }
    try {
      return await nextResolve(specifier, context);
    } catch (error) {
      if (error.code !== "ERR_MODULE_NOT_FOUND" || !specifier.startsWith(".")
          || !context.parentURL?.includes("/packages/api-client/src/")) throw error;
      return nextResolve(specifier + "/index.ts", context);
    }
  }
`)}`, import.meta.url);

const storage = "https://cafedebug-uploads.s3.us-east-2.amazonaws.com";
const episode = {
  slug: "catalog-slug",
  title: "A title different from its slug",
  number: 472,
  publishedAt: "2026-01-31",
  audioUrl: `${storage}/catalog-test.mp3`,
  durationSeconds: 184,
  imageUrl: "https://localhost/internal-artwork.jpg",
  shortDescription: "Resumo CAFÉ_PRIVATE",
  category: { key: "other-topic", name: "Outro tema" },
  guests: [{ id: 7, name: "GUEST_PRIVATE" }, { id: 2, name: "Another guest" }, { id: 7, name: "Duplicate" }]
};

function json(response, value, status = 200) {
  response.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(value));
}

test("generated public catalog client validates and logs real HTTP exchanges", async (t) => {
  const calls = [];
  const log = [];
  let reply;
  const server = http.createServer((request, response) => {
    calls.push({ url: request.url, headers: request.headers });
    reply(request, response);
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });

  const originalBaseUrl = process.env.WEB_API_BASE_URL;
  process.env.WEB_API_BASE_URL = `http://127.0.0.1:${server.address().port}`;
  const { createCatalogContext, listPublicEpisodes, getPublicEpisode } = await import(
    "../src/features/episodes/server/public-catalog.ts"
  );
  const { getEpisodeList } = await import("../src/features/episodes/server/get-episode-list.ts");
  const { listEpisodeCategories } = await import("../src/features/episodes/server/list-episode-categories.ts");
  if (originalBaseUrl === undefined) delete process.env.WEB_API_BASE_URL;
  else process.env.WEB_API_BASE_URL = originalBaseUrl;

  for (const level of ["info", "warn", "error"]) {
    t.mock.method(console, level, (message) => log.push(JSON.parse(message)));
  }
  const context = createCatalogContext("list");
  const detailContext = { ...context, operation: "detail" };
  const relatedContext = { ...context, operation: "related" };
  const page = { page: 1, pageSize: 6 };

  await t.test("preserves API order, exact duration and checked public URLs", async () => {
    reply = (_request, response) => json(response, { ...page, items: [episode], pageCount: 1, totalCount: 1 });
    const result = await listPublicEpisodes({
      ...page, search: "CAFÉ_PRIVATE %", category: "backend", descending: false, sortBy: "publishedAt"
    }, context);
    const received = new URL(calls.at(-1).url, "http://localhost");
    assert.equal(received.pathname, "/api/v1/public/episodes");
    assert.deepEqual(Object.fromEntries(received.searchParams), {
      page: "1", pageSize: "6", search: "CAFÉ_PRIVATE %", category: "backend", descending: "false", sortBy: "publishedAt"
    });
    assert.deepEqual(result.items[0].guests.map(({ id }) => id), [7, 2]);
    assert.equal(result.items[0].durationSeconds, 184);
    assert.equal(result.items[0].audioUrl, `${storage}/catalog-test.mp3`);
    assert.equal(result.items[0].artworkUrl, undefined);
    assert.equal(result.items[0].category, "Outro tema");
    assert.match(result.items[0].dateLabel, /31/);
    assert.equal(calls.at(-1).headers.authorization, undefined);
    assert.equal(calls.at(-1).headers.cookie, undefined);
    assert.match(calls.at(-1).headers.traceparent, new RegExp(`^00-${context.traceId}-[a-f0-9]{16}-00$`));
    assert.deepEqual(log.at(-1).droppedFields, { imageUrl: 1, guests: 1 });
  });

  await t.test("maps all media combinations independently, keeping distinct slugs for a shared audio URL", async () => {
    const items = [
      episode,
      { ...episode, slug: "audio-only", durationSeconds: null },
      { ...episode, slug: "duration-only", audioUrl: "file:///invalid" },
      { ...episode, slug: "no-playback", audioUrl: null, durationSeconds: 0 }
    ];
    reply = (_request, response) => json(response, { ...page, items, pageCount: 1, totalCount: items.length });
    const [both, audioOnly, durationOnly, neither] = (await listPublicEpisodes(page, context)).items;
    const bothTrack = episodeToTrack(both);
    const audioOnlyTrack = episodeToTrack(audioOnly);
    assert.equal(bothTrack.durationSeconds, 184);
    assert.equal(audioOnlyTrack.durationSeconds, undefined);
    assert.equal(audioOnlyTrack.src, bothTrack.src);
    assert.equal(isSameTrack(audioOnlyTrack, bothTrack), false);
    assert.equal(episodeToTrack(durationOnly), null);
    assert.equal(episodeToTrack(neither), null);
    assert.deepEqual(log.at(-1).droppedFields, { imageUrl: 4, guests: 4, audioUrl: 1, durationSeconds: 1 });

    const site = "https://example.test";
    assert.equal(podcastEpisodeJsonLd(both, site).duration, "PT184S");
    assert.equal(podcastEpisodeJsonLd(audioOnly, site).duration, undefined);
    assert.equal(podcastEpisodeJsonLd(audioOnly, site).associatedMedia.contentUrl, episode.audioUrl);
    assert.equal(podcastEpisodeJsonLd(durationOnly, site).associatedMedia, undefined);
    assert.equal(podcastEpisodeJsonLd(durationOnly, site).duration, "PT184S");
  });

  await t.test("retains shipped category and credited guest filters through the generated client", async () => {
    const cloud = {
      ...episode, slug: "another-episode", category: { key: "computacao-em-nuvem-2", name: "Computação em Nuvem" }
    };
    const firstPage = Array.from({ length: 50 }, (_, index) => ({ ...episode, slug: `catalog-page-${index}` }));
    reply = (request, response) => {
      const query = new URL(request.url, "http://localhost").searchParams;
      if (query.has("category")) return json(response, { ...page, items: [cloud], pageCount: 1, totalCount: 1 });
      const pageNumber = Number(query.get("page"));
      const items = pageNumber === 1 ? firstPage : [cloud];
      json(response, { page: pageNumber, pageSize: 50, items, pageCount: 2, totalCount: 51 });
    };
    assert.deepEqual(await listEpisodeCategories(), [
      { key: "computacao-em-nuvem-2", label: "Computação em Nuvem" },
      { key: "other-topic", label: "Outro tema" }
    ]);
    const result = await getEpisodeList({ page: 1, category: "computacao-em-nuvem-2", guestId: 7 }, context);
    const query = new URL(calls.at(-1).url, "http://localhost").searchParams;
    assert.deepEqual(result.activeQuery, { category: "computacao-em-nuvem-2", guestId: 7 });
    assert.equal(query.get("category"), "computacao-em-nuvem-2");
    assert.equal(query.get("guestId"), "7");
    assert.equal(log.at(-1).hasGuest, true);
    assert.equal("guestId" in log.at(-1), false);
  });

  await t.test("omits absent fields and sanitizes note markup on detail", async () => {
    reply = (_request, response) => json(response, {
      ...episode,
      audioUrl: null,
      durationSeconds: null,
      url: `${storage}/legacy-url.mp3`,
      guests: [{
        id: 3,
        name: "GUEST_PRIVATE",
        linkedInUrl: "https://www.linkedin.com/in/example",
        gitHubUrl: "https://unapproved.example/username"
      }],
      description: '<h1>A heading</h1><p onclick="x()">A note</p><script>privateNote()</script>'
        + '<a href="javascript:alert(1)">Rejected</a><a href="https://www.cafedebug.com.br/">Allowed</a>'
    });

    const detail = await getPublicEpisode("catalog-slug", detailContext);
    assert.equal(detail.kind, "found");
    assert.equal(detail.episode.audioUrl, undefined);
    assert.equal(detail.episode.durationSeconds, undefined);
    assert.match(detail.episode.showNotesHtml, /<p>A note<\/p>/);
    assert.match(detail.episode.showNotesHtml, /rel="noopener noreferrer"/);
    assert.doesNotMatch(detail.episode.showNotesHtml, /<h1|onclick|<script|privateNote|javascript:/);
    assert.equal(detail.episode.guests[0].linkedInUrl, "https://www.linkedin.com/in/example");
    assert.equal(detail.episode.guests[0].gitHubUrl, undefined);
    assert.notEqual(calls.at(-1).headers.traceparent, calls[0].headers.traceparent);
  });

  await t.test("distinguishes empty search, missing episode and valid redirect", async () => {
    reply = (_request, response) => json(response, { ...page, items: [], pageCount: 0, totalCount: 0 });
    assert.equal((await listPublicEpisodes(page, context)).totalCount, 0);
    reply = (_request, response) => json(response, { title: "BODY_PRIVATE" }, 404);
    assert.deepEqual(await getPublicEpisode("missing-slug", detailContext), { kind: "not_found" });
    await assert.rejects(listPublicEpisodes(page, context), { outcome: "http_error" });

    reply = (_request, response) => response.writeHead(301, { location: "/api/v1/public/episodes/catalog-slug" }).end();
    assert.deepEqual(await getPublicEpisode("0472", detailContext), { kind: "redirect", slug: "catalog-slug" });
    assert.equal(calls.at(-1).url, "/api/v1/public/episodes/472");

    const callCount = calls.length;
    assert.deepEqual(await getPublicEpisode("not/a/slug", detailContext), { kind: "not_found" });
    assert.equal(calls.length, callCount);
    assert.equal(log.at(-1).event, "episode_catalog.rejected");
  });

  await t.test("rejects unexpected redirects, incoherent lists and malformed responses", async () => {
    for (const location of ["https://external.example/file", "/api/v1/public/episodes/123", "/api/v1/public/episodes/canonical?noncanonical=1"]) {
      reply = (_request, response) => response.writeHead(301, { location }).end();
      await assert.rejects(getPublicEpisode("472", detailContext), { outcome: "http_error" });
    }
    assert.equal(calls.at(-1).url, "/api/v1/public/episodes/472");
    reply = (_request, response) => json(response, { ...page, items: [episode, episode], pageCount: 1, totalCount: 2 });
    await assert.rejects(listPublicEpisodes(page, context), { outcome: "schema_error" });
    await assert.rejects(listPublicEpisodes(page, relatedContext), { outcome: "schema_error" });
    assert.equal(log.at(-1).level, "warn");
    assert.equal(log.at(-1).degraded, true);

    reply = (_request, response) => response.writeHead(200).end("NOT_JSON_PRIVATE");
    await assert.rejects(listPublicEpisodes(page, context), { outcome: "decode_error" });
  });

  await t.test("times out and preserves caller cancellation", async () => {
    reply = () => {};
    await assert.rejects(listPublicEpisodes(page, relatedContext), { outcome: "timeout" });

    const controller = new AbortController();
    reply = () => controller.abort(new Error("ABORT_PRIVATE"));
    await assert.rejects(listPublicEpisodes(page, { ...context, signal: controller.signal }), { outcome: "cancelled" });
    assert.equal(log.at(-1).level, "warn");

    const callCount = calls.length;
    await assert.rejects(listPublicEpisodes(page, { ...context, signal: controller.signal }), { outcome: "cancelled" });
    assert.equal(calls.length, callCount);
  });

  const events = log.filter(({ event }) => event === "episode_catalog.read");
  assert.equal(events.length, calls.length);
  for (const [index, event] of events.entries()) {
    assert.equal(event.traceId, calls[index].headers.traceparent.split("-")[1]);
    if (event.operation !== "categories") assert.equal(event.traceId, context.traceId);
    assert.ok(event.durationMs >= 0);
  }
  assert.doesNotMatch(JSON.stringify(log), /PRIVATE|catalog-slug|external\.example/);
  for (const outcome of ["ok", "empty", "not_found", "redirect", "timeout", "cancelled", "http_error", "schema_error", "decode_error"]) {
    assert.ok(events.some((event) => event.outcome === outcome), outcome);
  }
});
