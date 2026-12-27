import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import { act, createElement, useState } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const loader = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "next/navigation") {
      const source = `
        export const useRouter = () => window.router;
        export const usePathname = () => "/episodes";
        export const useSearchParams = () => window.url.searchParams;
      `;
      return { shortCircuit: true, url: "data:text/javascript," + encodeURIComponent(source) };
    }
    if (specifier === "@cafedebug/api-client")
      return nextResolve(new URL("../../../packages/api-client/src/core/errors.ts", import.meta.url).href, context);
    if (specifier.startsWith("@/"))
      specifier = new URL("../src/" + specifier.slice(2), import.meta.url).href;
    if ((specifier.startsWith(".") || specifier.startsWith("file:")) && !/\.[cm]?[jt]s$/.test(specifier))
      specifier += ".ts";
    return nextResolve(specifier, context);
  },
});
const { useDebouncedSearch } = await import("../src/features/episodes/hooks/use-debounced-search.ts");
loader.deregister();

function mountSearch(t, query) {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: 20_000 } } });
  client.setQueryData(["guest", 4], { id: 4, name: "Ada Lovelace", version: 1 });
  const timers = new Map();
  const navigations = [];
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  globalThis.window = {
    HTMLIFrameElement: class {},
    setTimeout(fn, delay) {
      assert.equal(delay, 300);
      timers.set(1, fn);
      return 1;
    },
    clearTimeout(id) { timers.delete(id); },
  };
  const root = createRoot(Object.assign(new EventTarget(), {
    nodeType: 1, tagName: "DIV", ownerDocument: new EventTarget(),
  }));
  let search;
  let navigate;
  let deferred = false;
  function Page() {
    const [path, setPath] = useState("/episodes?" + query);
    window.url = new URL(path, "http://localhost");
    navigate = setPath;
    window.router = {
      replace(next) {
        navigations.push(next);
        if (!deferred) setPath(next);
      },
    };
    search = useDebouncedSearch();
    return null;
  }
  t.after(() => {
    act(() => root.unmount());
    client.clear();
    delete globalThis.window;
    delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  });
  act(() => root.render(createElement(QueryClientProvider, { client }, createElement(Page))));
  return {
    get current() { return search; },
    navigations,
    deferNavigation() { deferred = true; },
    navigate(path) { act(() => navigate(path)); },
    type(value) { act(() => search.setSearchInput(value)); },
    flush() { act(() => { timers.get(1)?.(); timers.clear(); }); },
  };
}

test("credited episodes display the cached guest without adding a keyword and clear immediately", (t) => {
  const page = mountSearch(t, "guestId=4");
  assert.equal(page.current.searchInput, "Ada Lovelace");
  assert.equal(page.current.guestId, 4);
  assert.equal(page.current.search, "");
  assert.deepEqual(page.navigations, []);
  page.type("");
  assert.deepEqual(page.navigations, ["/episodes"]);
  assert.equal(page.current.guestId, undefined);
  assert.equal(page.current.searchInput, "");
});

test("clearing cancels pending edits and removes both filters from a shared link", (t) => {
  const page = mountSearch(t, "guestId=4&search=api");
  assert.equal(page.current.guestPrefix, "Ada Lovelace");
  assert.equal(page.current.searchInput, "api");
  page.type("queued");
  page.type("");
  page.flush();
  assert.deepEqual(page.navigations, ["/episodes"]);
  assert.equal(page.current.guestPrefix, "");
  assert.equal(page.current.search, "");
});

test("editing a displayed name starts a debounced keyword search without the guest ID", (t) => {
  const page = mountSearch(t, "guestId=4");
  page.type("New ");
  assert.deepEqual(page.navigations, []);
  page.flush();
  assert.equal(page.current.searchInput, "New ");
  assert.equal(page.current.search, "New");
  assert.equal(page.current.guestId, undefined);
  page.type("New topic");
  page.flush();
  assert.equal(page.navigations.at(-1), "/episodes?search=New+topic");
});

test("navigating to a credited list discards the previous pending keyword", (t) => {
  const page = mountSearch(t, "search=old");
  page.type("queued");
  page.navigate("/episodes?guestId=4");
  assert.equal(page.current.searchInput, "Ada Lovelace");
  page.flush();
  assert.deepEqual(page.navigations, []);
  assert.equal(page.current.guestId, 4);
});

test("whitespace-only keywords do not hide the guest name on a shared link", (t) => {
  const page = mountSearch(t, "guestId=4&search=+++");
  assert.equal(page.current.searchInput, "Ada Lovelace");
  assert.equal(page.current.search, "");
  page.type("api");
  page.flush();
  assert.equal(page.current.guestId, undefined);
});

test("a slow keyword navigation preserves the next pending edit", (t) => {
  const page = mountSearch(t, "");
  page.deferNavigation();
  page.type("first");
  page.flush();
  assert.equal(page.current.searchInput, "first");
  page.type("first word");
  page.navigate(page.navigations[0]);
  assert.equal(page.current.searchInput, "first word");
  page.flush();
  assert.equal(page.navigations.at(-1), "/episodes?search=first+word");
  assert.equal(page.current.searchInput, "first word");
});

test("typing after clearing a combined filter never restores its guest", (t) => {
  const page = mountSearch(t, "guestId=4&search=api");
  page.deferNavigation();
  page.type("");
  page.type("new");
  assert.equal(page.current.guestPrefix, "");
  page.navigate("/episodes");
  page.flush();
  assert.deepEqual(page.navigations, ["/episodes", "/episodes?search=new"]);
});
