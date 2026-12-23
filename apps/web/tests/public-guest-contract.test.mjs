import assert from "node:assert/strict";
import test from "node:test";
import { buildEpisodesUrl, parseEpisodeListQuery } from "../src/features/episodes/episode-list-query.ts";
import { episodeGuestSchema } from "../src/features/episodes/schemas.ts";

test("preserves the selected guest along with category, co-guest search, sorting and page", () => {
  const query = { guestId: 42, category: "carreira", q: "Bruno", sort: "antigos", page: 2 };
  const url = new URL(buildEpisodesUrl(query), "https://example.test");
  assert.deepEqual(parseEpisodeListQuery(Object.fromEntries(url.searchParams)), {
    status: "valid", query, requiresRedirect: false
  });
  for (const guestId of ["0", "-1", "2147483648", ["1", "2"]]) {
    assert.deepEqual(parseEpisodeListQuery({ guestId }), { status: "not-found", reason: "invalid-guest" });
  }
});

test("guest cards can consume a credited person with no photo, retaining stable ID", () => {
  assert.deepEqual(episodeGuestSchema.parse({ id: 42, name: "Ana", profilePhotoUrl: null }), {
    id: 42, name: "Ana", profilePhotoUrl: null
  });
});

test("rejects a catalog page number outside the backend integer range", () => {
  assert.deepEqual(parseEpisodeListQuery({ pagina: "2147483647" }), {
    status: "valid", query: { page: 2147483647 }, requiresRedirect: false
  });
  assert.deepEqual(parseEpisodeListQuery({ pagina: "2147483648" }), {
    status: "not-found", reason: "invalid-page"
  });
  assert.throws(() => buildEpisodesUrl({ page: 2147483648 }));
});
