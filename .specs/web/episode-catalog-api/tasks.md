# Episode catalog implementation checklist

This is the only execution plan. See [validation](validation.md) for execution evidence. Paths prefixed with `E/` resolve to `apps/web/src/features/episodes/`, `W/` to `apps/web/`, and `C/` to `packages/api-client/`. Record evidence in this folder’s `validation.md` and update [workflow state](workflow-state.md) at handoff.

Keep `app/` routing-only. Use the public client only through the feature server adapter. Keep mock services isolated, reuse existing player hooks and preserve semantic tokens. No new client fetches or API routes.

## 1. Foundation · Frontend Blacksmith

- [x] **T01 · AC-01, AC-08** Capture the current page matrix from [design](design.md) using `web-design-reviewer`. Save reference screenshots and deterministic API-shaped responses under `W/tests/fixtures/episode-catalog/`. Separate supported content from fixture-only regions.
- [x] **T02 · AC-01** Refresh the two public episode operations and their referenced schemas in `.specs/admin/backend-openspec-api.json` from the reviewed export. Run `pnpm --filter @cafedebug/api-client run generate`. Confirm existing admin operations and generated admin clients are identical. The versioned admin update remains part of its own feature.
- [x] **T03 · AC-01, AC-04** Update `C/src/public/resources/episodes.resource.ts` to use generated list parameters and string identifiers, retaining options, status and headers. Add `@cafedebug/api-client` to `W/package.json`, update `pnpm-lock.yaml` and include `/packages/api-client/**` in the web watch patterns in `.railway/railway.ts` with a check in `infra/scripts/check-railway-config.mjs`. No deployment.

**Gate** · A second generation produces identical files. `pnpm --filter @cafedebug/api-client run typecheck`, `pnpm run ci:admin:validate` and `pnpm run ci:iac` pass. Inspect URL serialization, manual 301 handling and the admin version contract with targeted tests.

## 2. Data model and server reads · Frontend Blacksmith

- [x] **T04 · AC-02, AC-03, AC-05, AC-06** Implement validation and pure model mapping in `E/{episode-list-query,schemas,types,mappers}.ts`. Keep legacy composition types isolated. Test missing fields, ordered and duplicate guests, exact playback seconds, invalid dates, duplicate slugs and inconsistent totals in `W/tests/episode-catalog.test.mjs`.
- [x] **T05 · AC-05, AC-07** Add `E/server/sanitize-show-notes.ts` and URL rules in `E/schemas.ts`. Review `W/next.config.ts` against allowed image origins. Test hostile HTML, unsafe links, unsupported image hosts and empty sanitized content.
- [x] **T06 · AC-01, AC-03, AC-09** Add `W/src/lib/public-api.ts`, `E/server/public-catalog.ts` and `E/server/catalog-telemetry.ts`. Implement deadlines, status discrimination and one redacted event per actual call. Exercise the resource with controlled HTTP responses in `W/tests/episode-public-api.test.mjs`.

**Gate** · Adapter tests prove server-only anonymous calls, distinct empty/404/failure outcomes, bounded deadlines and no fixture fallback. Existing routes still compile.

## 3. Route and component integration · Frontend Blacksmith

- [x] **T07 · AC-01–AC-03, AC-05** Connect `E/server/{get-episode-list.ts,episodes-list-route.tsx}`. Update `E/components/{episodes-list-page,episode-card}.tsx` to replace the fixed 140 count and use API totals, optional metadata and ordered credits. Keep filter and pagination markup.
- [x] **T08 · AC-03–AC-05** Connect `E/server/{get-episode.ts,episode-detail-route.tsx}` and `W/src/app/(beta)/episodes/[slug]/page.tsx`. Remove static fixture params. Share one lookup with metadata, guard legacy redirects and isolate related failures. Keep document loads usable with JavaScript disabled and verify numeric redirects before headers flush. Condition `E/components/{episode-detail-page,episode-hero,episode-hero-actions,episode-breadcrumb,episode-guest-card,episode-related,show-notes}.tsx` on real content.
- [x] **T09 · AC-04–AC-06** Guard `E/components/{play-button,hero-player}.tsx`, `W/src/features/player/full-player.tsx` and `W/src/features/player/{types,media-session}.ts`. Align `E/server/list-homepage-episodes.ts` with canonical card and playback objects. Update summary props in `W/src/features/{banners/components/banner-carousel,homepage/components/recent-episodes}.tsx`. Exercise `play-featured` and recent links, preserving the inactive homepage.
- [x] **T10 · AC-07** Update `W/src/lib/seo/metadata.ts`, `E/structured-data.ts` and both route serializers. Implement runtime pagination in `E/server/list-sitemap-episodes.ts` and delegate from `W/src/app/sitemap.ts`.

**Gate** · No route or component performs fetches. No production catalog path reads fixtures. Test `W/tests/{episodes-routes-source,episode-card-source,homepage-beta-source,structured-data,player-controls}.test.mjs` against the new behavior, retaining coverage of preserved consumers.

## 4. Validation · The Debugger

- [x] **T11 · AC-01–AC-04** Run controlled HTTP and browser checks with 13 records. Verify 6/6/1 pages, sorting both ways, accented search, literal `%`, exact category, JavaScript-off navigation, back/forward, live counts, valid zero and out-of-range. Check `?q=%20café%20&categoria=BACKEND&ordenar=recentes&pagina=01` redirects to `?q=caf%C3%A9&categoria=backend` before fetching. Exercise 100/101 characters, repeats, unknown filters, zero, decimals, overflow and invalid slugs. Confirm a real API slug different from the title links correctly.
- [x] **T12 · AC-03–AC-07** Simulate slow reads, 400/404/429/500, invalid JSON, invalid core data, deadlines and recovery on retry. Check numeric redirect, rejected external Location, one shared detail read, optional related failure, no self-links, absent fields, multiple guests, one persistent audio owner and exact seek bounds. Assert Share uses the canonical web URL, Save toggles locally, the breadcrumb returns to the list and opening a detail without audio leaves the current track playing. Parse HTML metadata and JSON-LD including a literal `</script>` payload. Check a 51-episode sitemap, deduplication and second-page failure.
- [x] **T13 · AC-05, AC-06, AC-08** Use `web-design-reviewer` then `webapp-testing` on both routes at all six viewport/theme combinations. Compare to T01 with matched, partial and long content. Inspect loading/empty/error/not-found, keyboard focus, reduced motion, 200% zoom, horizontal overflow, guest clipping, screen-reader labels and touch play. Attach screenshots and explain every difference.
- [x] **T14 · AC-09** Capture success, empty, not-found, redirect, degraded, timeout and invalid-payload events. Verify traceparent propagation and local rejection without an API call. Assert correlation, severity, exact counts, latency distribution and absence of injected query, guest, header and body sentinels. Show an error-rate and p95 calculation by operation.
- [ ] **T15 · AC-01–AC-09** Validate the application, the required production image smoke and the deployed backend contract.
  - [x] Run `pnpm run ci:validation` and exercise both routes against a compatible non-production API. Record category keys, image origins, sparse data and any playback evidence.
  - [x] Run `pnpm docker:web:smoke` with a compatible HTTP fixture on a dedicated Docker network. Require the shipping image to serve the list, canonical detail, legacy redirect, missing detail, sitemap, health and robots. Keep the fixture out of the running production service.
  - [x] Record the owner approval of backend PR #90's fix and prepare the [production rollout plan](production-rollout-plan.md). The PR remains draft pending the separate cutover decision.
  - [x] Bring the shared web player in line with the nullable media contract. Verify both fields present, URL only, duration only and neither on the episode list and detail in the local browser. Check browser duration, exact seek bounds, track changes and persistent playback across navigation. See [local playback evidence](validation.md#t15-local-partial-media-verification).
  - [x] Pin the integrated UI candidate with the version-aware admin changes from UI PR #32. Run the local application and container gates and repeat the four media cases on a production-shaped development restore. Verify real playback and the version-aware admin editor. See [candidate and rehearsal evidence](validation.md#t15-integrated-candidate-rehearsal).
  - [ ] Record hosted validation for the candidate. Confirm the target backup, recovery rehearsal, workload timings, and episode-specific media and guest evidence in the [rollout plan](production-rollout-plan.md) before requesting cutover approval.
  - [x] Pin the updated UI and backend candidates with the nullable list `url` field. Verify both pages against the paired local builds, including live clip selection, delivery headers and existing player behavior with the local audio fixture. [Updated candidate evidence](validation.md#t15-updated-omny-candidate)
  - [x] Fix the four player review findings. Separate playback request, loading, playing, paused and failure states. Enable retry, preserve paused seeking, and group mute with speed. Verify controlled failure and recovery, keyboard and touch, and layout on Episode 208 and a direct-audio fixture. Run the local gates on the updated UI pin. [Player review evidence](validation.md#t15-player-review-fixes)
  - [ ] Confirm actual live Omny playback from the homepage and episode list during release acceptance.
  - [x] Show the progress bar and transport controls before Play on episode detail. Keep them disabled until playback has started and a valid seek duration is available. Verify valid and missing estimates, direct audio, paused seeking, zero media requests before Play, and the preserved desktop and mobile layout. [Detail controls evidence](validation.md#t15-detail-controls-before-play)
  - [ ] Verify production migration evidence and confirm the active Railway backend passes readiness and the catalog contract. Check list slugs and ordered guest fields, detail by slug, and a published numeric ID returning 301 with a relative canonical Location. Run the coordinated production web and admin smoke after the approved cutover and deployment.

**Gate** · Reject unexplained layout changes, unsupported contract assumptions, stale generated files, sensitive logs or missing evidence. Return failures to the earliest affected phase.

## 5. Documentation and review

- [x] **T16 · AC-01–AC-09** Documentation Monk uses `documentation-writer` to align `README.md`, `.specs/README.md` and this package’s `validation.md` with delivered behavior, regeneration, runtime settings, observability and rollback. Architect Guardian verifies all evidence, architecture and handoff decisions in `workflow-state.md` before final acceptance.

## 6. Follow-up playback source

- [x] **T17 · AC-06, AC-09** Resolve a published Café Debug clip from the public detail DTO’s `url` and play it in the existing player on the episode detail page. Verify Episode 1 lookup, user-initiated playback, pause, seeking, playback across routes, and redacted failure handling. The local check uses actual catalog and Omny metadata and a local audio fixture for player behavior. The live media delivery check stays under T15. [Episode 1 verification](validation.md#t17-omny-playback)
- [x] **T17 follow-up · AC-01, AC-06, AC-08, AC-09** Expose nullable `Episode.Url` in the public list DTO and regenerate the Orval summary. Resolve Omny playback for the homepage’s featured and recent episodes and the current catalog page. Reuse the existing Play controls, preserve card links and layout, and correlate bounded metadata lookups to the rendering route. Both surfaces passed against the compatible local API. The updated backend contract and web revision are required inputs for T15. [Homepage and catalog verification](validation.md#t17-homepage-and-catalog-playback)
