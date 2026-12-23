# Manage Guests

Implemented and verified with a local test backend. See the [contributor reference](../../../docs/admin-guest-management.md) and [validation record](workflow-state.md).

## Problem and goal

Replace the inline guest manager with a dedicated list and separate editor, based on the supplied Stitch designs, accessible from the left navigation. Preserve authenticated operations, data and episode-picker integration.

## Flows

An admin opens Guests, searches by name, filters status and pages through real profiles. Edit opens the guest; New Guest opens a blank editor unless this tab has a recoverable draft. Legacy `/episodes/guests` redirects to the new list. All routes support direct navigation and refresh.

The list has the shared sidebar with Guests active. Matching Stitch, new/edit use a full-width editor with back link and bottom actions instead of the sidebar. Back, Cancel, opening another profile and viewing episodes ask before discarding a dirty draft. Block these exits during a request. Request the browser’s standard unload warning for unsaved changes or a pending operation. Where the Navigation API allows cancellation, block history traversal during a request and ask before discarding unsaved changes. On older browsers, preserve the unsaved draft in this tab, permit history traversal, and visibly restore it when the admin returns. If tab storage is unavailable, protect the draft with a same-URL history sentinel and warn that this fallback may replace forward history.

New guests start active. When creation succeeds in the current editor, replace the URL with the returned guest’s edit route. Later saves update in place and report success. Existing status changes are separate immediate versioned requests that preserve dirty form fields and update the current version. New guests cannot change status before creation. Delete requires confirmation, returns to the list on success and preserves the draft on error.

On older browsers with working tab storage, an admin can leave while creation is in progress. On returning to New Guest, show whether the earlier request is pending, created a profile or has an unknown outcome. Ask the admin to check the guest list and confirm before clearing the notice. Offer a direct link to the created profile when its ID is known.

## Acceptance criteria

- AC1: An enabled Guests left-menu item reaches `/guests`; legacy entry points continue working. All guest routes require the same authenticated session as other admin routes. New/edit routes work directly, have a return path and use the full-width editor.
- AC2: List shows real guest photo or initials fallback, name, role/company, status, appearances when available and labeled edit/status actions. Search by name, active/retired/all filters and six-item pagination are server-backed; changing search or status resets page. If a status change removes the last filtered page, load the last valid page. On a status conflict, refresh rows without automatically retrying the change. Empty results show a zero range when totals are known. Provide loading, empty and error/retry states. Do not invent handles, counts or sample data.
- AC3: Create/edit expose name, photo URL, job title, company, short description, LinkedIn and GitHub, existing length/URL validation, and field errors. Preview only valid absolute HTTP(S) photo URLs. Show initials for missing, invalid or failed images. Save, status and dirty navigation follow the flows above; prevent conflicting submissions. Older-browser restoration is visible and isolated per guest/new draft; a restored draft retains its original version so intervening server edits produce a conflict rather than a silent overwrite. Leaving an invalid edit route preserves the new guest draft. Undoing all changes lets the editor adopt the latest available profile. Repeating the edit saves a fresh revision. Explicit discard clears the corresponding draft. A successful save, delete or confirmed reload clears only the submitted draft revision. A late response must never overwrite newer edits or redirect the admin away from the current screen.
- AC4: Duplicate confirmation shows matches and allows opening a profile or explicitly retrying with exactly the matching IDs. Accept an explicit empty match list. Block confirmation for missing or malformed lists or repeated IDs. Mutations retain optimistic versions, preserve draft on conflict and expose field errors. Reload explicitly confirms before discarding a dirty draft.
- AC5: Show real credited episode counts and up to three titles in editor, count/latest number in list when available, plus the filtered episodes link. The Episodes search box identifies the selected guest and lets the admin clear the filter. Each appearance query has pending, empty, unknown count and error/retry states. Treat a total smaller than the full returned page as unknown. Retired guests remain linked to prior episodes.
- AC6: Both themes follow referenced designs using semantic tokens and shared components, with keyboard access, labels, focus, feedback and responsive layouts. Long unbroken names, roles, companies and titles wrap without obscuring actions. Invalid/missing IDs and inaccessible guests show an error and route back to the list.
- AC7: While a creation notice exists in this tab, block another create even if the name changes. A late result may update only its own notice. Clearing a notice preserves the draft. A validation or duplicate rejection in the current editor allows correction or explicit retry without an extra notice.

## Observability

Use the existing protected admin routes and normalized API errors. Show failures where the admin can act on them. Do not add logs or telemetry containing guest details, search terms, drafts or creation notices.

## Non-goals

Changing backend contracts, image uploads, bulk actions, fabricated analytics or associations, and unrelated features. Backend availability and authorization remain prerequisites.
