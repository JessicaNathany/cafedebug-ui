import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

const loader = registerHooks({
  resolve(specifier, context, nextResolve) {
    const aliases = {
      "@cafedebug/api-client":
        "../../../packages/api-client/src/core/errors.ts",
      "@/lib/api/protected-route-fetch.js":
        "../src/lib/api/protected-route-fetch.js",
    };
    if (aliases[specifier])
      return nextResolve(
        new URL(aliases[specifier], import.meta.url).href,
        context,
      );
    if (specifier.startsWith(".") && !/\.[cm]?[jt]s$/.test(specifier))
      return nextResolve(`${specifier}.ts`, context);
    return nextResolve(specifier, context);
  },
});
const { getGuest, saveGuest, changeGuestStatus } =
  await import("../src/features/guests/services/guest.service.ts");
const { fetchGuestAppearances } =
  await import("../src/features/guests/services/guest-appearances.service.ts");
loader.deregister();

const guest = { id: 7, name: "Ada", version: 1, isRetired: false };
for (const [operation, run] of [
  ["read", () => getGuest(guest.id)],
  ["update", () => saveGuest(guest.id, { name: "Grace", version: 1 })],
  ["status", () => changeGuestStatus(guest)],
]) {
  test(`guest ${operation} rejects a valid profile for another guest`, async (t) => {
    t.mock.method(globalThis, "fetch", async () =>
      Response.json({ ...guest, id: 8 }),
    );
    await assert.rejects(run, /different guest.*guest list/i);
  });
}

test("guest creation accepts a server-assigned ID", async (t) => {
  t.mock.method(globalThis, "fetch", async () => Response.json(guest));
  assert.equal((await saveGuest(undefined, { name: guest.name })).id, guest.id);
});

test("appearances limit previews and validate totals against the full response", async (t) => {
  const items = [5, 4, 3, 2].map((id) => ({ id }));
  let totalCount;
  t.mock.method(globalThis, "fetch", async (path) => {
    assert.equal(
      new URL(path, "http://localhost").searchParams.get("pageSize"),
      "3",
    );
    return Response.json({ data: { items, totalCount } });
  });
  for (totalCount of [3, 0, undefined, 4, 10]) {
    const result = await fetchGuestAppearances(
      guest.id,
      new AbortController().signal,
    );
    assert.deepEqual(result, {
      items: items.slice(0, 3),
      totalCount: totalCount >= 4 ? totalCount : null,
    });
  }
});
