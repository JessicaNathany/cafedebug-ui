# Design: Manage Guests

Implemented in `apps/admin`. See the [contributor reference](../../../docs/admin-guest-management.md) for the code layout and extension points.

## Visual screen contract

Stitch project `16235209680877649170` contains the list in light `node_7511282759065466933` and dark `node_4511476771629955166`, and the editor in light `node_5181890068199451085` and dark `node_13557225401432949525`. The local Pencil file `cafedebug-admin.pen` has editable interpretations of those screens in frames `vraPD`, `i8lCHD`, `AHjKi` and `jjBI9`, respectively.

List: shared sidebar; heading, description and create action; search and status segments; table with identity, status, appearances and actions; pagination. Omit fictitious handles and per-status aggregate counts unless authoritative data exists. Editor: full-width header with back/breadcrumb and status; form card with paired name/photo and role/company fields, description and social links; avatar, status and appearances cards; bottom cancel/save actions. Stack form/cards on narrow screens; actions never cover content. Match both themes with admin tokens and shared components.

## Architecture and routes

`/guests`, `/guests/new`, `/guests/[id]/edit`; redirect `/episodes/guests` to `/guests`. App pages are thin feature delegates; existing authenticated API routes remain thin server delegates. Configure navigation in `apps/admin/src/lib/routes.js` and `features/admin-shell/admin-shell-nav-items.js`; select full-width guest editor in `admin-shell-layout.tsx`. Keep `features/guests/guest-api.ts` as a compatibility export for `features/episodes/components/episode-guest-search.tsx`.

`features/guests/components` render UI using hooks; `hooks` own TanStack Query and orchestration; `services` call protected BFF routes; `schemas` hold Zod validation; `types` carry types; `server` retains BFF handlers. Forms use React Hook Form and Zod; preserve generated contract types and backend errors. Add optional pageSize to the existing list access without changing picker semantics; request six for the list. Search is by guest name and status defaults to all. After a fresh response reduces the page count, select the last valid page (minimum one) and refetch using the same filters. Both range endpoints are zero for an empty page.

### Observability

Keep authentication and session handling in the protected request path. Reuse `normalizeApiError` for API failures, preserving field errors, duplicate candidates and conflict codes for the editor. Keep appearance failures local to each row or card. Use existing request diagnostics without adding guest data, query text, local drafts or creation notices to logs or telemetry.

## Data and interaction contract

GET list/detail, POST create, PATCH changed fields only with current version, separate status PATCH and DELETE with current version. Read omitted optional strings as null and send explicit null for cleared fields. Require ID, version, name and retirement status. Reject detail and PATCH responses for a different guest. Only creation takes a server-assigned ID. Keep the newer cached detail when an older read or mutation completes late. Status success updates the persisted baseline/version without overwriting dirty form fields. On failure preserve drafts and surface field errors and provided appearanceCount. Duplicate candidates require a unique ID and name. Version and retirement status are optional for candidates. Retry with every returned ID, including an explicit empty array. Reject the entire confirmation if the array is missing or any entry is invalid. Editing a field clears obsolete confirmation. Reload after conflict fetches server data and replaces the draft only after confirming discard. In the originating editor, successful create replaces the URL with the returned edit route; successful delete navigates to the list.

After trim, limits are name 150, photo 2000, job title 100, company 150, LinkedIn/GitHub 500, description 1000. Name is required. Require an explicit HTTP(S) scheme and host for photos, including previews. Reject missing or reversed authority slashes. GitHub account and LinkedIn `/in/` links require HTTPS and allow trailing slashes. Backend validation remains authoritative. Invalid, nonpositive, noninteger or out-of-range IDs do not trigger a request or clear the new guest draft. Validate the trimmed photo URL against the form schema before loading the preview. Fall back to initials until a valid URL is available or if the image fails.

### Draft and browser history

The editor blocks in-app exits while busy and asks before discarding dirty fields. Apply the same rule to cancelable Navigation API traversals. Request a native unload warning while dirty or busy.

Without the Navigation API, allow normal history traversal while tab storage works. Store raw field values, the original profile and its server version under `cafedebug:guest-draft:v1:<new|id>` in `sessionStorage`. Assign a local revision when values or baseline change. Check format, field types, route ID and baseline identity before restoring. Remove invalid drafts when possible. Announce restoration, keep the original version for conflict detection and offer a retry if refreshing the profile fails.

Explicit discard or reverting all edits clears the draft and its remembered revision and values. Once clean, the editor can adopt a fresher profile without rebasing unsaved edits. Reapplying the same edits must generate a fresh revision. Save, delete and confirmed reload capture the revision before sending the request and clear only that revision on success. A status response updates only a matching draft’s baseline and revision, preserving its field values. Guard form resets, feedback and redirects by mounted editor, route and operation generation.

If storage fails, warn that the same-URL history entry used while dirty or busy can replace forward history. Handle failures on each read, write and removal. Recovery after leaving depends on successful storage.

### Create recovery without the Navigation API

Before POST, check for a notice again and block submission if one exists. Otherwise store the operation ID, submitted name and `pending` under `cafedebug:guest-create-outcome:v1` separately from the draft. Apply each transition only to the matching operation.

| Result | Current editor | After leaving the editor |
| --- | --- | --- |
| Success | Clear notice and open edit route | Record `created` with returned name and ID |
| HTTP 4xx | Clear notice and show error or duplicate choices | Record `unknown` |
| Other failure | Record `unknown` and show error | Record `unknown` |

Read the notice on entry to New Guest and refresh it on the same-window `cafedebug:guest-create-outcome` event. Confirm dismissal separately from draft discard. If dismissal fails, keep the notice and advise checking the list. A failed completion write can leave a pending notice. Acknowledgment does not cancel a request or guarantee server-side uniqueness across retries or tabs.

### Appearances

The authenticated episodes BFF accepts `guestId`. The inspected backend checkout filters appearances before counting and returns title, number and totalCount; deployed version remains unverified. The generated contract makes totalCount optional, and the existing episode parser substitutes page length when absent. Accept only safe integer totals at least as large as the full returned item count. Otherwise show an unknown count. Limit the preview to three items after checking the total.

Request page 1 sorted by episode number descending, page size 3, for each visible guest; maximum six guests per list page and three appearance requests in flight. Cache by guest ID with TanStack Query using the fixed preview parameters above, disregard obsolete results on filter/page changes, reuse in editor, invalidate affected queries when credits change and refetch on return. Per-row/card pending, failure/retry, empty and unknown-count states must not block guest management. Link `/episodes?guestId=<id>` to the full list; never infer a total from a partial page.

The editor and [Episodes search](../episodes-list-refactor/design.md#5-ux-boundaries) share `useGuestDetail` and its version-aware cache. Only the ID travels in the credited episodes link. Clearing the search box removes the guest filter.

## Accessibility and validation

Use semantic controls and table or equivalent mobile presentation, labeled fields/errors, announced status, visible focus and status beyond color. Verify desktop, tablet and narrow mobile in both themes, including direct/legacy navigation, all mutation/error paths and appearance failures. Keep long words inside bounded columns and cards. Test the last active guest on page two of seven results, undo and redo, and returning from an invalid edit URL.

For AC3, AC4 and AC7, exercise revision and operation mismatches in `apps/admin/tests/guest-draft-storage.test.mjs`. In browser checks, delay a create, go Back and Forward, edit the restored draft and resolve the original request. Verify that the newer draft survives, the notice updates without redirecting and another POST stays blocked until confirmed dismissal. Repeat with a failed request, a current duplicate rejection, denied storage and cancelable history traversal.
