# Manage Guests in the admin app

Contributors can use this reference to maintain guest profiles independently of episode editing. See the [feature specification](../.specs/admin/guest-management/spec.md) for acceptance criteria and the [design](../.specs/admin/guest-management/design.md) for screen references and state transitions.

## 1. Routes and example

All guest pages require an admin session. The Guests sidebar item opens `/guests`. The former `/episodes/guests` route redirects there. The full-width editors use `/guests/new` and `/guests/[id]/edit`. Creating an active guest replaces the new URL with the saved profile’s edit URL.

For example, select **Active**, search by name and open a profile. Choose **View credited episodes** to open `/episodes?guestId=<id>`. The search box displays the guest’s name while the API matches credits by ID. Editing the displayed name replaces the guest filter with a keyword search. On links that already include both `guestId` and a nonblank `search` value, the guest appears as a prefix and editing the keyword keeps the guest filter. Click **×** or press **Escape** to clear the filter and return to the first page of all episodes. Retiring the guest later keeps past credits intact.

## 2. Feature structure and request flow

The [guest feature](../apps/admin/src/features/guests/) owns the implementation.

```text
apps/admin/src/features/guests/
  components/    List, editor, avatar and appearance views
  hooks/         TanStack Query, form state, mutations and navigation
  services/      Protected requests, pagination, cache and draft storage
  server/        Authenticated backend calls and response handling
  schemas/       Zod validation of forms and responses
  types/         Profile types, field mapping and payload helpers
  guest-api.ts   Compatibility exports for the episode picker
```

For a list request, `GuestListPage` calls `useGuestList`, which calls `findGuests` in `services/guest.service.ts`. The service uses `fetchProtectedAdminRoute` to reach `/api/admin/guests`. Keep pages and routes thin. The [collection route](../apps/admin/src/app/api/admin/guests/route.ts) delegates both methods to the feature.

```ts
import { guestsHandler } from "@/features/guests/server/guests-handler";

export const GET = (request: Request) => guestsHandler(request);
export const POST = (request: Request) => guestsHandler(request);
```

[guestsHandler](../apps/admin/src/features/guests/server/guests-handler.ts) forwards authentication to the generated API client, normalizes backend results and propagates cookies. Keep network calls out of components and business logic out of `app/`.

## 3. Contracts and errors

- **List.** Search by name and filter by all, active or retired. Clearing the name immediately restores the selected status filter. Changing either resets to page one. Each page holds six guests. If a status change removes the last filtered page, fetch the last valid one. On a status conflict, refresh the list and let the admin decide whether to retry. The API supplies neither handles nor aggregate counts per status.
- **Editor.** React Hook Form uses the Zod schema. Preview valid absolute HTTP(S) photos and fall back to initials. Omitted optional profile fields read as `null`. PATCH sends the current version and changed fields only. Clearing an optional field sends `null`. A separate status PATCH advances the version while preserving unsaved fields. Confirmed DELETE passes the version in the query string and evicts the detail without fetching it again.
- **Errors.** Preserve field errors and duplicate candidates through `normalizeApiError`. Confirm the entire set of matching IDs, including an explicit empty list. Missing, malformed or repeated IDs block confirmation. A version conflict keeps the draft until a confirmed reload succeeds. If the reload fails, **Reload guest** remains available without resubmitting the save. Keep guest details, searches, drafts and creation notices out of logs and telemetry.
- **Appearances.** `useGuestAppearances` caches by guest ID. `services/guest-appearances.service.ts` requests up to three episodes for the given `guestId`, ordered by descending number. At most three requests run concurrently. Even if the server returns more, display at most three episodes. Show an unknown total if the count is missing, invalid or smaller than the number of episodes returned. Keep failures and retries local to the affected row or card.

## 4. Draft recovery and limits

The editor blocks in-app exits during mutations and asks before discarding changes. It requests an unload warning and guards cancelable history traversals through the Navigation API.

Without that API, the editor restores drafts from per-tab `sessionStorage` keyed by guest ID or `new`. The original server version detects conflicts. A local revision prevents late responses from clearing newer edits. Undoing all changes clears the draft and lets the editor adopt the newest available profile. Repeating the edit creates a fresh revision. If storage fails, a same-URL history entry helps guard Back but can replace forward history.

On this storage path, a separate notice blocks another POST for a pending request, a late success or an unknown outcome. Check the list before dismissing it. Dismissal preserves the draft and cannot cancel an outstanding request or guarantee uniqueness across tabs.

## 5. Extension points and verification

To add a profile field, check the generated API contract, then update `schemas/guest.schema.ts`, `types/guest.types.ts`, the editor and the stored draft schema in `services/guest-draft-storage.ts`. Decide how to read older drafts. For episode credit changes, keep appearance invalidation in the episode create and update hooks. Preserve picker exports and use admin tokens in both themes.

Add regressions under [apps/admin/tests](../apps/admin/tests/). Use `guest-management-domain.test.mjs` for validation and appearance logic, `guest-service.test.mjs` for response IDs and preview limits, `guest-list.test.mjs` for conflicts and cached pages, `guest-list-pagination.test.mjs` for page boundaries, and `guest-draft-storage.test.mjs` and `guest-editor-draft.test.mjs` for recovery. Use [episodes-search.test.mjs](../apps/admin/tests/episodes-search.test.mjs) for guest and keyword filters.

Run each check from the repository root.

```sh
pnpm ci:admin:build
pnpm ci:admin:test
pnpm ci:admin:validate
```

These commands build the production app, run admin tests, then run lint and type checking. In a browser, check both themes, narrow layouts, retiring the only row on page two and returning to a draft during a delayed create. The [validation record](../.specs/admin/guest-management/workflow-state.md) uses synthetic data. The deployed backend and its appearance totals remain unverified.
