# Episode page validation

## Baseline recorded before implementation

On 2026-12-23 the UI at `d619478` used fixtures on both routes. These observations establish a comparison point. API-backed browser acceptance remains pending.

| Check | Evidence |
| --- | --- |
| UI suite | `pnpm --filter @cafedebug/web run test` passed 89 tests, including assertions specific to the mock catalog. Replace the production mock assertions when integrating. |
| API suite | At `cafedebug-backend.api` revision `267f166`, 119 tests passed across the public HTTP, controller, request validator, service and slug filters below. The build emitted existing nullable warnings. No production database was used. |
| Isolated contract generation | Orval 8.7.0 generated `getApiV1PublicEpisodes` and `getApiV1PublicEpisodesIdentifier` from the local backend export. Typechecking the fresh output with current resources exposed the three incompatibilities in [design](design.md#orval-and-compatibility). Repeating the client check with the resources from `8667aca` passed. That wrapper still accepts only a number. Neither check validates the deployed API. |
| Visual references | Pencil MCP returned all four artboards, their child hierarchy and screenshots. The list canvas uses 1360 px of content at 1440 px. The running list uses 1312 px. Keep the running layout, including the Beta shell. |

Reproduce the focused backend check from the sibling API repository with restored dependencies.

```sh
dotnet test tests/cafedebug.backend.api.test --no-restore --filter 'FullyQualifiedName~EpisodesHttpTests|FullyQualifiedName~PublicEpisodePageRequestValidatorTests|FullyQualifiedName~EpisodeServicePublicTests|FullyQualifiedName~EpisodeSlugTests|FullyQualifiedName~Api.Controllers.Public.EpisodesControllerTests'
```

### Browser measurements

Playwright opened `/episodes` and its first card’s destination, `/episodes/entrevista-tecnica-2026`, in local Next.js development mode. Both themes had the same measurements. All 12 combinations had zero horizontal document overflow. Cards measured 412 px high. The list showed six cards and the detail showed three related cards.

| Viewport | List content width | Detail content width |
| --- | --- | --- |
| 1440 × 1200 | 1312 px | 1360 px |
| 768 × 1024 | 688 px | 688 px |
| 390 × 844 | 358 px | 358 px |

The existing browser console reported a missing favicon and a mock artwork loading warning. Track new catalog errors separately.

| Input under `/episodes` | Observed result |
| --- | --- |
| `?pagina=2` | Final fixture card, indexable page. |
| `?pagina=01&ordenar=recentes&categoria=Backend&q=%20` | Settled on `?categoria=backend`, two cards, `noindex, follow`. |
| `?q=zzzzzznothing` | Zero cards, “Nenhum episódio encontrado”, `noindex, follow`. |
| `?pagina=0`, `?ordenar=invalid`, `?categoria=invalid`, `/missing-slug` | Route-specific not-found content. Local development streamed HTTP 200 with `noindex`. The invalid list also emitted conflicting `index, follow` metadata. |

## Evidence required after integration

Use the [task checklist](tasks.md) as the execution plan. Append results here with the tested revisions, environment, commands, expected and actual outcomes, and links to sanitized captures. Mark each acceptance criterion pass, fail or pending. Keep test-only payloads separate from runtime data.

- Compare identical supported content across the 12 combinations above. Record omissions separately from geometry regressions. Repeat with no guest, multiple guests, no audio, long text and the final partial page.
- Verify the rendered state, canonical, robots, JSON-LD and actual HTTP status independently on a production build. Confirm not-found pages cannot be indexed and have no contradictory index directive. Check upstream 404 and 301 separately from streamed web navigation.
- Compare a real list item and its detail against the same backend environment. Verify the API slug, guest order, media availability, dates, order, paging totals and final sitemap. Record which optional fields were available. Use controlled HTTP responses for faults and absent combinations.
- For one successful render, one empty search, a missing detail, failed related lookup and primary timeout, attach redacted event examples and derived counts. Verify one primary detail request for metadata and page together. Search logs for a synthetic private input and require zero matches.

## Implementation evidence

The standalone production build ran against the real Café Debug .NET API on `https://localhost:7211` with the local development certificate trusted by Node. The sibling backend checkout is `267f166` and the database is the local MySQL catalog. The published endpoint configured for Railway still returns the older DTO without a slug. A compatible backend must be available at the deployment target before releasing this UI.

| Acceptance | Result and evidence |
| --- | --- |
| AC-01 | Passed. Both routes served real API records. The public OpenAPI paths match the backend export. All prior schemas and generated admin endpoints were preserved. Two Orval generations had identical file hashes. |
| AC-02 | Passed. Browser results matched API slugs and ordering for first page, next page, oldest-first, category and guest search. Real and controlled runs covered JavaScript-disabled navigation, GET search, retained filters and empty results. A controlled catalog of 13 records yielded 6, 6 and 1 cards. |
| AC-03 | Passed. Invalid page and category, out-of-range page and missing detail returned 404. Browser error recovery passed for list and detail after changing the upstream response from 500 to 200. Delay and timeout were exercised through controlled calls. |
| AC-04 | Passed. Real legacy ID 1 returned 308 to `/episodes/ep-1-entrevista-macoratti`. Controlled checks covered redirect rejection, canonical Share, local Save, links and one primary read for metadata and page. |
| AC-05 | Passed. The real guest episode displayed its credit and profile. A second real episode omitted the guest sidebar. Controlled checks covered two ordered credits, missing fields, notes, empty sections and failed related reads. |
| AC-06 | Passed with controlled media. Chromium played a 127-second WAV through the existing audio owner, checked seek bounds and kept playing after navigation to a sparse detail. The local database had zero playable episodes, so a real-media playback check was unavailable. |
| AC-07 | Passed. Real sitemap contained 209 episode URLs. Controlled enumeration returned 51 unique links across two pages and returned 500 without partial XML on second-page failure. Tests checked safe JSON-LD, sanitized notes, metadata and no conflicting index directive on 404. |
| AC-08 | Passed. The same 12 route, viewport and theme combinations matched baseline widths, 412 px card height, 3/2/1 grid columns and zero horizontal overflow. Browser checks covered keyboard focus, reduced motion, touch Play, omission cases and reflow at the effective 200% viewport. The automatic episode loading shells gave way to browser or link progress so document navigation can work without JavaScript. |
| AC-09 | Passed. Controlled HTTP tests verified one event per call, bounded outcomes, trace propagation, redaction, cancellation, timeouts and related degradation. A direct real detail read and its related request shared a trace ID. |

Baseline and API-backed screenshots and measurement JSON are saved in the workspace [visual evidence directory](/Users/regis/.codex/visualizations/2026/12/23/01a2a43f-30b7-7262-b837-7a4149bdb966/episode-catalog).

The standalone smoke sample recorded nine list calls, zero failures and a 46 ms nearest-rank p95. Three of those were valid empty results. It recorded five detail calls, zero failures and a 156 ms p95, including two redirects and an expected 404. Two related calls passed with a 47 ms p95. These are local measurements. The percentage uses failed reads divided by non-cancelled reads.

The real fixture database contained one guest episode and no playable episodes. The existing exact filter keys `carreira`, `devops` and `mobile` yielded 29, 6 and 4 records. `backend`, `frontend`, `ia-dados` and `comunidade` yielded valid empty results. The fixed filters continue to use their existing keys.

`pnpm run ci:validation` passed with 96 web and 75 admin tests, both builds and both app lint/typecheck steps. Admin lint emitted six existing warnings. `pnpm run ci:iac` passed six checks. The final standalone web build and real API smoke passed after the mobile pending-status adjustment.

## Release review

Architect Guardian outcome on 2026-12-23 is **rejected for release**. The compatible local API and layout pass. Two independent release checks fail.

| Check | Result | Evidence |
| --- | --- | --- |
| AC-01 · Public contract and shared client | Local pass, production fail | The local .NET API at `267f166` returned 209 episodes. The configured Railway API returned 214 records in the legacy list shape. Its first item lacked `slug`, `guests`, `audioUrl` and `durationSeconds`. The reviewed standalone UI returned 500 on `/episodes` with `schema_error` when pointed to that API. |
| AC-02 and AC-03 · Query and route behavior | Pass locally | Chromium with JavaScript disabled showed API-matched titles, search, ordering and next-page navigation. Invalid and missing routes returned 404 with noindex. A loopback test reproduced recovery at both URLs after the API switched from 500 to 200. |
| AC-04 · Canonical navigation | Local pass, production fail | Local `/episodes/1` returned 308 to the canonical web slug. On Railway, the API returned 200 for numeric ID 1 and 404 for the known slug. The candidate UI using that API returned 500 and 404 respectively. Controlled Share used the canonical metadata URL, and Save toggled locally. |
| AC-05 and AC-06 · Optional sections and playback | Pass locally | Real detail rendered its guest credit. Sparse detail omitted the sidebar and player. A controlled 127-second audio response verified touch Play, exact seek bounds, ordered guests and preservation of the same audio owner across navigation. A related read failure left the primary detail available. The local database still has no playable record. |
| AC-07 · SEO and sitemap | Local pass, CI fail | The standalone review found 209 episode URLs and noindex on missing routes. `pnpm docker:web:smoke` built the image and failed after 30 seconds waiting for `/sitemap.xml`. The smoke starts the container without a compatible API. A direct run with the same missing dependency returned 200 for `/api/health` and 500 for `/sitemap.xml`. |
| AC-08 · Layout | Pass | Pencil list `iDkzC` and `S0iYm0`, and detail `VkDts` and `Oh9Bv` were re-inspected. All 12 browser combinations matched the baseline content widths, card height, grid columns and zero document overflow. No uncaught browser errors. The baseline favicon 404 remains. [Fresh captures](/Users/regis/.codex/visualizations/2026/12/23/01a2a43f-30b7-7262-b837-7a4149bdb966/episode-catalog/review-captures). |
| AC-09 · Logging | Pass locally | The adapter suite covered outcome classification, trace correlation and redaction. Live legacy responses produced distinguishable `schema_error`, `http_error` and `not_found` outcomes. |

The [backend PR](https://github.com/JessicaNathany/cafedebug-backend.api/pull/89) and [migration PR](https://github.com/JessicaNathany/local-devstack/pull/42) are merged. Deployment and migration state are separate from merge status. The direct production response is the evidence for this gate. Confirm compatible list records, successful lookup by slug and a numeric 301 with a relative Location on the target before releasing the UI. The homepage and sitemap share this dependency.

Required CI runs the Docker smoke in addition to the application build, tests and validation. Revisit T15 to include it. The smoke needs a compatible HTTP fixture in its container environment so it can check the real application routes without depending on the deployed service. Current review runs passed the production web build, 96 web tests, web lint and typecheck, 75 admin tests, and six Railway configuration tests.

Set `NEXT_PUBLIC_SITE_URL` when building the image. The review reproduced that a runtime-only override does not change a previously built canonical, Share or sitemap origin. A rebuild with the value set produced the expected canonical and sitemap URLs. The [Railway Docker build already accepts the value as an argument](../../../infra/docker/web/Dockerfile). Documentation review also found older deployment wording that still describes the web service as fixture-backed. Update the release procedure and check the resulting artifact's URLs in the next review.

## T15 follow-up

Architect Guardian approved a test-only API on a dedicated Docker network. `pnpm docker:web:smoke` passed on 2026-12-23. The workflow still runs the existing production build. During the smoke, the web container reads the fixture API over HTTP. The test checks list data, canonical slug detail, a web 308 from a numeric ID, an unknown detail 404, episode sitemap entries, health and robots. The fixture has no published port. Both containers and the network were removed after the run.

| Railway check | Evidence |
| --- | --- |
| Active backend revision | `9dc71bbd`. Public readiness returned 200. The list returned 214 records in the legacy shape without slugs. The known slug returned 404 and numeric ID 1 returned 200 without Location. |
| Catalog backend revision | Merged `a38e0a58` remains upstream `main`. Railway marked it `SKIPPED` because the CI check suite failed. [Railway backend service](https://railway.com/project/8bbaed6f-c14a-400b-b2a6-e4c332c31ed7/service/ad7c6871-6b48-4393-bd7f-c6d0f2ce1caa). |
| Failed backend check | Restore and dependency audit failed with `NU1903` for YamlDotNet 16.3.0 via KubernetesClient 19.0.2. The advisory lists 18.1.2 as patched. Build, fast tests and MySQL tests were skipped. The separate image publishing run passed. [Backend CI](https://github.com/JessicaNathany/cafedebug-backend.api/actions/runs/51324964390) · [Advisory](https://github.com/advisories/GHSA-r5w3-c3gf-w53h). |
| Production schema | The live HTTP replies identify the serving API contract. Production schema cutover and verification evidence was unavailable in this review. |
| Backoffice alignment | The active Railway web and admin revision is `6e736541` from [UI PR #32](https://github.com/JessicaNathany/cafedebug-ui/pull/32). This local review still uses the older admin mutation signatures. Integrate the catalog work with the current upstream UI so the version-aware backoffice remains compatible. |

Before shipping the UI, remediate the backend dependency and pass required CI. Coordinate activation with the [guarded production migration](https://github.com/JessicaNathany/local-devstack/blob/main/database/mysql/cafedebugdb/migrations/production/README.md) and [backend rollout](https://github.com/JessicaNathany/cafedebug-backend.api/blob/main/DEPLOYMENT.md#public-episode-catalog-schema-rollout). The rollout allows historical playback gaps. Verify the active backend revision, readiness and the three public contract reads above. Then confirm both public pages, sitemap and the version-aware authenticated backoffice against that backend before reopening traffic and writers.

## Backend dependency review

Technical review **approved** [draft backend PR #90](https://github.com/JessicaNathany/cafedebug-backend.api/pull/90) at `c46f0bace2168351093feed4f704c2ff005bd60e` on 2026-12-23.

| Check | Result |
| --- | --- |
| Patch and scope | Pass. The PR changes two package files. KubernetesClient 21.0.41 accepts YamlDotNet 18.1.2. A fresh strict restore and the Release dependency manifest resolve the patched package in the API and both test graphs. [Package metadata](https://www.nuget.org/packages/KubernetesClient/21.0.41) · [Advisory](https://github.com/advisories/GHSA-r5w3-c3gf-w53h). |
| Full backend CI | Pass. The exact PR head passed restore and transitive audit, Release build, 327 fast tests and 46 MySQL integration tests, with zero failures or skips. Reporting and all artifact uploads passed. The MySQL suite covers real API startup and the health endpoint. [GitHub Actions run](https://github.com/JessicaNathany/cafedebug-backend.api/actions/runs/51466351457). |
| Documentation | Pass. The PR records the dependency change, exact run and production hold. The existing deployment runbook applies without a contract or migration change. |
| Production | On hold pending owner approval. PR #90 is draft and unmerged. Railway still reports `9dc71bbd` as the latest successful backend deployment. Production schema and contract verification remain open. [Railway backend](https://railway.com/project/8bbaed6f-c14a-400b-b2a6-e4c332c31ed7/service/ad7c6871-6b48-4393-bd7f-c6d0f2ce1caa). |

## T15 local partial-media verification

On 2026-12-24 UTC, the local browser check passed on the episode list and detail. The four-case matrix used intercepted silent audio for the playable cases.

| API media fields | Verified behavior |
| --- | --- |
| URL and duration | Playback used the exact API value of 127 seconds even though browser metadata reported 132 seconds. Keyboard seeking to 1 second worked while paused. |
| URL only | Playback remained available. Switching tracks cleared the prior duration, seek range and Media Session position. The duration and seek controls appeared after the audio element reported 31.25 seconds. Keyboard seeking reached the fractional 31.25-second endpoint. |
| Duration only | The episode displayed its known duration and omitted its playback controls. Navigating to it kept the URL-only track playing. |
| Neither | The episode omitted duration and playback controls. Navigating to it kept the URL-only track playing. |

The independent JSON-LD check verified that the audio URL and duration follow their respective API fields. A duration learned from browser metadata stayed in playback state. The local real API returned 209 published records with neither media field. The API-backed list and detail routes both returned HTTP 200. Real-media validation on an authorized production-shaped restore remains pending.

All 12 browser measurements matched the prior baseline across light and dark themes, list and detail, and desktop, tablet and mobile widths. The final run reported zero page exceptions. Screenshots before and after the browser supplied duration were reviewed. The review reused the previously approved Pencil references `iDkzC` and `S0iYm0` for the list, `VkDts` and `Oh9Bv` for detail, and `E53fPU` and `otKVn` for the player. The Pencil MCP transport was closed during this follow-up. [Browser evidence](/Users/regis/.codex/visualizations/2026/12/23/01a2a43f-30b7-7262-b837-7a4149bdb966/episode-catalog/t15-playback).

`pnpm run ci:validation` passed both builds, lint and type checks, 99 web tests and 75 admin tests. Admin lint retained its existing warnings. `pnpm docker:web:smoke` passed on a local source snapshot without secrets.

This evidence closes the local playback subtask only. The integrated UI candidate, repeat checks on an authorized restore, cutover authorization, and deployed backend and web/admin smoke checks remain open. Backend PR #90 remains draft and unmerged. The production migration and Railway deployment remain on hold.

## T15 integrated candidate rehearsal

On 2026-12-24 UTC the local branch `codex/episode-catalog-t15-candidate` pinned UI `de46bcf437661fcc94ac6cf88d8eec4cca99d338` on upstream `ea47b34125d5c0c1d5066207b5b58524b96e1461`. The candidate preserves the version-aware admin and generated API contracts, as well as the shipped public guest links and category keys. Backend PR #90 head `c46f0bace2168351093feed4f704c2ff005bd60e` supplied real API responses. Devstack `126dc697af7c95bf34f2967942e904f50b11fce1` supplied the guarded migration.

- **Restore.** A disposable MySQL 8.0.46 instance received a catalog-only dump of the converted development snapshot. It had 209 published episodes and 32 categories. The source and restored dump matched SHA-256 `23e3ef1fe05949e73c2e97391fb7bb677c755c82b5dfc3641c62be140aac23da`. Guarded schema verification passed before test overrides. The API reported healthy readiness, and an existing numeric ID returned a 301 to a relative canonical slug.
- **Migration rehearsal.** An independent schema restored the already-expanded legacy development catalog with 209 episodes and no populated singular guest credits. It passed guarded backfill twice, nullable playback, versions, guest tables, import twice, cutover and verification. Stable episode and category data matched before and after the phases. Both source snapshots matched post-rehearsal readbacks. Local `defer` and `cutover` elapsed times were 7.49 s and 2.05 s, including transport.
- **Candidate gates.** `pnpm run ci:validation` passed both builds, lint and type checks, 104 web tests and 129 admin tests. Admin lint retained six warnings. Railway configuration checks, six IaC tests, the production web image smoke with a fixture API and the production admin image build passed.

Chromium ran the optimized list and detail pages against the restored .NET API. Test media associations existed only in the disposable database. The two playable cases used the existing local AAC file with byte-range responses. The file decoded to 4,331.776 s in Chromium. This exercised real playback without contacting the production media origin.

| API media fields | Verified behavior |
| --- | --- |
| URL and duration | Play worked. Seek controls and Media Session used the exact API duration of 4,331 s. Keyboard seeking reached both one second and the API endpoint. |
| URL only | Play worked. The switch cleared the previous duration and seek state. The player enabled seeking when the browser reported 4,331.776 s and reached that endpoint. |
| Duration only | The duration remained visible and Play was absent. The active track kept playing through navigation. |
| Neither | The episode omitted its duration and playback controls. The active track kept playing through navigation. |

Structured data matched the independent API fields in all four cases. The browser checks also passed the shipped guest filtering and category links and all 12 list and detail layout measurements with zero horizontal overflow and no page exceptions. The admin browser opened all four cases, preserved stored media on a blank edit, incremented the version and rejected a stale replay with 409. It preserved ordered test guests and blocked creation with either media field missing. The backend rejected all incomplete create combinations and accepted a complete disposable draft. [Browser evidence](/Users/regis/.codex/visualizations/2026/12/23/01a2a43f-30b7-7262-b837-7a4149bdb966/episode-catalog/t15-integrated-rehearsal)

The candidate and local rehearsal subtasks passed. Hosted validation, the target database and media evidence, cutover authorization and production verification remain open. The candidate is local. PR #90 is draft and unmerged, and the production migration and Railway rollout remain on hold.

## T17 Omny playback

Episode 1's numeric link returned 308 to the canonical web detail. The .NET API returned the stored Omny page in `url` with no catalog `audioUrl`. The Omny Consumer API returned published metadata for the matching Café Debug clip, and the detail rendered its existing Play controls. [Omny Consumer API](https://api.omny.fm/docs/consumer-api/index.html)

Chromium verified that Episode 1 made its first media request after Play. The test redirected that request to the existing local AAC fixture and checked decoded duration, pausing, keyboard seeks to the start and end, and continued playback through navigation to the episode list. The test exercised the provider URL and the player with local audio. Live delivery remains a T15 check.

All 100 web tests, web typecheck, targeted lint and the local Docker web smoke passed. Coverage included invalid hosts, a mismatched clip, an unavailable clip, redirects, source priority and redacted log events.

## T17 homepage and catalog playback

On 2026-12-24 UTC, the local backend worktree `codex/public-episode-list-omny` extended reviewed base `c46f0ba`. Its live Swagger export describes nullable `PublicEpisodeItemResponse.url`. The real catalog returned 209 published episodes and the stored Omny page for Episode 1 in a list filtered by Macoratti. Orval regeneration changed only the public list item model. A second run produced identical output.

Chromium rendered the two routes from the local .NET API and selected playback URLs from live Omny clip metadata. The browser requested no media before Play. The check intercepted the selected requests and redirected them to the existing local AAC fixture. Live Omny audio delivery remains a T15 release check.

| Surface | Result |
| --- | --- |
| Homepage featured, Episode 210 | Keyboard Play started the persistent player. The player learned duration from the audio element and supported seeking forward and pause. |
| Homepage recent, Episode 208 | Tap on the existing card control started playback in place. |
| Catalog, Episode 1 | Keyboard Play started playback on the filtered list. The title still opened the canonical detail and playback continued through that navigation. |
| Detail, Episode 1 | Tap on the existing Play control requested the matching clip. |
| Layout | At 1440, 820 and 390 px in both themes, the homepage and catalog retained their card counts, widths and column positions with no horizontal overflow. The featured card kept its 559 px desktop height. Its existing controls add 117 px to the natural height at the two smaller widths. Recent and catalog card heights matched the baseline. |
| Observability | The homepage and list emitted `episode_catalog.read` with operation `omny` and the rendering route’s trace ID. The unfiltered reads reported seven homepage clip lookups and six catalog clip lookups. Tests covered redaction and direct-audio fallback on an unavailable clip. |

All 327 backend unit and HTTP tests, 46 backend integration tests, and 100 web tests passed. Targeted web lint, web and API client typechecks, and the local production image smoke passed. Production migration and Railway deployment remain on hold. PR #90 was open, draft and unmerged at `c46f0ba`.

## T15 updated Omny candidate

On 2026-12-24 UTC, the optimized UI ran at `http://127.0.0.1:3115` from `05c966ecffaec6cbda617fb5921668fc25b8f582` on `de46bcf`. The Release API ran at `https://localhost:7213` from `902b5a0f414c29baadf3d7436e384b95acaf7718` on the reviewed dependency revision `c46f0bace2168351093feed4f704c2ff005bd60e`. The pair used the local development database with 209 published episodes. The earlier restore rehearsal is recorded separately. [Integrated rehearsal](#t15-integrated-candidate-rehearsal)

| Check | Local evidence |
| --- | --- |
| UI and images | `pnpm run ci:validation` passed both builds, lint, typechecks, 105 web tests and 129 admin tests. Admin lint reported six existing warnings. `pnpm ci:iac` passed six tests and the static Railway configuration checks. The production web image smoke and admin image build passed locally. |
| Backend and contract | Strict dependency restore and audit passed. The Release build resolved YamlDotNet 18.1.2. All 327 fast tests and 46 MySQL integration tests passed. The Linux amd64 production image built locally. API readiness returned 200, Swagger described nullable `PublicEpisodeItemResponse.url`, and numeric Episode 1 returned 301 with relative `Location: /api/v1/public/episodes/ep-1-entrevista-macoratti`. |
| Homepage featured, Episode 210 | Keyboard Play selected the exact live Omny clip URL. The player exercised seek and pause. |
| Homepage recent, Episode 208 | Touch Play selected the exact live Omny clip URL from the recent card. |
| Catalog, Episode 1 | Keyboard Play selected the exact live Omny clip URL from the episode list. The same player kept playing through navigation to the episode detail. |
| Direct audio regression | Production web image `491bd67973cd` and an isolated fixture API passed all four nullable-media cases. The player used the 127-second API seek bounds for direct audio with duration and learned 4331.776 seconds from the local fixture for URL-only audio. Duration-only entries retained their duration with Play omitted. Entries with neither field omitted Play. The active track persisted through navigation to a duration-only detail. |
| Responsive layout | Twelve comparisons at 1440, 820 and 390 px in light and dark themes confirmed the same card widths and columns, desktop featured height, and recent and list card heights. There was no horizontal overflow. At 820 and 390 px the featured card was 129 px taller than the `de46bcf` baseline with the controls and avatar. |
| Observability | The optimized pair logged successful Omny lookups for seven of seven homepage entries, six of six unfiltered list entries and one of one Episode 1 search result. Each event carried its rendering route and correlated trace ID with sensitive data redacted. |

Chromium sent no remote media request before Play. The test intercepted each selected request and served the existing local AAC fixture, which decoded to 4331.776 seconds. Omny metadata returned published clips for all three episodes. Separate HEAD requests followed the live redirects to HTTP 200 with `Content-Type: audio/mpeg` and `Accept-Ranges: bytes`. Episodes 210 and 208 started at `pscrb.fm` and reached `ozenfm.mc.tritondigital.com`. Episode 1 started at `prfx.byspotify.com` and reached `omny-us.pdn.tritondigital.com`. All three chains passed through `traffic.omny.fm`. Actual browser playback of the live Omny audio remains open.

The Debugger approved the local architecture and confirmed PR #90 remains open, draft and unmerged at `c46f0ba`. Hosted CI, live audio playback and production acceptance remain open. Production migration and Railway rollout remain on hold.

## T15 player review fixes

On 2026-12-24 UTC the optimized UI ran at `http://127.0.0.1:3117` from `8069ae1f1cbd2eeb24d3eacb2150a724c3c84f10` against the ready local Release API `902b5a0` at `https://localhost:7213`.

| Check | Local evidence |
| --- | --- |
| Playback status and retry | Chromium exercised ready, loading, playing, paused and error states on Episode 208. The initial load issued no media request. After Play, loading feedback stayed visible until playback started and Pause became available. A controlled audio failure exposed an accessible retry. |
| Control order and paused seeking | Mute appeared next to playback speed. Keyboard at 1440 px in dark mode and touch at 390 px in light mode preserved the paused state when seeking Episode 208. |
| Direct audio | The isolated fixture at `http://127.0.0.1:3118` preserved pause when seeking before Play. Play started from 15 seconds, subsequent seeks during playback kept the audio playing, and the player used the exact 127-second API duration. |
| Native events and recovery | A late failure from a cancelled request had no effect and the next Play recovered. A native pause during buffering correctly entered the paused state. The Debugger independently verified midstream failure and retry, isolation from a stale failure after replacing the track, and one `episode_player.playback_failed` diagnostic for the checked failure. |
| Detail layout | Eight comparisons against `5bdecee` (runtime `05c966e`) at 1440, 820, 390 and 320 px in light and dark themes matched the title, player panel and show-notes geometry. The idle player panel measured 180 px at desktop and tablet widths and 206 px at mobile widths. No horizontal overflow occurred. |
| Homepage and catalog | The featured Episode 210, recent Episode 208 and catalog Episode 1 again selected their live Omny clip URLs. Chromium redirected media requests to the existing local AAC fixture and verified playback in the same player across navigation. |

`pnpm run ci:validation` passed both builds, lint, typechecks, 107 web tests and 129 admin tests. Admin lint reported six existing warnings. The first run encountered an intermittent async window teardown in the admin guest-list test. The standalone rerun and the final full gate passed. The production web Docker smoke passed with image `6ab1bb9e2e48` built from the final runtime pin.

The Debugger approved the pinned player code. Hosted CI and live Omny audio decoding remain pending. Backend PR #90 was verified open, draft and unmerged at `c46f0ba`. Production migration and Railway rollout remain on hold.

## T15 detail controls before Play

On 2026-12-24 UTC the optimized UI ran at `http://127.0.0.1:3115` from `67f0a59efd30beab959f9d0f96df9fb918056f65` against the local Release API `902b5a0` at `https://localhost:7213`. This UI follows the [approved episode detail plan](https://chatgpt.com/space/page_7bca13b1d060819185371af82f1178d6).

| Check | Local evidence |
| --- | --- |
| Before Play | Episode 210 showed the disabled progress bar and skip controls at `0:00` with an Omny estimate of about `41:54`. Chromium verified keyboard behavior at 1440 px and touch at 320 px. A direct-audio case displayed the exact catalog duration `2:07`, and a case with no known duration displayed `—:—`. Both kept seek controls disabled. |
| After Play | Chromium used the existing local AAC fixture, whose actual browser duration of 4331.776 seconds replaced the estimate and displayed as `1:12:11`. Seek controls became active, and seeking while paused preserved the paused state. |
| Media and provider requests | Before Play the audio element had no `src` and Chromium made zero media requests and transferred zero media bytes. The estimate came from the Omny clip JSON already used for playback resolution, with no extra provider query. |
| Homepage and list regression | On the same pin, featured Episode 210, recent Episode 208 and list Episode 1 selected their live Omny clip URLs. The browser played the workspace AAC fixture through intercepted media requests. |
| Layout | Eight comparisons at 1440, 820, 390 and 320 px in light and dark themes matched the baseline detail geometry for Episode 210 with zero horizontal overflow. |
| Compressed HTML | With `Accept-Encoding: gzip`, the Episode 210 response measured 28,859 bytes on local baseline `1349305` and 29,333 bytes on the current candidate, a 474-byte increase across three requests per candidate. |

The Debugger approved the pinned UI. `pnpm run ci:validation` passed both builds, lint, typechecks, 107 web tests and 129 admin tests. Admin lint reported six existing warnings. The production web Docker smoke passed with image `b746511a9671`.

Hosted CI and live Omny audio decoding remain pending. The local browser checks used the workspace AAC fixture. The backend pin remains `902b5a0`, and PR #90 remains draft and unmerged. Production migration and Railway rollout remain on hold.

## T15 Episode 210 live delivery recheck

On 2026-12-24 UTC, the preview on port 3115 used UI `67f0a59` and healthy local API `902b5a0`. The API returned Episode 210 and its stored Omny URL. Omny returned the matching published clip and an estimated duration of 2514.516 seconds.

- Live HEAD requests followed redirects from `pscrb.fm` through `prefix-v4.pscrb.fm` and `traffic.omny.fm` to `ozenfm.mc.tritondigital.com`. The endpoint returned HTTP 200, `Content-Type: audio/mpeg` and `Accept-Ranges: bytes`. A HEAD request with `Range: bytes=0-0` returned HTTP 206 and `Content-Range: bytes 0-0/40268605`. Both probes retrieved headers only.
- Chromium at 1440 and 320 px selected the exact URL returned by the live clip metadata on Play. Before Play it made zero media requests and kept transport controls disabled. The browser test redirected the selected request to the workspace AAC fixture and verified the transition to browser duration and seeking while paused.
- Actual Omny playback at the [Episode 210 preview](http://127.0.0.1:3115/episodes/ep-210-produto-alem-das-features-o-que-todo-dev-precisa-entender-com-erika-oliveira) awaits a listener-started check. Confirm that audio is audible, the clock advances, and pause and seek respond. Live decoding and hosted release validation remain open.

PR #90 readback confirmed draft, open and unmerged at `c46f0ba`. The production migration and Railway rollout remain on hold.

### Listener-started playback on the homepage

The listener used the development homepage on port 3000. Browser inspection matched the loaded source to the published Omny clip for Episode 210. The native audio reported a played range from 0 to 2.771784 seconds, a duration of 2514.546939 seconds and no media error. The audio was paused at inspection. This confirms live decoding on the homepage after a listener action.

The featured timer showed `0:00` and its progress bar and the persistent player were absent at that inspection. A fresh isolated Chromium test with the workspace AAC fixture kept the featured position, progress slider and persistent player visible after pause on both the development homepage and the pin on port 3115. The live observation confirms playback. Visual synchronization in that live session and the separate detail and episode-list checks remain open.

## T15 featured player synchronization

On 2026-12-24 UTC the optimized preview at `http://127.0.0.1:3115` ran UI `b57869d043975ae197d4e4b24d420ebe0f16cad9` against the local Release API `902b5a0` at `https://localhost:7213`.

| Check | Local evidence |
| --- | --- |
| Fast Refresh reproduction | On baseline UI `67f0a59`, the isolated development browser kept the same paused native audio element at 1.41689 seconds when Fast Refresh replaced the player store. The featured slider and persistent player disappeared as the shared state reset. |
| Fast Refresh recovery | A document-scoped development store now survives refresh. The provider synchronizes native time on pause and applies each seek once per mounted audio element. With the fix, the featured slider and native position matched at 1.343442 seconds after a store refresh and 1.346632 seconds after a provider refresh. The persistent player stayed visible, and playback resumed from the featured Play control after the store refresh. |
| Before Play | Episode 210 showed a stationary progress bar at `0:00` with an estimate of `41:54`, disabled skip controls and centered Play. Chromium verified keyboard at 1440 px and touch at 390 and 320 px. It made zero media requests before Play. |
| Pause, seek and resume | The optimized browser selected the live Omny clip metadata and played the workspace AAC fixture through an intercepted request. The featured slider matched native time at about 2.3 seconds on pause. Seeking preserved pause and the listener could resume from the new position. The detail controls before Play passed their regression check. |
| Layout | Twelve comparisons across the homepage and episode list at 1440, 820 and 390 px in both themes passed. The featured card kept its mobile height, and the 320 px check showed no horizontal overflow. The review inspected Pencil nodes `RXOIr` and `XEbWn`. |

The Debugger approved the exact UI pin. `pnpm run ci:validation` passed both builds, lint, typechecks, 107 web tests and 129 admin tests. Admin lint reported six existing warnings. The production web Docker smoke passed with image `03c9d586d0e6`.

The earlier listener-started observation remains evidence of live Omny decoding on the development homepage. The check on the exact homepage pin is recorded below. Live playback on detail and list and hosted CI remain pending. Backend PR #90 readback confirmed draft, open and unmerged at `c46f0ba`. Production migration and Railway rollout remain on hold.

### Episode 210 live pause and resume on the homepage

On 2026-12-26 UTC the listener tested the optimized homepage on port 3115 with UI `b57869d` and local API `902b5a0`. The browser used the published Episode 210 Omny clip through `pscrb.fm`, with a native duration of 2514.546939 seconds and no media error in either capture.

| Check | Evidence |
| --- | --- |
| First pause | Two browser reads showed the native position stable at 13.115911 seconds. The featured and persistent sliders matched that position and the featured slider remained enabled. The native played range was 0–13.115911 seconds. |
| Resume | The listener confirmed that playback resumed at `0:13` and reported pausing again. |
| Later paused position | The browser showed one paused audio element at 2038.682778 seconds (`33:58`). The featured and persistent sliders both matched it. The native played ranges were disjoint, so this capture verifies the later paused state. The immediate resume position comes from the listener’s confirmation. |

The assisted homepage check passed. Hosted CI and live playback on episode detail and list remain open. PR #90 was open, draft and unmerged at `c46f0ba`. Production migration and Railway rollout remain on hold.

### Featured title opens episode detail

On 2026-12-26 UTC, UI `4211d5e` linked the featured episode title to its canonical detail route. Chromium on desktop and mobile opened Episode 210 by keyboard and touch from both the development and optimized builds, with zero media requests during navigation before Play. After pausing a local audio fixture on the homepage, opening the title kept the same audio element paused at the same position on detail. The Play control remained on the homepage when activated.

`pnpm run ci:validation` passed both builds, lint, typechecks, 107 web tests and 129 admin tests. The production web Docker smoke passed with image `5f76ecccf2c7`.

### Featured cover opens episode detail

On 2026-12-26 UTC, UI `faa01e2` linked the featured cover to the same canonical detail as the title. Chromium opened Episode 210 by desktop click, mobile tap and keyboard in both local builds. The card, artwork, title and Play control kept their dimensions and relative positions at 1440 and 390 pixels. Opening the cover before Play issued zero media requests. Play started a local audio fixture on the homepage. After pause, opening the cover preserved the same paused audio element and its exact position.

`pnpm run ci:validation` passed both builds, lint, typechecks, 107 web tests and 129 admin tests. The production web Docker smoke passed with image `85b217d714d2`.

## T15 live Omny playback on detail and list

On 2026-12-26 UTC the optimized local web build at `faa01e2` used the local Release API at `902b5a0`. Fresh Chromium sessions opened Episode 210 from the public catalog on each route. Both waited for Play before requesting any media and decoded the matching Omny clip `090d5e43-b2ad-467f-a17a-b4af015a88b1` directly from the live MP3 response. The CDN returned HTTP 206 with `Content-Type: audio/mpeg`. Chromium reported 37,198 decoded audio bytes by 2.01 seconds on each route and a browser duration of 2514.546939 seconds (`41:54`).

| Surface | Browser evidence |
| --- | --- |
| Episode detail at 1440 px | Pressing Enter on Play started the audio. The progress control was disabled before Play and used the measured duration after playback started. Pause held at 2.043 seconds. Advancing 15 seconds while paused moved to 17.043 seconds and kept the player paused. Resume advanced from that new position. |
| Episode list at 390 px | Tapping Play on Episode 210 started the persistent player on the list. Pause held at 2.043 seconds and the progress bar matched the browser position. Resume advanced from that position. Opening detail preserved the same audio element and playback continued. |

Both local playback checks passed with no browser media errors. Hosted candidate checks and production acceptance remain open. PR #90 was verified open, draft and unmerged at `c46f0ba`. Production migration and Railway rollout remain on hold.

## T15 featured guest profile

On 2026-12-26 UTC, UI `d0ea1cc` with the local API at `902b5a0` showed “com Reginaldo” and “Developer · Builders” on the Episode 210 homepage card in Chromium at 390 and 1440 pixels. The avatar fallback and the existing cover, title and Play controls remained usable inside the card.

An isolated local API check verified both fields, each field independently, both missing, a mismatched guest ID, a 503, no guest and multiple guests. A single credited guest triggered one additional read on the homepage trace. With no guest or multiple guests the homepage used the list response alone. A 503 kept the name visible and logged a degraded `featured_guest` event on the same trace.

Local CI passed both builds, lint, typechecks, 107 web tests and 129 admin tests. The production web image smoke passed at `88d24981ff12`. Live Omny detail and list playback also passed again on this UI pin.

## T15 hosted UI validation

On 2026-12-26 UTC, the fork-only draft PR ran Validation Gates for UI candidate `d0ea1cc817a11a93c229f816eac1c9b891339245`. Actions checked out the synthetic PR commit `3a5c3815953a90451195964b32bdd3e6bf294c33`. Its Git tree `168e270aa6171d8bc0bd89375c40d400fda19178` matched the candidate's Git tree. [Fork draft PR](https://github.com/RegisBarros/cafedebug-ui/pull/8)

| Attempt | Result |
| --- | --- |
| 1 | The 129 admin tests passed their assertions, then the test runner marked the guest-list test file failed. An asynchronous callback ran after test teardown in `apps/admin/tests/guest-list.test.mjs:127` and raised `ReferenceError: window is not defined`. The candidate's admin tree and dependencies match its parent. [First attempt](https://github.com/RegisBarros/cafedebug-ui/actions/runs/52010927213/attempts/1) |
| 2 | Passed on the same Git tree. Workflow lint, six static Railway checks, both builds, 107 web tests, 129 admin tests, lint, type checks, the web production-image smoke with an isolated HTTP fixture, and the admin production-image build all passed. [Passing attempt](https://github.com/RegisBarros/cafedebug-ui/actions/runs/52010927213/attempts/2) |

The hosted UI check is complete. At this handoff, hosted CI for backend candidate `902b5a0`, hosted validation against the real catalog API and playback, target backup and recovery evidence, workload timings, and episode-specific media and guest evidence were open. Backend PR #90 was verified open, draft and unmerged at `c46f0ba`, the revision with passing CI for the dependency fix. The production migration and Railway rollout remain on hold pending a separate cutover decision. [Backend PR #90](https://github.com/JessicaNathany/cafedebug-backend.api/pull/90) · [Backend fix CI](https://github.com/JessicaNathany/cafedebug-backend.api/actions/runs/51466351457)

## T15 hosted backend validation

On 2026-12-26 UTC, the first hosted CI run for backend candidate `902b5a0f414c29baadf3d7436e384b95acaf7718` passed. Commit `356e7ea98eb47eebfbe39b34c40aafb0ef1ac162` triggered CI on the fork's `validation/t15-902b5a0-ci` branch. Before the build, the runner checked out the exact candidate commit and verified Git tree `088ad0aa3e494699584f932bf939f719a8587632`. The branch ran only CI. [Hosted backend CI](https://github.com/RegisBarros/cafedebug-backend.api/actions/runs/52012234998)

Build & Test passed NuGet restore and audit, the Release build, 327 fast tests, and 46 MySQL integration tests. Both suites reported zero failures and zero skips. The run generated its CI summary and uploaded all three reports. [Test results](https://github.com/RegisBarros/cafedebug-backend.api/actions/runs/52012234998/artifacts/17937350944) · [Coverage results](https://github.com/RegisBarros/cafedebug-backend.api/actions/runs/52012234998/artifacts/17937127539) · [Code-quality results](https://github.com/RegisBarros/cafedebug-backend.api/actions/runs/52012234998/artifacts/17936639840)

The hosted backend CI check is complete. Upstream PR #90 remains open, draft and unmerged at `c46f0ba`. Its recorded CI covers the YamlDotNet fix at that revision. At this handoff, separate approval of the combined backend candidate, hosted validation against the real catalog API and playback, target database evidence, production acceptance and cutover approval were open. The production migration and Railway rollout remain on hold. [Backend PR #90](https://github.com/JessicaNathany/cafedebug-backend.api/pull/90) · [Upstream dependency-fix CI](https://github.com/JessicaNathany/cafedebug-backend.api/actions/runs/51466351457)

## T15 hosted integrated catalog and playback

On 2026-12-26 UTC, the passing GitHub Actions run checked out UI `d0ea1cc817a11a93c229f816eac1c9b891339245` at tree `168e270aa6171d8bc0bd89375c40d400fda19178` and backend `902b5a0f414c29baadf3d7436e384b95acaf7718` at tree `088ad0aa3e494699584f932bf939f719a8587632`. The harness ran from fork branch `validation/t15-hosted-catalog` at `b9d05ad1c03cab3c4fd049774b1e7f0749303b7e`. The optimized UI and .NET Release API ran on loopback inside an ephemeral GitHub-hosted Ubuntu runner with disposable MySQL 8.0.46. The test catalog contained public Episode 210 metadata and one active test banner. The environment had no permanent staging URL. [Passing run](https://github.com/RegisBarros/cafedebug-ui/actions/runs/52013488061)

The API reported Healthy readiness and returned HTTP 200 for the list and canonical detail with the same Episode 210 slug and stored Omny URL. The homepage showed the guest job title and company. Legacy API and web routes returned HTTP 301 and 308 respectively.

Chromium decoded the live Omny MP3 clip `090d5e43-b2ad-467f-a17a-b4af015a88b1` on all three pages. The CDN returned HTTP 206 with `audio/mpeg`. Evidence recorded 37,198 decoded bytes and a browser duration of 2514.546939 seconds. All pages made zero media requests before Play.

| Page | Browser check |
| --- | --- |
| Home, 1440 px | Started the clip, paused at about 2.05 seconds, and resumed from that position. |
| List, 390 px | Started the clip, paused at about 2.05 seconds, and resumed. Opening detail kept the same audio element and playback continued. |
| Detail, 1440 px | Started the clip and paused at 2.043 seconds. Seeking 15 seconds ahead kept playback paused at 17.043 seconds. Resume advanced from that position. |

Runner teardown passed. The artifact contains candidate and playback evidence plus sanitized catalog telemetry with expected success and redirect outcomes. It contains no media recordings or production data. [Sanitized evidence](https://github.com/RegisBarros/cafedebug-ui/actions/runs/52013488061/artifacts/17937811884)

The earlier run timed out waiting for the homepage Play control because its test catalog lacked an active banner. The passing rerun added a test-only banner and kept the same application commits. [Earlier run](https://github.com/RegisBarros/cafedebug-ui/actions/runs/52013167073)

The hosted integration check is complete. Separate approval of the combined backend revision, target backup and recovery evidence, workload timings, the reviewed per-episode guest and media dataset, cutover approval, and production acceptance remain open. PR #90 was verified open, draft and unmerged at `c46f0ba` after the run. The production migration and Railway rollout remain on hold. [Backend PR #90](https://github.com/JessicaNathany/cafedebug-backend.api/pull/90)

## T15 disposable cutover and recovery rehearsal

On 2026-12-26 UTC, the exact UI `d0ea1cc817a11a93c229f816eac1c9b891339245` and backend `902b5a0f414c29baadf3d7436e384b95acaf7718` were exercised against migrated and recovered schemas on isolated MySQL 8.0.46. The run used devstack `126dc697af7c95bf34f2967942e904f50b11fce1`. It copied only Banner, Category, Episode and TeamMember from a read-only local legacy catalog with 209 published episodes, 32 categories and three banners. Exact dump hashes before and after confirmed the source was unchanged. Preflight confirmed the existing expansion, so the run resumed with backfill. [Pinned migration runbook](https://github.com/JessicaNathany/local-devstack/blob/126dc697af7c95bf34f2967942e904f50b11fce1/database/mysql/cafedebugdb/migrations/production/README.md)

A synthetic guest credit was added only to the clone before freezing writes. The 849,800-byte frozen backup had SHA-256 `8b8f85b200bfe4f6e18985acfe32beb95aca9c10530b63521e7d18ca3b8476ea`. Restoring it into a separate schema produced a byte-identical dump. Both backfill passes and both guest import passes matched. The nullable-media defer phase, episode versions, guest tables and protected map, cutover and final verification passed. The guards rejected a wrong server UUID and an attempt without reader drain and map export confirmation. Both direct playback fields remained nullable across all 209 episodes.

Recovery restored the frozen backup into a separate schema, reapplied the conversion and reconciled a controlled later edit. The recovered episode retained the new guest profile, both credits in order, version 2, view and like counters, and the updated timestamp. All six recovered catalog table dumps matched the preserved post-edit snapshot byte-for-byte.

| Local measurement | Elapsed |
| --- | ---: |
| Frozen backup | 0.0446 s |
| Backup verification restore | 0.3465 s |
| Guarded migration including preflight and validation | 2.6722 s |
| Defer batch | 0.3860 s |
| Cutover batch | 0.3399 s |
| Cutover server ALTER statement | 0.280589 s |
| Post-cutover verification | 0.0340 s |
| Frozen restore during recovery | 0.4142 s |
| Recovery including reconversion, edit replay and comparison | 3.2452 s |

Writers were idle during the ALTER measurement. Measure write blocking, FULLTEXT rebuild and recovery against the target workload before setting the production window.

The exact app pair passed readiness, public list and detail, and legacy ID 209 redirect on both schemas. The API returned 301 and the UI returned 308. The authenticated admin read returned 200 and the unauthenticated read returned 401. The migrated read showed version 1 and one guest. The recovered read showed version 2 and both guests in order. Chromium played live Omny for Episode 210 on home, list and detail on both schemas. It reported a duration of 41:54 and verified pause, resume, seeking and playback continuity from list to detail. Local API and web startup measured 1.191 s and 0.529 s on the migrated copy, and 1.192 s and 0.528 s on the recovered copy. The browser and catalog checks ran in parallel and took 26.795 s and 23.316 s respectively.

The temporary apps and MySQL container were removed. Backup, schema and recovery artifacts remain protected outside Git. Architect Guardian approved the disposable rehearsal. Production target backup and recovery evidence, workload timings and traffic controls, the reviewed per-episode guest and media dataset, approval of the combined backend revision, production cutover and deployed acceptance remain pending. PR #90 is open, draft and unmerged at `c46f0ba`. Production migration and Railway rollout remain on hold. [Production rollout decision](production-rollout-plan.md#preparation-and-cutover-approval) · [Backend PR #90](https://github.com/JessicaNathany/cafedebug-backend.api/pull/90)

## T15 upstream CI and pull request review

On 2026-12-27 UTC, Architect Guardian reviewed UI PR #34 at `492db620590c7927efc63fb7af0a3f9d970a8d74` and backend PR #91 at `902b5a0f414c29baadf3d7436e384b95acaf7718`. Both upstream checks passed. GitHub records no approval on either PR. PRs #34, #91 and #90 are open for review and unmerged. [UI PR #34](https://github.com/JessicaNathany/cafedebug-ui/pull/34) · [Backend PR #91](https://github.com/JessicaNathany/cafedebug-backend.api/pull/91) · [Backend PR #90](https://github.com/JessicaNathany/cafedebug-backend.api/pull/90)

**Backend #91 passed technical review.** The checkout `0eb2035f15af1d0f24acabf8d65407be9ec11b2c` had tree `088ad0aa3e494699584f932bf939f719a8587632` and matched the reviewed revision. All 327 fast tests and 46 MySQL tests passed with no failures or skips. The combined revision includes the YamlDotNet change and adds nullable `url` to the public list. [Backend upstream CI](https://github.com/JessicaNathany/cafedebug-backend.api/actions/runs/52015412501)

**UI #34 passed CI.** The earlier upstream run at `1145bc0` failed after the admin guest-list test teardown with `ReferenceError: window is not defined`. GitHub required upstream admin rights to rerun it. Commit `492db62` changes only that admin test. The next upstream run checked out `877b12c20cacf40ed77025c31b61b29b73fadd0a`, whose tree `37755baaa2631949dfbb2dbba6b2a5d0c8bd1529` matched the reviewed revision. All 107 web tests, 129 admin tests, six static IaC tests, the web image smoke and the admin image build passed. The focused guest-list test passed eight local runs. [Earlier UI CI](https://github.com/JessicaNathany/cafedebug-ui/actions/runs/52015838392) · [Passing UI upstream CI](https://github.com/JessicaNathany/cafedebug-ui/actions/runs/52017615228)

Fresh Pencil references covered the list (`iDkzC`, `S0iYm0`) and detail (`VkDts`, `Oh9Bv`). Chromium checked both pages at 1440, 768 and 390 pixels in both themes using the standalone runtime at `1145bc0`, whose product code matches `492db62` and `d0ea1cc`. Grid columns were 3, 2 and 1. Keyboard focus worked, with no horizontal overflow, page errors or media requests before Play. Live Episode 210 paused at about 2.043 seconds on detail and resumed from that position on home.

**UI #34 requires changes for AC-06 (P2).** A browser fixture for Episode 210 set `durationSeconds` to 127 and both `url` and `audioUrl` to `null`. List and detail displayed the known duration. All three surfaces correctly omitted Play. The homepage featured episode omitted duration because its metadata has no duration field and its playback block requires a track. Show duration independently of playback in the existing featured metadata, then verify the duration-only and both-fields-missing cases. The independent review passed AC-01–AC-05 and AC-07–AC-09. [Featured metadata](https://github.com/RegisBarros/cafedebug-ui/blob/492db620590c7927efc63fb7af0a3f9d970a8d74/apps/web/src/features/episodes/components/hero-player.tsx#L61-L65) · [Playback render condition](https://github.com/RegisBarros/cafedebug-ui/blob/492db620590c7927efc63fb7af0a3f9d970a8d74/apps/web/src/features/episodes/components/hero-player.tsx#L112)

T15 remains open. Production target backup, restore and recovery evidence, the reviewed guest and media dataset, workload timings, cutover approval and deployed acceptance are pending. Production migration and Railway rollout remain on hold. [Rollout decision](production-rollout-plan.md#preparation-and-cutover-approval)

## T15 AC-06 featured episode duration

UI PR #34 fixes the featured episode at code revision `c613c8464024db4e91dd48dfb6bb5474570c2d8c`. For a current catalog episode with known duration and no playable source, the existing episode and date row now shows the duration rounded up to minutes. The row omits both the duration and its separator when no duration is known. The playable and legacy cards retain their existing behavior. [Original AC-06 finding](#t15-upstream-ci-and-pull-request-review)

Chromium compared 18 before-and-after geometry pairs across duration-only, no-media and live Omny states at 1440, 768 and 390 pixels in both themes. The card, artwork, metadata row, title and guest kept the same geometry with no horizontal overflow or page errors. The comparison used the Homepage Beta Pencil frames `b3Kzt` and `F0E1s` as references.

| Case | Browser result |
| --- | --- |
| Duration only | The 127-second fixture displayed `3 min` in the metadata row. Play and the playback controls were absent. |
| No media | Duration, its separator and playback controls were absent. |
| Live Omny | Episode 210 showed the existing player with a duration of 41:54. It paused at about 2.048 seconds and resumed past 2.596 seconds. |

The pages made no media requests before Play. Local validation passed 107 web tests and 129 admin tests. Admin lint reported six warnings. The production-image smoke passed and now asserts the featured duration of `3 min` and the absence of Play for the duration-only fixture.

Architect Guardian approved the scoped AC-06 correction. PRs #34, #91 and #90 remain unmerged. Production migration and Railway rollout remain on hold. [PR #34 checks](https://github.com/JessicaNathany/cafedebug-ui/pull/34/checks)
