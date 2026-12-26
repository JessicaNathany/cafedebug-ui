# Public episode catalog integration

## Evidence and contract delta

The UI at `d619478` still calls `mockEpisodeCatalog`. Its Orval input describes numeric `{id}` and generic results. The standalone homepage adapter guesses slugs from titles, treats `url` as audio and fabricates a guest and duration. None of these are safe inputs to the new catalog.

Reviewed sibling `cafedebug-backend.api` at `267f166`. Paths below are relative to that repository. Local code and export establish the target contract. Verify the target environment separately before release.

| Source | Finding |
| --- | --- |
| `src/cafedebug-backend.api/Controllers/Public/EpisodesController.cs`, `artifacts/openapi.json` lines 3277–3400 | Anonymous GETs return the success DTO directly. List returns 200 or 400. Detail returns 200, 301 with `Location`, or 404. |
| `src/cafedebug.backend.application/Podcasts/Validators/Episodes/PublicEpisodePageRequestValidator.cs` | Page ≥ 1, size 1–50, search ≤ 100, category ≤ 50 matching `^[a-z0-9-]+$`, positive optional guest ID and sort by publication, number or title. |
| `src/cafedebug-backend.infrastructure/Data/Repositories/EpisodeRepository.cs`, `Podcasts/Services/EpisodeService.cs` under the application project | Published and due scheduled episodes only. Case/accent-insensitive substring search includes guest and category names. Category matches its exact key. Sort ties resolve by number then ID for publication order. Empty lists have zero pages. |
| `src/cafedebug.backend.application/Common/Mappings/MappingConfig.cs`, `tests/cafedebug.backend.api.test/Api/Http/Public/EpisodesHttpTests.cs` | Calendar dates, nullable playback, ordered guest arrays. No public plays, chapters, comments, resources or related endpoint. |
| `src/cafedebug-backend.domain/Podcasts/EpisodeSlug.cs` | Slugs are ≤ 150 characters, match `^[a-z0-9]+(-[a-z0-9]+)*$` and cannot consist solely of digits. |

### Orval and compatibility

The first implementation refreshed just the public episode operations while the version-aware admin update was in flight. Upstream UI PR #32 now includes the same public operations and schemas alongside the version-aware admin and guest contracts. The integrated candidate uses that export and its generated contract.

`.specs/admin/backend-openspec-api.json` contains the public episode paths from the compatible backend export and their transitive schemas. Use the existing Orval configuration with tags-split, fetch and the shared mutator. Regenerate with `pnpm --filter @cafedebug/api-client run generate`, then compare the output of a second run. Review admin endpoints and existing schemas for accidental changes.

| Public resource | Wire contract and translation |
| --- | --- |
| `episodes.list(params, options)` | `GET /api/v1/public/episodes` with `GetApiV1PublicEpisodesParams`. Map `q → search`, `categoria → category`, `guestId → guestId`, `pagina → page` (default 1), `pageSize=6`, `sortBy=publishedAt`, `descending=false` only for `antigos`. Omit unset filters. Use the generated encoder. Never filter or sort the returned page again. |
| 200 `PublicEpisodeListResponse` | Map `items` in order, `totalCount → totalItems`, `pageCount → totalPages`, `page`, `pageSize` and normalized `activeQuery`. Require integer counts ≥ 0, echoed page/size, `pageCount = ceil(totalCount / pageSize)`, unique item slugs and exactly the expected slice length, including zero beyond the end. Validate the envelope before applying page rules. |
| `episodes.get(identifier: string, options)` | `GET /api/v1/public/episodes/{identifier}` returns `PublicEpisodeDetailResponse`. Use `getApiV1PublicEpisodesIdentifier` with a validated single path segment. Only accept a 200 slug matching the requested canonical slug. A missing slug or ID returns 404 `ProblemDetails`. |
| Legacy IDs | For positive decimal Int32 IDs request `redirect: "manual"`. Only accept a 301 from this lookup whose raw Location is exactly `/api/v1/public/episodes/<valid-slug>`. Map to a permanent web redirect to `/episodes/<valid-slug>`. Reject absolute, encoded, query-bearing, looping or malformed targets as upstream failures. Never follow them. |

## Architecture definition

Paths under `apps/web/src` unless specified. Server route → feature server adapter → public resource → generated Orval fetch → validated DTO → view model → components.

Set `redirect: "manual"` for all catalog requests. Branch on `status` and read `headers` from the Orval response. Validate `data` as the DTO itself. The shared mutator parses nonempty response text as JSON, so malformed responses can throw before a status reaches the adapter. Classify these as decode failures. Only a numeric detail lookup may redirect.

- `app/(beta)/episodes/**` delegates routing, metadata and states. Remove fixture-driven `generateStaticParams` and its helper. Render new slugs on demand. `app/sitemap.ts` delegates catalog enumeration. No new BFF or client data hook. Any future API route must be a thin delegate to a feature handler.
- `lib/env.ts` supplies server-only `WEB_API_BASE_URL`. Initialize `createPublicApiClient` once per web process in `lib/public-api.ts` because the mutator has global configuration. No per-request base URL changes, admin client, forwarded cookies, auth headers or browser API calls. Add the workspace dependency to web.
- `features/episodes/server/public-catalog.ts` owns the generated resource calls, timeouts, status handling and logging. Use uncached runtime reads (`cache: "no-store"`) and a five-second abort deadline per primary request. Preserve cancellation. The backend already shortens list freshness before scheduled releases. Avoid caching errors or extending that window.
- `server/get-episode-list.ts`, `get-episode.ts` and the two `*-route.tsx` adapters consume this catalog. Share one request-scoped memoized detail lookup across metadata and rendering. Validate lowercase canonical slugs or legacy IDs before network access. Metadata uses the cached outcome and supplies episode metadata only after success. The page handles the redirect or not-found outcome. Never swallow Next navigation exceptions.
- After a valid detail, fetch page 1 of the newest four unfiltered episodes once with a two-second deadline. Exclude the current slug and take up to three unique results. Hide the section for empty or failed results. No catalog-wide loads or per-card calls.
- `server/list-episodes.ts` enumerates the real catalog for sitemap, category chips and preserved homepage compositions. The list route caches only the successful category key and label collection for 60 seconds and validates selected categories against it. Active `server/list-homepage-episodes.ts` uses the same public mapper with size 7 for its existing featured/recent split. Preserved mock pages and tests keep their fixture-only service. Keep the current homepage layout and banner behavior.
- `features/episodes/{episode-list-query,schemas,types,mappers}.ts` own normalization, Zod checks, presentation models and pure mapping. `components/` display validated values. Existing player hooks and store own playback. Client services, hooks, routes and components never perform catalog fetches or validate raw DTOs.
- The automatic loading boundaries originally hid the catalog HTML from browsers without JavaScript and caused numeric redirects to stream with status 200. Wait for the episode page data before sending the document. Use links with accessible client navigation feedback and reuse the generic fallback on Home and Team. Keep route-specific error and not-found UI. The retry action refreshes server data and resets the error boundary. Route validation failures and detail 404 invoke `notFound()`. A 400 `ValidationErrorResponse`, unexpected list 404, unexpected redirect, other non-success, timeout, network fault, malformed JSON or broken required field goes to the existing recoverable error boundary. Never display upstream error text. Retry starts a fresh request.

### Object and rendering rules

Use distinct summary and detail models. Replace mandatory singleton guest fields and fixture-length constraints on these paths. Parse the generated objects at runtime because the export marks several semantically required properties nullable. Do not pass raw DTOs to client components.

| Web object | Change from the current model |
| --- | --- |
| `EpisodeSummary` | Keep slug, number, title, publishedAt and derived dateLabel. Map shortDescription to optional summary, imageUrl to optional artworkUrl, and category to an optional display name and exact filter key. Use an ordered array of guest summaries with stable IDs for credited guest links. Keep url, audioUrl and durationSeconds optional. Only the playback resolver can populate omnyAudioUrl. |
| `EpisodeListResult` | Use `EpisodeSummary[]` for items. Keep pageSize 6 and the validated URL query for this page only. |
| `EpisodeDetail` | Use the same summary fields with enriched guest profiles and optional sanitized showNotesHtml. Retire the fixture-only `EpisodeDetailContent` requirement here. Pass related summaries separately. |
| `Track` | Require a validated playback source and use the canonical slug for identity. Keep title, optional exact durationSeconds for direct audio, optional artist and optional artworkUrl. Omny and direct sources with no known duration use the active audio element’s duration. Browser duration stays in playback state. |

| Source | Model and rendering |
| --- | --- |
| `PublicEpisodeItemResponse` and detail | Require canonical slug, positive integer number, trimmed nonblank title and a valid `yyyy-MM-dd` date. Format in pt-BR without shifting the calendar day. Invalid core data fails the primary read. |
| `shortDescription`, `category`, `imageUrl` | Optional plain summary, `PublicCategoryResponse.key/name` and artwork. Use the returned name for display and require both a valid key and name for a filter chip. Skip missing labels and images. Keep the title link usable. |
| `guests[]` | `PublicGuestSummary` has positive id, name and optional profilePhotoUrl. Discard unusable entries and deduplicate by id, keeping first occurrence. Treat null, absent and empty as no guests. Show joined names with the first guest’s photo or initials in the existing avatar slot. Use the first and last initials as in the admin picker. Preserve full accessible names when visually truncated. |
| Detail guests | `PublicGuestDetail` adds optional jobTitle, company, shortDescription, linkedInUrl and gitHubUrl. Render one existing guest card per valid guest, in order with unique heading IDs. Use the same photo and initials rule. Join only present role parts. Omit unavailable bios, social icons and their empty containers. |
| Featured guest on the homepage | For a single credited guest, read the featured episode detail once and match the guest by ID. Show the available job title and company under the name, joined by ` · ` when both exist. Run the optional read in parallel with Omny resolution and keep the summary guest row on any catalog read failure. Record `episode_catalog.read` with operation `featured_guest`, route `/`, the homepage trace ID and a two-second deadline. With multiple guests, show the credited names in order. |
| Audio and duration | Show Play and the existing player. Use the exact API duration for seek bounds and Media Session and round it up for minute labels. |
| Audio only | Show Play and the existing player. Omit total time, seek controls and Media Session position until the active audio reports a finite positive duration. Keep the episode duration badge and JSON-LD duration absent. Clear the browser duration when the active track changes. |
| Duration only | Show the duration as episode metadata and omit Play and the player. Keep existing playback untouched. |
| Neither | Omit playback and duration together. Keep navigation and episode content usable. |
| Detail `description`, `tags` | Sanitize description on the server using a maintained HTML parser with a small allowlist for paragraphs, line breaks, lists, emphasis, headings below H1 and safe links. Strip executable content, inline styling, event attributes and embeds. Suppress empty notes. Tags have no new visual region. Never synthesize resources, play counts, chapters, comments or controls for them. |

### Omny playback on the homepage, list and detail

Both public response DTOs expose the stored `Episode.Url` as nullable `url`. An older list response that omits it remains readable. The shared server resolver uses a validated Omny episode path to look up clip metadata by program and slug. It checks the publisher, clip identity, publication status and permitted media address before passing the resolved source to the existing player. If resolution fails, a valid catalog audio source still works. [Omny Consumer API](https://api.omny.fm/docs/consumer-api/index.html)

Resolve only eligible entries. The homepage resolves its featured episode and six recent cards in parallel. The catalog resolves the current page of up to six cards in parallel. Detail resolves the current episode alongside its related-episodes read. Each metadata read has an independent two-second deadline. Sitemap and related catalog reads keep their existing data flow. Log each outcome as `episode_catalog.read` with operation `omny`, the originating route and its trace ID. Use the browser’s active stream duration for Omny seek controls, since delivery can include dynamically inserted audio. The persistent audio element uses `preload="none"` and begins playback through the existing controls.

Accept credential-free public HTTPS media and links only. Images must match `next.config.ts` remote patterns. Reject unsafe schemes, protocol-relative paths, local/private destinations and unapproved hosts for media. Confirm allowed media origins with real API samples before rollout. Limit guest social icons to their named providers. Use safe external link attributes. Escape ordinary text via React and serialize JSON-LD with HTML-sensitive characters escaped, including `<` as `\u003c`.

### Player state and recovery

Keep the shared audio element as the authority for playback. Distinguish a listener’s Play request from confirmed playback and scope media events and promise results to the current source and request. Allow the shared store to select a track for a seek while paused. Publish a brief Portuguese status and offer retry when playback fails. Keep a fixed diagnostic category without logging a media URL or provider error text.

On a native pause, synchronize the shared position from the current audio source. In development, retain the store within the browser document across Next.js Fast Refresh so the paused audio, featured panel and persistent player keep the same state.

Preserve the detail player frame from Pencil `E53fPU`, including the title, playing-state label, progress row and transport row. Use the existing label slot for each state. Group mute with speed in the top row and reserve the transport area for seek controls.

Show the detail and homepage featured progress bar and transport controls in their existing rows on the first render. Disable them before confirmed playback and whenever the current episode lacks an authoritative seek duration. Keep the confirmed state, displayed duration and playback position on pause. Reset the state when the listener switches tracks. The existing Omny JSON can provide an optional estimate for display only. Missing or invalid estimates keep the total unknown. On a fresh page load, keep the single audio element with `preload="none"` and its source unset until Play. The list and mini player keep their existing presentation.

## SEO and discovery

Unfiltered pages self-canonicalize, including `?pagina=N`. Search, filter and alternate sort canonicalize to `/episodes` with `noindex, follow`. Emit collection JSON-LD only on the default first page with results. Detail canonical, Open Graph, Twitter, breadcrumb and PodcastEpisode use the same validated episode. Omit unavailable properties. Use absolute media URLs once and exact ISO duration in seconds.

Avoid explicit positive index directives until validity is known. Let ordinary pages use the default indexing behavior. Keep not-found pages free of contradictory robots metadata even when Next.js has already started streaming. See the [observed route behavior and measured widths](validation.md#browser-measurements).

Build sitemap entries at runtime from unfiltered size-50 pages up to the first reported page count. Deduplicate slugs, retain static entries and use the publication date for lastModified. On failed enumeration, log the failure and fail the sitemap response for retry instead of publishing partial or fabricated entries.

## Screen contract

Inherit [layout, typography, spacing, tokens and states](../episode-list-and-detail/design.md) and the [Pencil index](../foundation/ux-design-reference.md). The repository root `cafedebug.pen` was inspected through Pencil MCP using document state, `Get` and `TakeScreenshot`.

| Route | Dark / light | Frozen structure |
| --- | --- | --- |
| `/episodes` | `iDkzC` / `S0iYm0` | Beta shell, content `m5Ehm` / `okkql`, breadcrumb and title, search, sort, chips, grid `ox3P6` / `O3QX8U`, card `FGSFI`, pagination. Preserve three/two/one columns. |
| `/episodes/[slug]` | `VkDts` / `Oh9Bv` | Content `aOG3s` / `qzy8u`, breadcrumb, hero and actions, player `E53fPU` / `otKVn`, notes and sidebar `rm2w3` / `Z8ngc`, related cards. Keep desktop columns and existing mobile stacking. |

Keep the shared Beta header/footer, tokens, gutters, card dimensions, image crops, type scales and focus treatments. Remove empty groups without adding replacement content or reordering surviving regions. Preserve sidebar placement if notes are missing. Do not expand a remaining region into a new layout. Test 1440×1200, 768×1024 and 390×844 in light and dark. Tablet and phone use the implemented responsive baseline. Use fixed API-shaped test responses matching the current reference titles, dates, images and timing wherever supported. Capture long names and partial payloads separately.

## Logging and observability

Write one JSON event to the server log for each actual API call, including failures. For example, a search with no matches should produce a record like this.

```json
{"event":"episode_catalog.read","level":"info","traceId":"b4e46ff203434f408a393ffbf8ab7632","route":"/episodes","operation":"list","outcome":"empty","status":200,"durationMs":84,"itemCount":0,"hasSearch":true,"hasCategory":false}
```

Use route templates and operations `list`, `categories`, `detail`, `related`, `home`, `omny` or `sitemap`. Omit unknown status or item count. Log guest-filter presence as a boolean. Use a server-generated trace ID per render or category cache refresh and propagate W3C `traceparent` with a distinct span per call. The API exception filter uses `Activity.Current?.Id` or `HttpContext.TraceIdentifier`. Verify trace continuity in a controlled failure. Never assume the backend echoes a custom header. Record local rejections separately as `episode_catalog.rejected` with a bounded reason, without claiming an upstream call.

Use info for success, empty, redirect and expected not-found, warn for optional degradation and cancellation, error for primary timeout, network, HTTP or schema failure. Record dropped optional fields as bounded counts by field, without guest data. Normal optional absence is not an incident. No raw URLs, queries, slugs, titles, guest values, headers, tokens, bodies, exception messages or schema inputs. Environment-gated analytics remains separate.

Group reads by operation over a fixed time window. Report volume, p95 of `durationMs` and failures divided by non-cancelled calls. Failure outcomes are `timeout`, `network_error`, `http_error`, `decode_error` and `schema_error`. Count `ok`, `empty`, `redirect` and expected `not_found` as normal. Exclude `cancelled` from latency and error rate. Report related failures separately from primary failures. Use trace IDs only for log lookup, never as metric labels. Document how to isolate a failing operation and roll back to the previous compatible UI build.
