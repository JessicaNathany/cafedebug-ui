# Episode Editor Refactor Design

| Field | Value |
|---|---|
| **Status** | `Implemented` |
| **Token source** | `.specs/admin/DESIGN_SYSTEM.md` + `packages/design-tokens/styles.css` |

## Architecture

- Route files remain thin and render `EpisodeEditorPage`.
- `EpisodeEditorPage` remains the feature composition boundary.
- `useEpisodeEditor` owns data loading, mutation orchestration, dirty navigation guard, upload state, and lifecycle status exposure.
- `EpisodeEditorForm` owns the split-pane presentation and footer actions.
- Below the medium breakpoint, the admin shell stacks its full-width sidebar above the editor so the playback inputs remain accessible.

## Top Bar

- Back button on the left.
- Overline `EPISODES` and mode-aware subtitle.
- Lifecycle badge on the right.
- New mode resolves the badge to `draft` immediately.
- Edit mode resolves the badge from the parsed episode `status`, with `unknown` fallback.

## Episode Guests

Both editor modes place the guest picker below Cover Artwork and above the
episode link and playback fields in the metadata sidebar. The
[Episode Editor and Episode Guests screens in Stitch](https://stitch.withgoogle.com/projects/16235209680877649170)
define the closed search field, the open results panel, and the light and dark
sidebar treatment.
The picker uses admin theme tokens for its ordered guest rows, directory results,
and empty, loading, error, focus, and disabled states.

Each selected guest row uses initials from the profile name, a name label, a
Retired badge when applicable, and three labeled icon buttons. The row places
the actions beside the name when there is room and wraps them below it as the
sidebar narrows. After moving a guest, focus stays in that guest’s row. After
removal, focus moves to the next row, the previous row, or the search field if
the list is now empty.

The search field opens the active directory panel on focus or via its chevron.
The panel shows initials, the guest name, ID and company, the Add action, and
pagination. Escape and the chevron close the panel. Changing or clearing the
search resets pagination. A guest already on the episode has a disabled Add
action. An editor can move or remove any assigned guest, including retired
credits. The episode form saves the ordered guest IDs and sends an empty array
when all guests are removed.

## Footer Actions

- `Cancel` remains the navigation escape hatch.
- `Save Draft` is always available.
- `Archive` appears only in edit mode.
- `Archive` is disabled when the current status is `archived`.
- `Publish` remains available from any persisted state.

## Data Rules

- Select playback validation by editor mode. Only new episodes require both inputs. Edit requests omit each blank field so the API preserves stored playback metadata.
- `EpisodeMutationAction` expands to `save-draft | archive | publish`.
- `toEpisodeRequestPayload` maps actions as follows:
  - `save-draft` -> `status: "draft"`
  - `archive` -> `status: "archived"`
  - `publish` -> omit `status`, send `publishedAt`
- `publishedAt` autofills to `now` only when publishing with a blank field.
- `publishedAt` is omitted for non-publish actions.
- Telemetry uses `episodes.mutation.outcome` with `archive` as a first-class action.

## Error and fallback behavior

- Unsupported API statuses surface as `Unknown` in both the top bar and list badge.
- The editor does not add extra helper copy for status-specific states in this change.
- Existing load, invalid-id, submit-error, and upload-error surfaces remain intact.
