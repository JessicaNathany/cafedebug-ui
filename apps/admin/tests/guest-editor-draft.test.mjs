import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const loader = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "next/navigation") {
      return {
        shortCircuit: true,
        url: "data:text/javascript,export const useRouter = () => ({ push() {} })",
      };
    }
    const aliases = {
      "@cafedebug/api-client":
        "../../../packages/api-client/src/core/errors.ts",
      "@/lib/routes": "../src/lib/routes.js",
      "@/lib/api/protected-route-fetch.js":
        "../src/lib/api/protected-route-fetch.js",
    };
    if (aliases[specifier])
      return nextResolve(
        new URL(aliases[specifier], import.meta.url).href,
        context,
      );
    if (specifier.startsWith(".") && !/\.[cm]?[jt]s$/.test(specifier)) {
      return nextResolve(`${specifier}.ts`, context);
    }
    return nextResolve(specifier, context);
  },
});
const { useGuestEditor } =
  await import("../src/features/guests/hooks/use-guest-editor.ts");
const { readGuestDraft } =
  await import("../src/features/guests/services/guest-draft-storage.ts");
const { publishGuestDetail } =
  await import("../src/features/guests/services/guest-detail-cache.ts");
loader.deregister();

// Render only the hook. Simulate the admin cache and protected detail requests.
function mountEditor(t) {
  const entries = new Map();
  const storage = {
    getItem: (key) => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, value),
    removeItem: (key) => entries.delete(key),
  };
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  globalThis.window = Object.assign(new EventTarget(), {
    sessionStorage: storage,
    confirm: () => true,
    HTMLIFrameElement: class {},
  });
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
  const request = t.mock.method(globalThis, "fetch", async (url) =>
    Response.json(client.getQueryData(["guest", Number(url.split("/").at(-1))])),
  );
  let editor;
  function Editor({ id }) {
    editor = useGuestEditor(id);
    return null;
  }
  function open(id) {
    act(() =>
      root.render(
        createElement(
          QueryClientProvider,
          { client },
          createElement(Editor, { key: id ?? "new", id }),
        ),
      ),
    );
  }
  t.after(() => {
    act(() => root.unmount());
    client.clear();
    delete globalThis.window;
    delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  });
  open();
  return {
    client,
    request,
    open,
    draft: (id) => readGuestDraft(storage, id).draft,
    get current() {
      return editor;
    },
    restoredName: () => editor.restoredDraft && editor.form.getValues("name"),
    edit: (name) =>
      act(() => {
        editor.form.setValue("name", name, { shouldDirty: true });
        editor.clearError();
      }),
    save: () => act(() => editor.save(editor.form.getValues())),
    status: () => act(() => editor.status()),
    reload: () => act(() => editor.reload()),
    leave: () => act(() => editor.leave()),
    remove: () => act(() => editor.remove()),
  };
}

const guest = { id: 7, name: "Ada", version: 1, isRetired: false };
const key = ["guest", guest.id];
const updated = { ...guest, name: "Augusta", version: 2 };

test("returning within the cache lifetime refreshes the detail without replacing a restored edit", async (t) => {
  const editor = mountEditor(t);
  editor.client.setQueryData(key, guest);
  editor.open("7");
  await act(async () => {
    await editor.client.getQueryCache().find({ queryKey: key }).promise;
  });
  editor.edit("Local");
  editor.open();
  editor.request.mock.mockImplementation(async () => Response.json(updated));
  editor.open("7");
  await act(async () => {
    await editor.client.getQueryCache().find({ queryKey: key }).promise;
  });
  assert.equal(editor.request.mock.callCount(), 2);
  assert.equal(editor.client.getQueryData(key).version, 2);
  assert.equal(editor.restoredName(), "Local");
  assert.equal(editor.current.profile.version, 1);
  assert.equal(editor.draft(7).baseline.version, 1);
  editor.edit(guest.name);
  assert.equal(editor.draft(7), null);
  assert.equal(editor.current.profile.version, 2);
  assert.equal(editor.current.form.getValues("name"), updated.name);
});

test("undoing a restored edit adopts the newer cached profile before the next save", async (t) => {
  const editor = mountEditor(t);
  editor.client.setQueryData(key, guest);
  editor.open("7");
  editor.edit("Local");
  editor.open();
  editor.client.setQueryData(key, updated);
  editor.open("7");
  assert.equal(editor.restoredName(), "Local");
  assert.equal(editor.current.profile.version, 1);
  editor.edit("Ada");
  assert.equal(editor.draft(7), null);
  assert.equal(editor.current.form.getValues("name"), updated.name);
  assert.equal(editor.current.profile.version, 2);
  let payload;
  editor.request.mock.mockImplementation(async (_, init) => {
    payload = JSON.parse(init.body);
    return Response.json({ ...updated, name: "Local", version: 3 });
  });
  editor.edit("Local");
  await editor.save();
  assert.deepEqual(payload, { version: 2, name: "Local" });
  assert.equal(editor.current.notice, "Guest saved.");
  editor.edit("Another edit");
  assert.equal(editor.current.notice, "");
  assert.equal(editor.draft(7).baseline.version, 3);
});

for (const action of ["save", "status", "reload"]) {
  test(`a late ${action} leaves newer cached details and active reads intact`, async (t) => {
    const editor = mountEditor(t);
    editor.client.setQueryData(key, guest);
    editor.open("7");
    if (action !== "status") editor.edit(updated.name);
    const latest = { ...guest, name: "Latest", version: 3 };
    const cancel = t.mock.method(editor.client, "cancelQueries");
    editor.request.mock.mockImplementation(async () => {
      editor.client.setQueryData(key, latest);
      return Response.json({ ...updated, isRetired: action === "status" });
    });
    await editor[action]();
    assert.deepEqual(editor.client.getQueryData(key), latest);
    assert.equal(cancel.mock.callCount(), 0);
    assert.equal(editor.current.profile.version, 3);
    assert.equal(editor.current.form.getValues("name"), latest.name);
    assert.equal(editor.draft(7), null);
  });
}

test("a superseded status response never rebases dirty fields onto unrelated edits", async (t) => {
  const editor = mountEditor(t);
  editor.client.setQueryData(key, guest);
  editor.open("7");
  editor.edit("Local");
  const draft = editor.draft(7);
  editor.request.mock.mockImplementation(async () => {
    editor.client.setQueryData(key, { ...updated, version: 3 });
    return Response.json({ ...guest, version: 2, isRetired: true });
  });
  await editor.status();
  assert.deepEqual(editor.draft(7), draft);
  assert.equal(editor.current.form.getValues("name"), "Local");
  assert.equal(editor.current.profile.version, 1);
  editor.edit(guest.name);
  assert.equal(editor.current.profile.version, 3);
});

test("a cache update during cancellation wins over an older publication", async () => {
  const client = new QueryClient();
  const publishing = publishGuestDetail(client, guest);
  client.setQueryData(key, updated);
  await publishing;
  assert.deepEqual(client.getQueryData(key), updated);
  client.clear();
});

test("a late detail read cannot undo a newer cached profile", async (t) => {
  const editor = mountEditor(t);
  editor.client.setQueryData(key, guest);
  editor.open("7");
  editor.request.mock.mockImplementation(async () => {
    editor.client.setQueryData(key, updated);
    return Response.json(guest);
  });
  await act(() => editor.current.query.refetch());
  assert.deepEqual(editor.client.getQueryData(key), updated);
});

test("a current status response advances the draft version and preserves edits", async (t) => {
  const editor = mountEditor(t);
  editor.client.setQueryData(key, guest);
  editor.open("7");
  editor.edit("Local");
  const draft = editor.draft(7);
  editor.request.mock.mockImplementation(async () =>
    Response.json({ ...guest, version: 2, isRetired: true }),
  );
  await editor.status();
  assert.notEqual(editor.draft(7).revision, draft.revision);
  assert.equal(editor.draft(7).baseline.version, 2);
  assert.equal(editor.current.form.getValues("name"), "Local");
  assert.equal(editor.current.notice, "Guest retired.");
  editor.edit("Local change");
  assert.equal(editor.current.notice, "");
});

test("repeating an edit after undo persists a fresh guest draft revision", (t) => {
  const editor = mountEditor(t);
  editor.edit("Ada");
  const first = editor.draft();
  editor.edit("");
  assert.equal(editor.draft(), null);
  editor.edit("Ada");
  assert.equal(editor.draft()?.values.name, "Ada");
  assert.notEqual(editor.draft().revision, first.revision);
});

test("deleting the open guest evicts its detail without refetching it during navigation", async (t) => {
  const editor = mountEditor(t);
  const key = ["guest", 8];
  const requests = [];
  editor.request.mock.mockImplementation(async (url, init) => {
    requests.push([init.method, url]);
    if (init.method === "GET")
      return Response.json(editor.client.getQueryData(key));
    return new Response(null, { status: 204 });
  });
  editor.client.setQueryData(key, {
    id: 8,
    version: 1,
    name: "Ada",
    isRetired: false,
  });
  editor.open("8");
  await editor.remove();
  assert.deepEqual(requests, [
    ["GET", "/api/admin/guests/8"],
    ["DELETE", "/api/admin/guests/8?version=1"],
  ]);
  assert.equal(editor.client.getQueryState(key), undefined);
});

test("leaving an invalid guest route preserves the new guest draft", (t) => {
  const editor = mountEditor(t);
  editor.edit("Ada");
  const first = editor.draft();
  assert.equal(first.values.name, "Ada");
  editor.open("invalid");
  editor.leave();
  assert.deepEqual(editor.draft(), first);
  editor.open();
  assert.equal(editor.restoredName(), "Ada");
  editor.edit("");
  assert.equal(editor.draft(), null);
  editor.edit("Ada");
  assert.notEqual(editor.draft().revision, first.revision);
});

test("a failed conflict reload can be retried without resubmitting the draft", async (t) => {
  const editor = mountEditor(t);
  editor.client.setQueryData(key, guest);
  editor.open("7");
  editor.edit("Local");
  const draft = editor.draft(7);
  const methods = [];
  editor.request.mock.mockImplementation(async (_url, init) => {
    methods.push(init.method);
    if (init.method === "PATCH")
      return Response.json(
        { code: "Guest.VersionConflict", detail: "Changed elsewhere." },
        { status: 409 },
      );
    if (methods.length === 2)
      return Response.json({ detail: "Offline." }, { status: 503 });
    return Response.json(updated);
  });
  await editor.save();
  assert.equal(editor.current.error.code, "Guest.VersionConflict");
  await editor.reload();
  assert.equal(editor.current.error.detail, "Offline.");
  assert.deepEqual(editor.draft(7), draft);
  assert.equal(editor.current.canReload, true);
  editor.edit("Local edit");
  assert.equal(editor.current.canReload, true);
  window.confirm = () => false;
  await editor.reload();
  assert.equal(editor.draft(7).values.name, "Local edit");
  window.confirm = () => true;
  await editor.reload();
  assert.deepEqual(methods, ["PATCH", "GET", "GET"]);
  assert.equal(editor.current.canReload, false);
  assert.equal(editor.current.form.getValues("name"), updated.name);
  assert.equal(editor.draft(7), null);
});
