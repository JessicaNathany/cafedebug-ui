# Tasks: Manage Guests

All checkpoints passed. See the [delivery record](workflow-state.md) for the review decisions, validation evidence and remaining limits.

## Foundation

- [x] T0 — Inspect four Pencil interpretation frames and record screen contract in design.md. Covers AC6.
- [x] T0a — Inspect guest-filtered episode contract; specify bounded queries and count semantics in design.md. Covers AC5–AC6.
- [x] T1 — Update `apps/admin/src/lib/routes.js`, `src/lib/auth/route-rules.js`, `src/proxy.ts`, `features/admin-shell/admin-shell-nav-items.js`, `admin-shell-layout.tsx`, `tests/admin-shell-nav-items.test.mjs`, and `tests/auth-route-guards.test.mjs` for protected guest routes, menu and full-width editor. Checkpoint: nav and session-guard tests. Covers AC1, AC6.
- [x] T2 — Add thin `app/(admin)/guests/page.tsx`, `guests/new/page.tsx`, `guests/[id]/edit/page.tsx`; redirect `episodes/guests/page.tsx`. Depends T1. Checkpoint: route/redirect tests and typecheck. Covers AC1, AC3.

## Data and state

- [x] T3 — Create `features/guests/schemas/guest.schema.ts`, `types/guest.types.ts`, `services/guest.service.ts` for typed parsing, payloads and BFF; retain or update `features/episodes/components/episode-guest-search.tsx` compatibility. Keep protected routes and normalized errors. Check that no new logs include guest details, searches, drafts or creation notices. Depends T2. Checkpoint: schema/service tests. Covers AC2–AC4.
- [x] T4 — Create `features/guests/services/guest-appearances.service.ts` and `hooks/use-guest-appearances.ts`, with strict optional total, bounded concurrency and caching; integrate invalidation with episode-credit mutations. Depends T3. Checkpoint: unknown/error/concurrency tests. Covers AC5.
- [x] T5 — Create `features/guests/hooks/use-guest-list.ts` and `use-guest-editor.ts` for queries, pagination, versioned mutations, duplicate/error handling and dirty state. Depends T3–T4. Use `services/guest-list-pagination.ts` to recover the last filtered page and zero empty ranges. Checkpoint: pagination and save/duplicate/conflict/status/delete tests. Covers AC2–AC5.
- [x] T5a — Implement versioned per-tab draft serialization, validation, namespacing and clear/restore behavior in `features/guests/services/guest-draft-storage.ts`; connect draft persistence and recovery to `features/guests/hooks/use-guest-editor.ts`. Guard late writes by draft revision and creation notices by operation ID. Check isolated drafts, invalid edit routes, redo after undo, corrupt data, storage failures, successful cleanup, status changes and stale versions. Covers AC3–AC4, AC7.
- [x] T5b — Implement Navigation API confirmation and storage-backed normal history traversal in the guest editor navigation hook; retain the same-URL sentinel only when storage is unavailable and document its forward-history limitation. Checkpoint: modern and legacy back/forward tests, restoration indicator, unavailable-storage fallback and in-app discard tests. Depends T5a. Covers AC3.

## UI

- [x] T6 — Create `features/guests/components/guest-list-page.tsx`, `guest-avatar.tsx` and list/appearance components using T5 and admin tokens. Depends T5. Check sidebar and list actions, long names and roles, valid photo previews and initials for invalid or failed images. Covers AC1–AC2, AC5–AC6.
- [x] T7 — Create `features/guests/components/guest-editor-page.tsx` and editor components using RHF, Zod and T5/T5a/T5b. Implement layout, validation, duplicate/conflict, dirty confirmation, visible restoration, creation notices with confirmed dismissal, status/delete and navigation. Depends T5a–T6. Check keyboard interactions, photo previews, long titles and blocked repeat creates. Covers AC3–AC7.
- [x] T8 — Remove obsolete `features/guests/guest-manager.tsx` only after migration; retain a compatible `guest-api.ts` export or update every consumer. Checkpoint: no stale imports and admin typecheck. Covers AC1–AC4.

## Validation and documentation

- [x] T9 — Run `apps/admin/tests/guest-*.test.mjs` including pagination, editor drafts and creation notices, then admin tests, lint, typecheck and build. Depends T7–T8. Covers AC1–AC5, AC7.
- [x] T10 — Compare list/editor to all four Pencil/Stitch references at desktop, tablet and mobile in both themes; exercise keyboard, errors, long content, photos, filtered last-page retirement, draft recovery and late create results. Record evidence and deviations in workflow-state.md. Depends T9. Covers AC2–AC3, AC6–AC7.
- [x] T11 — Publish the approved [contributor reference](../../../docs/admin-guest-management.md), update the spec index and record validation and final architecture handoff in workflow-state.md. Depends T9–T10.
- [x] T12 — Review the uncommitted guest changes against AC1–AC7. Add regression tests for stale data, draft recovery, duplicate confirmation, profile identity, URL validation and episode previews. Repeat the admin checks and record the findings in [workflow-state.md](workflow-state.md).
