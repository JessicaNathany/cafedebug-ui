# Design: Episodes List — Status Lifecycle Alignment

| Field | Value |
|---|---|
| **Status** | `Implemented` |
| **Source of truth** | [Admin Episodes List implementation](../../../apps/admin/src/features/episodes/episodes-list-page.tsx) |
| **Visual reference** | [Admin Pencil file](../../../cafedebug-admin.pen) |
| **Token source** | [Admin design tokens](../../../packages/admin-design-tokens/styles.css) |

---

## 1. Architecture

- `episodes-list-page.tsx` remains the thin orchestrator.
- `episodes-table.tsx` renders the list rows and date column.
- `episode-status-badge.tsx` renders the lifecycle badge from a shared status badge configuration.
- `parsers.ts` converts raw API payloads into the episode feature model with `status` as the lifecycle field.

---

## 2. Badge Rendering Contract

Shared badge geometry:

- `inline-flex items-center justify-center whitespace-nowrap`
- `rounded-md px-4 py-2`
- `font-display text-sm font-semibold leading-none`

Badge variants:

| State | Label | Tailwind token classes |
|---|---|---|
| `draft` | `Draft` | `border border-status-draft-border bg-status-draft-surface text-status-draft-on` |
| `scheduled` | `Scheduled` | `border border-status-scheduled-border bg-status-scheduled-surface text-status-scheduled-on` |
| `published` | `Published` | `bg-status-published-surface text-status-published-on` |
| `archived` | `Archived` | `border border-status-archived-border bg-status-archived-surface text-status-archived-on` |
| `unknown` | `Unknown` | `border border-status-unknown-border bg-status-unknown-surface text-status-unknown-on` |

---

## 3. Data Flow

1. `useEpisodesList` fetches the paginated endpoint.
2. `parseEpisodesPageData` maps each raw record into `EpisodeRecord`.
3. `EpisodeRecord.status` carries the lifecycle value for rendering.
4. `EpisodeStatusBadge` selects the visual treatment from `episode-status-badge.config.ts`.

Unsupported or missing `status` values map to `unknown` in the parser so the list stays usable while surfacing contract drift visibly.

---

## 4. Date Column

- `publishedAt` remains the only displayed date source.
- No scheduled-specific or archived-specific date messaging is introduced.
- Missing or invalid dates render as `—`.

---

## 5. UX Boundaries

- Preserve existing search, pagination, and sort behavior.
- Resolve the search field's guest name through the shared guest detail cache. Show `Guest #<id>` during a lookup or on failure. Use only `guestId` for exact credit matches, including when paging. For links with both filters, show the guest alongside the keyword inside the field.
- Treat whitespace-only keywords as absent. Replacing the guest name switches to keyword search after 300 ms. Navigating to another filter discards pending input from the previous URL. Clearing cancels pending input, removes both filters from the URL and query, and restores page one. Keep keyboard focus in the field after using its clear button.
- Preserve row click navigation to `/episodes/[id]/edit`.
- Do not add status-specific filter controls in this change.

## 6. Pencil reference

Open [cafedebug-admin.pen](../../../cafedebug-admin.pen) in Pencil. The **Episodes and Guests** page contains three pairs of light and dark screens. The **Components** page contains a reusable badge with five variants per theme. Compare these with the [badge configuration](../../../apps/admin/src/features/episodes/components/episode-status-badge.config.ts) and [admin tokens](../../../packages/admin-design-tokens/styles.css).

The screens use Space Grotesk, Plus Jakarta Sans and Material Symbols Outlined. No local font files are required. The episode frames originated from the admin list at `a613456`. The original Stitch project `1651449068364997707` retains **Episodes List - Refined Status Badges** (`9dc3941263474172acebd8ac2e9cedda`) and **Episodes List - Square Status Badges** (`bbfbee33a4d14ca187177ceb83cfb4e3`) as historical references.

| Pencil frame or component | Node ID |
| --- | --- |
| Episodes List · Light | `G2fu2j` |
| Episodes List · Dark | `hOc47` |
| Manage Guests · Light | `vraPD` |
| Manage Guests · Dark | `i8lCHD` |
| Guest Editor · Light | `AHjKi` |
| Guest Editor · Dark | `jjBI9` |
| Episode Status Badge | `JPnDa` |

### Guest workflow preview

The Guests menu, list, editor and credited episode search illustrate the [guest management feature at `2164637`](https://github.com/JessicaNathany/cafedebug-ui/commit/2164637ae88a7754a38456ba863936d1ef9d5f05). These screens use sample data. This status specification does not require a guest filter.

1. Open Ada Silva from **Manage Guests**. The list shows her role, company, status, credit count and latest episode number.
2. In **Guest Editor**, check the three most recent appearances and select **View credited episodes**.
3. The Episodes search fields (`z7cSZz` and `GQ0rK`) show Ada Silva. The five rows illustrate the four supported states and a missing status. The **×** clears the guest filter and returns to the first page.

### Maintaining the reference

When the visual contract changes, update both themes and check the [status tests](../../../apps/admin/tests/episodes-status-contract.test.mjs) and [episode number tests](../../../apps/admin/tests/episodes-table-number-display.test.mjs). Reopen the document without local assets and check the sidebar, guest credits and badge instances for clipping.
