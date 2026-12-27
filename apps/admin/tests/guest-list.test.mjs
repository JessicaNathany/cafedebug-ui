import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { notifyManager, QueryClient, QueryClientProvider } from "@tanstack/react-query";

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
const { useGuestList } =
  await import("../src/features/guests/hooks/use-guest-list.ts");
loader.deregister();

const guest = {
  id: 7,
  name: "Ada",
  version: 1,
  isRetired: false,
  profilePhotoUrl: null,
  company: null,
  jobTitle: null,
  linkedInUrl: null,
  gitHubUrl: null,
  shortDescription: null,
};

function mountList(t, fetch, cachedSecondPage) {
  t.mock.method(globalThis, "fetch", fetch);
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  globalThis.window = { HTMLIFrameElement: class {} };
  const root = createRoot(
    Object.assign(new EventTarget(), {
      nodeType: 1,
      tagName: "DIV",
      ownerDocument: new EventTarget(),
    }),
  );
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: 20_000, retry: false } },
  });
  const notifications = [];
  // Flush Query observer updates inside React's act rather than racing timers.
  notifyManager.setScheduler((notify) => notifications.push(notify));
  if (cachedSecondPage)
    client.setQueryData(["guests", "", "all", 2, 6], cachedSecondPage);
  let list;
  function List() {
    list = useGuestList();
    return null;
  }
  t.after(async () => {
    await act(async () => {
      root.unmount();
      await client.cancelQueries();
      client.clear();
    });
    notifyManager.setScheduler((notify) => setTimeout(notify, 0));
    delete globalThis.window;
    delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  });
  act(() =>
    root.render(
      createElement(QueryClientProvider, { client }, createElement(List)),
    ),
  );
  return {
    client,
    get current() {
      return list;
    },
    async settle(check) {
      await t.waitFor(async () => {
        await act(async () => {
          for (const notify of notifications.splice(0)) notify();
        });
        assert.equal(client.isFetching(), 0);
        assert.equal(notifications.length, 0);
        assert.equal(list.query.isSuccess, true);
        check?.(list);
      });
    },
  };
}

test("a conflict refreshes the list but only a manual retry sends the new version", async (t) => {
  const versions = [];
  let version = 1;
  const list = mountList(t, async (_url, init) => {
    if (init.method === "PATCH") {
      versions.push(JSON.parse(init.body).version);
      if (version === 1) {
        version = 2;
        return Response.json(
          { code: "Guest.VersionConflict", detail: "Changed elsewhere." },
          { status: 409 },
        );
      }
      version = 3;
      return Response.json({ ...guest, version, isRetired: true });
    }
    return Response.json({
      items: [{ ...guest, version, isRetired: version === 3 }],
      page: 1,
      pageCount: 1,
    });
  });
  await list.settle();
  list.client.setQueryData(["guest", guest.id], guest);
  const toggle = () =>
    act(() => list.current.toggle(list.current.query.data.items[0]));
  await toggle();
  await list.settle(({ query }) => assert.equal(query.data.items[0]?.version, 2));
  assert.equal(list.current.error.code, "Guest.VersionConflict");
  assert.deepEqual(versions, [1]);
  assert.deepEqual(list.client.getQueryData(["guest", guest.id]), guest);
  await toggle();
  await list.settle(({ query }) => assert.equal(query.data.items[0]?.version, 3));
  assert.deepEqual(versions, [1, 2]);
  assert.equal(list.current.error, null);
});

test("refreshing a cached last page that disappeared loads the valid first page", async (t) => {
  const requests = [];
  const list = mountList(
    t,
    async (url) => {
      const page = Number(
        new URL(url, "http://localhost").searchParams.get("page"),
      );
      requests.push(page);
      return Response.json({
        items: page === 2 ? [] : [guest],
        page,
        pageCount: requests.length === 1 ? 2 : 1,
      });
    },
    { items: [guest], page: 2, pageCount: 2 },
  );
  await list.settle();
  act(() => list.current.setPage(2));
  await list.settle(({ page }) => {
    assert.equal(page, 1);
    assert.deepEqual(requests, [1, 2, 1]);
  });
  assert.deepEqual(list.current.query.data.items, [guest]);
});
