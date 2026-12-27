import assert from "node:assert/strict";
import test from "node:test";
import { QueryClient } from "@tanstack/react-query";
import { publishGuestDetail } from "../src/features/guests/services/guest-detail-cache.ts";
import {
  guestDuplicateCandidatesSchema,
  guestFormSchema,
  guestProfileSchema,
} from "../src/features/guests/schemas/guest.schema.ts";
import {
  emptyGuestForm,
  guestFormValues,
  guestPayload,
  parseGuestId,
  mayLeaveGuestEditor,
  guestEditorLoadState,
  shouldAdoptGuestProfile,
} from "../src/features/guests/types/guest.types.ts";
import {
  parseAppearances,
  createRequestLimiter,
} from "../src/features/guests/services/guest-appearance-utils.ts";
const guest = {
  id: 7,
  version: 4,
  name: "Ada",
  isRetired: false,
  profilePhotoUrl: null,
  jobTitle: "Engineer",
  company: "Cafe",
  linkedInUrl: null,
  gitHubUrl: null,
  shortDescription: null,
};
test("a failed background refresh does not replace an editable guest draft with a fatal screen", () => {
  const base = { editing: true, invalidId: false, isPending: false, isError: true };
  assert.equal(guestEditorLoadState({ ...base, hasProfile: true, hasCachedProfile: true }), "ready");
  assert.equal(guestEditorLoadState({ ...base, hasProfile: false, hasCachedProfile: true }), "loading");
  assert.equal(guestEditorLoadState({ ...base, hasProfile: false, hasCachedProfile: false }), "error");
});
test("navigation is blocked during an in-flight mutation even for a pristine draft", () => {
  let prompts = 0;
  const confirm = () => { prompts++; return true; };
  assert.equal(mayLeaveGuestEditor(true, false, confirm), false);
  assert.equal(mayLeaveGuestEditor(true, true, confirm), false);
  assert.equal(prompts, 0);
  assert.equal(mayLeaveGuestEditor(false, false, confirm), true);
  assert.equal(mayLeaveGuestEditor(false, true, () => false), false);
  assert.equal(mayLeaveGuestEditor(false, true, confirm), true);
  assert.equal(prompts, 1);
});
test("fresh guest data updates pristine editors but never replaces a dirty draft or rolls back a version", () => {
  const latest = { ...guest, isRetired: true, version: 5 };
  assert.equal(shouldAdoptGuestProfile(undefined, guest, 7, false), true);
  assert.equal(shouldAdoptGuestProfile(guest, latest, 7, false), true);
  assert.equal(shouldAdoptGuestProfile(guest, latest, 7, true), false);
  assert.equal(shouldAdoptGuestProfile(latest, guest, 7, false), false);
  assert.equal(shouldAdoptGuestProfile(guest, latest, 9, false), false);
});
test("publishing a status mutation cancels an old detail read and retains the new version", async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  let resolveOld;
  const oldRead = client.fetchQuery({ queryKey: ["guest", 7], queryFn: () => new Promise((resolve) => { resolveOld = resolve; }) }).catch(() => {});
  await Promise.resolve();
  const latest = { ...guest, isRetired: true, version: 5 };
  await publishGuestDetail(client, latest);
  resolveOld(guest);
  await oldRead;
  assert.deepEqual(client.getQueryData(["guest", 7]), latest);
  client.clear();
});
test("sparse guest profiles normalize optional strings but retain required mutation fields", () => {
  const sparse = { id: 7, version: 4, name: "Ada", isRetired: false };
  const normalized = guestProfileSchema.parse(sparse);
  assert.deepEqual(normalized, { ...guest, company: null, jobTitle: null });
  assert.deepEqual(guestPayload(guestFormValues(normalized), normalized), {});
  for (const key of Object.keys(sparse)) {
    assert.equal(guestProfileSchema.safeParse({ ...sparse, [key]: undefined }).success, false);
  }
  assert.equal(guestProfileSchema.safeParse({ ...sparse, name: " " }).success, false);
});
test("duplicate review accepts mixed full and minimal candidates and explicit empty retries", () => {
  const candidates = guestDuplicateCandidatesSchema.parse([
    { id: 12, name: "Ada" },
    guest,
    { id: 3, name: "Ada", company: "Debug", isRetired: true },
  ]);
  assert.deepEqual(candidates.map(({ id }) => id), [12, 7, 3]);
  assert.equal(candidates[2].company, "Debug");
  assert.equal(candidates[2].isRetired, true);
  assert.deepEqual(guestDuplicateCandidatesSchema.parse([]), []);
});
test("missing or malformed matches reject the entire confirmation, never a subset", () => {
  for (const invalid of [
    undefined, null, {}, [guest, null], [guest, { id: 3 }],
    [guest, { id: 8, name: " " }], [guest, { id: 0, name: "Ada" }],
    [guest, { id: 2147483648, name: "Ada" }], [guest, guest],
  ]) {
    assert.equal(guestDuplicateCandidatesSchema.safeParse(invalid).success, false);
  }
});
test("photo preview and save reject URLs that browsers silently repair", () => {
  const photo = guestFormSchema.shape.profilePhotoUrl;
  for (const url of ["https:/example.com", "http:example.com", "https:///example.com", "https://\\example.com", "//example.com", "/admin"]) {
    assert.equal(photo.safeParse(url).success, false, url);
  }
  for (const url of ["http://localhost:9000/uploads/ada", "https://cdn.example.com/p?sig=abc"]) {
    assert.equal(photo.parse(`  ${url}  `), url);
  }
});
test("social URLs require an explicit HTTPS authority and accept trailing slashes", () => {
  const { gitHubUrl, linkedInUrl } = guestFormSchema.shape;
  assert.equal(gitHubUrl.safeParse("https:/github.com/ada").success, false);
  assert.equal(linkedInUrl.safeParse("https:linkedin.com/in/ada").success, false);
  assert.equal(gitHubUrl.safeParse("https://www.github.com/ada-dev///").success, true);
  assert.equal(linkedInUrl.safeParse("https://br.linkedin.com/in/ma%C3%ADra//").success, true);
});
test("guest form enforces backend URL rules", () => {
  assert.equal(
    guestFormSchema.safeParse({
      ...emptyGuestForm,
      name: " Ada ",
      gitHubUrl: "https://github.com/ada",
      linkedInUrl: "https://br.linkedin.com/in/ada",
    }).success,
    true,
  );
  for (const change of [
    { name: " " },
    { gitHubUrl: "https://github.com/settings" },
    { linkedInUrl: "http://linkedin.com/in/ada" },
    { profilePhotoUrl: "file:///tmp/image" },
  ])
    assert.equal(
      guestFormSchema.safeParse({ ...emptyGuestForm, name: "Ada", ...change })
        .success,
      false,
    );
});
test("updates omit unchanged fields and explicitly clear changed optional values", () => {
  const values = guestFormValues(guest);
  assert.deepEqual(guestPayload(values, guest), {});
  assert.deepEqual(
    guestPayload({ ...values, company: " ", name: " Ada Lovelace " }, guest),
    { name: "Ada Lovelace", company: null },
  );
});
test("guest route IDs reject malformed and out-of-range values", () => {
  for (const invalid of [undefined, "", "0", "-1", "1x", "1.2", "2147483648"])
    assert.equal(parseGuestId(invalid), undefined);
  assert.equal(parseGuestId("7"), 7);
});
test("appearance counts stay unknown if absent or invalid, including nested backend envelopes", () => {
  const items = [{ id: 5, title: "Episode", number: 42 }];
  assert.deepEqual(parseAppearances({ value: { items, totalCount: 7 } }), {
    items,
    totalCount: 7,
  });
  assert.deepEqual(parseAppearances({ items }), { items, totalCount: null });
  assert.deepEqual(parseAppearances({ items, totalCount: -1 }), {
    items,
    totalCount: null,
  });
});
test("appearance limiter permits at most three concurrent requests", async () => {
  const limit = createRequestLimiter(3);
  let running = 0,
    maximum = 0;
  const tasks = Array.from({ length: 8 }, () =>
    limit(new AbortController().signal, async () => {
      running++;
      maximum = Math.max(maximum, running);
      await new Promise((resolve) => setTimeout(resolve, 5));
      running--;
    }),
  );
  await Promise.all(tasks);
  assert.equal(maximum, 3);
});
