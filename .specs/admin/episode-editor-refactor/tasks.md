# Tasks: Episode Editor Refactor

| Field | Value |
|---|---|
| **Status** | `Implemented` |
| **Spec** | `.specs/admin/episode-editor-refactor/spec.md` |
| **Design** | `.specs/admin/episode-editor-refactor/design.md` |

## Phase 1 — Contract and domain update (✅ Complete)

- [x] Regenerate Orval and consume `EpisodeRequest.status`
- [x] Replace editor lifecycle state from `active` to `status`
- [x] Add `archive` to the mutation action model

## Phase 2 — Editor UI update (✅ Complete)

- [x] Update top-bar badge to read lifecycle status
- [x] Show `Draft` immediately in new mode
- [x] Add edit-only `Archive` action to the footer
- [x] Disable `Archive` when the current status is `archived`

## Phase 3 — Payload and telemetry (✅ Complete)

- [x] Map `save-draft` to `status: "draft"`
- [x] Map `archive` to `status: "archived"`
- [x] Keep `publish` on `publishedAt` with blank-field autofill to `now`
- [x] Track `archive` as a first-class telemetry action

## Phase 4 — Validation and docs (✅ Complete)

- [x] Update payload tests for draft / archive / publish semantics
- [x] Add lifecycle status parsing and badge coverage tests
- [x] Update editor spec/design/tasks and shared badge documentation
- [x] Run admin and api-client validation commands

## Playback metadata on existing episodes

- [x] Test blank, partial and invalid playback fields across editor modes.
- [x] Align form requirements and validation with the mode and omit blank playback fields from updates.
- [x] Verify local saves in both themes at desktop and phone widths and rerun regression checks.

## Guest picker styling

- [x] Apply Episode Editor typography, rounded controls, and theme surfaces to the shared picker.
- [x] Check the create and edit layouts in both themes at desktop and phone widths. Verify keyboard focus, search states, pagination, and duplicate prevention.
- [x] Verify closing and reopening an edited episode preserves guest order, and removing all guests saves an empty array. Use a local fixture API for the writes.
- [x] Run the admin build, tests, lint, and typecheck.

## Compact selected guest rows

- [x] Match the selected row layout in the supplied reference with initials, a Retired badge, and move and remove icon buttons.
- [x] Check both themes on create and edit routes at desktop, tablet, and phone widths. Verify focus, long names, and disabled move controls at the ends of the list.
- [x] Save and reopen reordered and empty guest lists with a local fixture API. Run the admin build, tests, lint, and typecheck.

## Guest search and icons

- [x] Apply the Stitch field, result rows, and icon sizes to the shared picker in both themes.
- [x] Verify collapse, clear, result counts, pagination, duplicate prevention, and keyboard focus with fixtures at desktop and narrow widths.
- [x] Verify adding a guest from search and saving the reordered list with a local fixture API.
- [x] Run the admin build, tests, lint, and typecheck.
