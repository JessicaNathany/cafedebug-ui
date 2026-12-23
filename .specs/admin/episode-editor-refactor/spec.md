# Spec: Episode Editor Refactor

| Field | Value |
|---|---|
| **Status** | `Implemented` |
| **Domain** | `admin/episodes` |
| **Spec path** | `.specs/admin/episode-editor-refactor/` |
| **Affected app** | `apps/admin` |

## Problem

The admin episode editor was designed around a boolean `active` lifecycle and did not cover the newer `status`-driven contract. The editor must now support `draft`, `scheduled`, `published`, and `archived` as lifecycle states, while preserving the existing form architecture and Stitch-aligned layout.

## Goal

Refactor the editor so both `/episodes/new` and `/episodes/[id]/edit` keep the current split-pane design while aligning payloads, top-bar badges, footer actions, telemetry, and post-submit behavior with the `status` contract.

## Scope

- Keep route files thin and orchestration inside `features/episodes`.
- Show the top-bar badge immediately as `Draft` on `/episodes/new`.
- Show backend-returned `status` on edit mode, with `Unknown` fallback for unsupported values.
- Offer `Archive` in edit mode. The editor has no permanent delete action.
- Preserve existing validation, loading, error, and image upload flows.
- Keep title, show notes, metadata, and tag editing behavior intact.
- Require a direct HTTP(S) audio URL and positive whole-second duration for new episodes, including drafts.
- On edit, show missing playback fields as blank. Allow each field to be filled independently. Leaving a field blank preserves its saved value, including a missing value.
- Keep the episode link separate from the direct audio URL even if only one is present.
- Allow an optional canonical slug. An empty slug on create lets the API generate it. An empty slug on edit preserves the saved slug.
- Display publish dates as UTC, matching the catalog API.
- Assign profiles from the active guest catalog. The ordered picker sends `guestIds`, and clearing the list sends an empty array. An existing retired credit remains visible and can be reordered or removed.
- Style the guest picker to fit the Episode Editor sidebar in both themes while preserving the guest controls and save behavior.
- Show selected guests in compact rows with initials, names, a visible Retired badge when applicable, and keyboard-accessible move and remove actions.
- Open active guest search on demand. Match the Stitch field and results panel with clear and collapse controls, a match count, separate Add buttons, and icon pagination.
- Keep the episode version with the loaded form and send it on PUT. If the API reports a conflict, preserve the unsaved form until the editor chooses to reload.
- Choose **Manage guest profiles** in the episode editor to open [Guests](../guest-management/spec.md) in a new tab. The sidebar also opens Guests. Admins can search active or retired profiles, review possible duplicates, correct shared fields and retire or reactivate guests. **View credited episodes** filters the admin catalog by guest ID.

## Non-Goals

- Backend API redesign beyond the approved OpenAPI contract.
- Changes to the server DELETE endpoint, which still requires an episode version.
- New status helper copy or restore-specific UI.
- Status filters or workflow dashboards.

## Lifecycle contract

Canonical episode lifecycle values:

```ts
type EpisodeStatus = "draft" | "scheduled" | "published" | "archived";
```

Safe UI fallback:

```ts
type EpisodeDisplayStatus = EpisodeStatus | "unknown";
```

## Action semantics

- `Save Draft` always sends `status: "draft"`.
- `Archive` always sends `status: "archived"` and is only available in edit mode.
- `Publish` sends `status: "published"` and `publishedAt`. The backend determines whether a future release is scheduled.
- If `publishedAt` is blank when publishing, the frontend sends `now`.
- If `publishedAt` is already filled when publishing, the frontend preserves the user-entered value.
- `Save Draft` and `Archive` retain the publication timestamp when one is set and send the current UTC time when the field is blank.
- Archived episodes can be republished through `Publish`.

## Footer behavior

- `/episodes/new`: `Cancel`, `Save Draft`, `Publish`
- `/episodes/[id]/edit`: `Cancel`, `Save Draft`, `Archive`, `Publish`
- `Save Draft` stays enabled even when the current status is `draft`.
- `Archive` is disabled when the current status is `archived`.

## Post-submit behavior

- Successful edit-mode mutations stay on the editor page and use the saved episode response to refresh the form, status badge and version for the next edit.
- Successful create-mode mutations keep the existing redirect behavior.

## Acceptance Criteria

1. The editor top bar renders `Draft`, `Scheduled`, `Published`, `Archived`, or `Unknown` badges.
2. `/episodes/new` shows the `Draft` badge immediately before the first save.
3. Edit mode supports `Archive` and tracks it as a first-class mutation action.
4. The payload transformer uses `status` for draft/archive and `publishedAt` for publish.
5. Edit success stays on the editor page and reflects the refreshed lifecycle state.
6. Unsupported response statuses render `Unknown` visibly instead of failing silently.
7. Save Draft, Archive and Publish accept existing episodes with either or both playback fields missing. Both modes reject invalid supplied values.
8. Create and edit modes have no `Delete episode` action, regardless of episode status.
