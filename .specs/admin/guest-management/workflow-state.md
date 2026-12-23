# Manage Guests delivery record

## Handoffs

| Phase | Outcome | Evidence |
| --- | --- | --- |
| Spec Writer | Approved | [Specification](spec.md) and [design](design.md) cover AC1–AC7, including late creation results and recovery of unsaved changes. |
| Master Planner | Approved | [Tasks](tasks.md) map each feature and verification step to its acceptance criteria. |
| Frontend Blacksmith | Implemented | Guest pages, shell navigation, route protection, guest feature modules and episode cache invalidation live in `apps/admin/src`. The existing episode picker retains its API exports. |
| Debugger | Approved after corrections | Repeating an edit after undo, leaving an invalid ID, retiring the last filtered row, and evicting a deleted detail without refetching all have regression coverage under `apps/admin/tests`. |
| Documentation Monk | Approved | The [contributor reference](../../../docs/admin-guest-management.md) follows the user-approved outline. It covers routes, an editing example, request flow, contracts, draft recovery, extension points and tests. Both project READMEs and the [spec index](../../README.md) link to it. |
| Architect Guardian | Approved | Pages delegate to feature components. Hooks manage state and React Hook Form with Zod. Services use protected routes and the API handlers delegate to the generated client. Components use admin tokens. The implementation, regression coverage and documentation match AC1–AC7. |

## Initial verification

- Checked the contributor reference against the route handlers, guest hooks and services. Verified its local links, delegation example and validation commands.
- The repository's `pnpm ci:admin:build`, `pnpm ci:admin:test` and `pnpm ci:admin:validate` passed on Node 22.23.4 and pnpm 12.15.0 in an isolated workspace. The admin source and tests matched the working tree. All 100 tests, TypeScript and `git diff --check` passed. ESLint reported six existing warnings in layout, banners, episodes, team members and logging, with no errors.
- The default Turbopack build and a separate `next build --webpack` included the proxy, legacy redirect and all three guest pages. Existing Sentry configuration and Browserslist warnings remain.
- Chromium exercised the production app through the actual Next.js routes and API client with a synthetic local upstream. Checks covered anonymous redirects, the Guests sidebar link, guest details, credited episodes, creation, versioned status and field updates, reload and confirmed delete. No follow-up detail request occurred after deletion.
- Browser fixtures covered the legacy redirect, search and filter resets, pagination, empty and retry states, independent episode failures, avatar URL handling, keyboard focus, validation, duplicates, conflicts and guarded navigation. Delayed saves and creation results preserved newer drafts. Simulated older browsers covered Back/Forward restoration, corrupt or unavailable storage and revision isolation.
- Compared the list and editor in light and dark themes against the four Stitch screens and the editable Pencil interpretations identified in [design.md](design.md). At 375, 768 and 1440 CSS pixels the page stayed within the viewport. The table scrolls horizontally on narrow screens. Long unbroken guest names, companies and episode titles wrapped within their containers.

## Review of uncommitted changes

The initial review rejected the implementation because stale versions could cause repeat conflicts, a malformed duplicate response could lead to partial confirmation, and inconsistent guest and episode responses could mislead the editor. The Frontend Blacksmith corrected these issues in `apps/admin/src/features/guests` and added regressions in `apps/admin/tests`.

| Criterion | Verified behavior | Evidence |
| --- | --- | --- |
| AC1 | Protected direct entry, sidebar navigation and legacy redirect work. | Route and navigation tests, Chromium integration |
| AC2 | A status conflict refreshes the list without replaying the action. Pagination recovers from a disappearing page. | Guest list and pagination tests, Chromium retry with the new version |
| AC3 | Reopening refreshes the profile. Restored edits retain their version until undo. Late reads and writes cannot replace newer cached details. New edits clear save feedback. | Editor draft tests, Chromium Back/Forward and save |
| AC4 | Confirmation uses the complete set of IDs. Malformed sets require a fresh check. An explicit empty list remains valid. | Domain tests and three Chromium duplicate scenarios |
| AC5 | The preview shows at most three credited episodes and rejects inconsistent counts. | Service and domain tests, Chromium four-episode response |
| AC6 | A mismatched guest ID produces an error. Photo validation and preview agree. Errors wrap on narrow screens and duplicate review receives focus. | Service and domain tests, Chromium at 375 and 1440 CSS pixels |
| AC7 | Draft revisions and creation notices prevent late completions from clearing a newer draft or enabling a repeated create. | Draft storage and editor tests, initial delayed-request browser checks |

The isolated admin source and tests matched the working tree. The production build, all 121 admin tests (including 40 guest tests), TypeScript and whitespace checks passed. ESLint reported the same six warnings outside the guest feature and no errors. All 11 follow-up Chromium scenarios passed in development and against the production build using local fixtures. The integration scenario exercised the Next.js proxy, protected routes and generated client with a synthetic upstream.

**Final outcome — approved.** The Debugger verified AC1–AC7 and the route, component, hook and service boundaries. The Documentation Monk aligned the specification, design and contributor reference. The Architect Guardian accepted the corrected implementation and documentation.

## Credited episode search

The Episodes search field now shows the selected profile from the shared guest detail cache. The guest ID remains the credit filter until the admin edits or clears the name. The [Episodes list design](../episodes-list-refactor/design.md#5-ux-boundaries) covers direct links, combined filters and the clear action.

The production build, all 124 admin tests and TypeScript passed. ESLint reported six existing warnings outside the changed files. Nine Chromium scenarios passed against the production build with local fixtures. They covered the editor link, direct navigation, combined filters, empty results, delayed and failed guest lookups, replacing the name, canceling a pending keyword and sidebar navigation. Checks included clearing from page two, Escape, focus and URL updates. The light and dark Pencil search fields were updated and inspected.

## Combined guest and episode search review

**Approved after corrections.** The initial review found that a failed conflict reload hid the retry action, clearing a submitted guest name could leave the list filtered, and delayed episode searches could replace newer edits or navigation. The editor retains the draft and reload action until recovery. Clearing the guest search restores the current status filter. Episode search handles blank keywords and pending navigation, and announces the guest prefix on combined links. The episode picker opens the canonical guest route.

The production build, TypeScript and 129 admin tests passed. ESLint reported six existing warnings and no errors. Chromium exercised the built app with a synthetic local upstream, including the legacy redirect, list search and clearing, a failed reload followed by a successful retry with a single PATCH, credited episodes, combined filters, Escape, create, retire, reactivate and delete. The guest and episode filter documentation reflects the reviewed behavior.

## Differences and remaining limits

- Search uses names. The guest API does not supply handles or aggregate status counts, so the list omits them. The editor retains delete and links to credited episodes.
- The four Pencil frames are editable interpretations of the supplied screens. The admin shell and semantic tokens govern the running UI.
- When both the Navigation API and tab storage are unavailable, the history guard can replace forward entries. Acknowledging a pending creation notice cannot cancel the original request or guarantee uniqueness across tabs.
- Validation used synthetic records. The deployed backend and its appearance totals remain unverified.
