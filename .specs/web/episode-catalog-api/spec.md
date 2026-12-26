# Public episode catalog from the API

**Scope** · `apps/web` · `/episodes` and `/episodes/[slug]` · Specification only

Listeners can currently browse and share fixture episodes even when the homepage shows a different catalog. Both pages must use published episodes from the public API. A shared link, a card, the audio player and search results must all identify the same episode.

This replaces the data assumptions in [Episode List and Detail](../episode-list-and-detail/spec.md). Keep its page layout, Portuguese copy, accessibility and navigation. Allowed visual differences include real content, guest initials in the existing avatar slot, repeated guest cards within the same sidebar and the absence of components that lack data.

## Listener flows and acceptance criteria

| ID | Observable result |
| --- | --- |
| AC-01 | Opening the catalog or a detail URL directly renders API content on the server. No fixture, hardcoded episode value or mock fallback appears on success, empty results, retry or failure. Both pages consume the regenerated public Orval contract. Existing admin calls keep working. |
| AC-02 | Search by title, summary, guest or category, select a category, follow or clear a credited guest filter, change sort and page through results. The URL survives refresh, sharing and browser history. Display at most six cards in API order and announce the total and current page. |
| AC-03 | Loading, valid empty results, unknown routes and recoverable errors use the existing distinct states. Retry reads the same URL again. An outage must never imply that an episode was removed. |
| AC-04 | Open an episode by its real slug from the list, active homepage cards or related episodes. The featured episode title and available artwork on the homepage link to its detail independently of Play. A valid legacy numeric link redirects permanently to the public web slug. Share uses that canonical URL. Save stays local. Return links and breadcrumbs work without playback. |
| AC-05 | Show guest names in credit order, including on multi-guest episodes. Use the credited guest’s initials in the avatar slot when their photo is missing. Beneath the name of a single guest in the featured episode, show the available job title and company in the existing second line. Show only available profile fields and links. With no valid guests, remove the entire guest row, guest cards and associated headings. The same rule applies to every other optional field or section, including artwork, notes, badges and related cards. No placeholder text, empty wrapper, orphaned divider or inaccessible control remains. |
| AC-06 | On the homepage, episode list and episode detail, an episode with a playable source starts the existing persistent player after the listener presses Play. Use the stored `Episode.Url` from the public API to resolve a published Café Debug Omny clip. If resolution fails, use a valid direct audio source when available. The player uses the active audio element’s duration for Omny seeking and the exact catalog duration for direct audio when available. The homepage featured player and the detail panel show progress and seek controls before Play and disable them until the episode has started and a seek duration is available. After pause, show the active episode’s position and duration and resume from that position. Play remains separate from navigation. Without a playable source, omit playback controls, keep any known duration visible as episode metadata and leave any active track playing. |
| AC-07 | Metadata, structured data and sitemap URLs reflect the public catalog. Unavailable episodes yield no episode metadata. Hostile text, links or HTML cannot create executable content. |
| AC-08 | Compare both pages against the existing layouts at desktop, tablet and mobile sizes in both themes. Preserve keyboard actions, visible focus, headings, contrast, touch access, reduced motion and readable content without horizontal scrolling. |
| AC-09 | Operators can distinguish empty searches, missing episodes, degraded related content, contract drift and upstream failures, correlate a request and measure latency without collecting private input. |

### Player states for T15

- Show when the episode is ready, loading, playing, paused or failed. Reserve “Tocando agora” for confirmed playback. Use accessible status feedback and make a failed stream retryable from the existing Play control.
- Keep the existing homepage featured card and detail player panel. From the first render, show the disabled progress bar and skip controls at `0:00`. Show the direct catalog duration or the estimated Omny duration when available and `—:—` when missing.
- Enable seeking after playback starts and a valid seek duration is known for the current episode. Use the actual browser duration for Omny when it arrives. Seeking preserves the current playing or paused state.

## Page validation

- Submit search by Enter or button using GET. Search, category and sort changes retain the other selections, including a credited guest, and reset pagination. “Todos” clears the category. The existing guest clear link removes its filter while retaining search, category and sort. Pagination retains all active selections, hides below two pages and disables unavailable links. These actions work with JavaScript disabled.
- Replace the fixed “Mais de 140 episódios” claim in the existing subtitle with the unfiltered API total, using singular or plural as appropriate. For filtered results use “Episódios para maratonar, aprender e se inspirar.” Keep the result count in the existing live region. No extra request for a global total.
- Keep the first repeated value for search, category, sort and page. Trim those fields, collapse search whitespace, lowercase category and sort, and redirect normalized values before loading data. Drop blank values, searches longer than 100 characters, default `ordenar=recentes` and `pagina=1`. Normalize leading zeros. Serialize only `guestId`, `q`, `categoria`, `ordenar`, `pagina`, in that order. Ignore tracking parameters.
- Preserve the category keys and credited guest links already shipped in UI PR #32. Category chips come from exact key and name pairs on published episodes. The optional `guestId` takes one positive decimal Int32 and rejects repeated or invalid values. The only alternate sort is `antigos`. Unknown categories or sorts and pages outside the positive decimal Int32 range lead to not-found. A valid query with zero matches shows the empty state. A page beyond a nonempty result set leads to not-found.
- Invalid identifiers and missing or unpublished details lead to not-found. A failed optional related lookup hides only that section. Missing counts, comments, chapters or resource data cannot be inferred from descriptions or mock records.

## Boundaries

No redesign, new filters, account features, comment submission, backend writes, deployment or changes to the preserved homepage composition. The homepage and episode list use the same public list response and existing playback slots. Test fixtures remain isolated from the production catalog.

See the [API and object design](design.md), [execution checklist](tasks.md), [browser baseline and validation](validation.md) and [workflow decisions](workflow-state.md).
