# Episode catalog API workflow

| Field | Value |
| --- | --- |
| Change class | Non-trivial public web integration with shared API client and visual regression checks |
| Current phase | T15 hosted UI validation passed · 2026-12-26 UTC |
| Status | UI `d0ea1cc` passed the hosted fork workflow on its second attempt. Local checks with backend `902b5a0` verified the featured guest's job title and company and live Omny playback for Episode 210 on detail and list. The listener previously confirmed homepage playback resumed at `0:13` on UI `b57869d`. Hosted backend CI, hosted real API and playback checks, target evidence, and production acceptance remain open. Production migration and Railway rollout are on hold. PR #90 remains draft and unmerged. |
| Owner | Architect Guardian |
| Selected skills | `spec`, `draft-tech-spec`, Pencil (`pen-dev`), `playwright` for discovery. `web-design-reviewer`, `webapp-testing` and `documentation-writer` for delivery. |
| Execution plan | [tasks.md](tasks.md) |

## Discovery decisions

- The user approved building the specification with preserved layouts, optional content, real API validation and observability. Release remains a separate step.
- The [implemented mock pages](../episode-list-and-detail/spec.md) establish the interface. The [design](design.md) records the UI and backend revisions, Pencil frames, Orval compatibility findings and proposed data policies.
- The web contact workflow record supplies the format. This checkout lacks a separate workflow template, registry and `.github/WORKFLOW.md`. Governance follows `AGENTS.md`, `.specs/README.md`, the agent definitions and repository skills.

## Handoff record

| Phase | Owner | Output | Risks and decision |
| --- | --- | --- | --- |
| Discovery | Architect Guardian | Public route, client and backend review | Approved for specification. The existing mock specification alone cannot authorize integration. |
| Specification | Spec Writer | [spec.md](spec.md), [design.md](design.md), [tasks.md](tasks.md), this record | Approved by Architect Guardian. Reconcile versioned admin calls before regeneration. Validate the deployed contract, category mapping and media origins before release. |
| Baseline | Architect Guardian | [validation.md](validation.md) | Recorded the mock pages, focused backend tests and isolated Orval run. Preserve the measured page widths. |
| Planning | Master Planner | [tasks.md](tasks.md), T01–T16 | Approved. At implementation, Architect Guardian limited the contract refresh to public episodes to preserve the admin contract on this branch. |
| Implementation | Frontend Blacksmith | Shared OpenAPI and Orval client, episodes server and UI, active homepage compatibility, sitemap and telemetry | T01–T10 complete. Episode document loads wait before headers flush. Pending feedback remains available during link navigation. |
| Validation | The Debugger | [Real and controlled evidence](validation.md), web test fixtures, route and adapter tests | T11–T14 passed. Local route and controlled playback checks contributed to T15. Real media was unavailable locally. |
| Documentation and architecture review | Documentation Monk, Architect Guardian | README, this spec package and validation evidence | T16 complete. Ready for review. Release depends on the compatible backend contract at the target. |
| Release review | Architect Guardian, with Pipeline Sentinel and Documentation Monk findings | [Review evidence](validation.md#release-review) | The debugger subagent stopped before reporting. Architect Guardian completed the route and browser validation. Both pages and layout passed against the compatible local API. The configured production API and required production image smoke failed. |
| T15 follow-up | Architect Guardian | [Docker smoke](../../../infra/scripts/smoke-web-production-image.sh), [test API](../../../infra/scripts/episode-catalog-smoke-api.mjs) and [release evidence](validation.md#t15-follow-up) | Approved the test-only API and verified the required smoke passes. Production remains on the legacy API after the catalog revision failed required backend CI. |
| T15 backend dependency review | The Debugger, Pipeline Sentinel and Documentation Monk | [Backend PR #90](https://github.com/JessicaNathany/cafedebug-backend.api/pull/90) at `c46f0ba`, [hosted CI](https://github.com/JessicaNathany/cafedebug-backend.api/actions/runs/51466351457) and [review evidence](validation.md#backend-dependency-review) | `approved` for the dependency fix. The PR remains draft and unmerged. Production migration and deployment remain on hold. |
| T15 cutover preparation | Release coordinator | [Production rollout plan](production-rollout-plan.md) | Owner approved the fix. Pinned synthetic migration checks passed. At this handoff the production-shaped restore, integrated UI candidate, partial-media behavior decision and cutover authorization were open. |
| T15 local playback validation · 2026-12-24 UTC | The Debugger and Documentation Monk | [Local partial-media evidence](validation.md#t15-local-partial-media-verification) | The local four-case playback check passed. T15 remains open for the integrated UI candidate, production-shaped restore and real-media checks, cutover authorization, and deployed backend and web/admin verification. PR #90 stays draft and unmerged. |
| T15 integrated candidate and restore · 2026-12-24 UTC | Architect Guardian, Frontend Blacksmith and The Debugger | Local UI candidate `de46bcf` on upstream `ea47b34` and [integrated rehearsal evidence](validation.md#t15-integrated-candidate-rehearsal) | Architect Guardian approved the isolated rehearsal. The candidate passed the local gates, restored-copy playback matrix, layout and version-aware admin checks. The guarded migration passed separately on an already-expanded development restore. Hosted checks, production evidence and cutover authorization are pending. |
| T17 homepage and catalog · 2026-12-24 UTC | Architect Guardian | Additive backend list contract, regenerated Orval summary, shared Omny resolver and [verification evidence](validation.md#t17-homepage-and-catalog-playback) | Approved for local review. Both surfaces passed against the real catalog and live clip metadata. The backend change is in its own worktree. T15 requires the updated candidate and live media delivery evidence. |
| T15 Omny candidate handoff · 2026-12-24 UTC | Architect Guardian, The Debugger and Documentation Monk | UI `05c966ec`, backend `902b5a0f` and [updated candidate evidence](validation.md#t15-updated-omny-candidate) | Local gates passed. The browser selected live clip URLs and played the local AAC fixture. Live delivery headers passed. Actual live audio playback, hosted CI and cutover approval remain pending. |
| T15 player review handoff · 2026-12-24 UTC | Architect Guardian, The Debugger and Documentation Monk | UI `8069ae1`, backend `902b5a0` and [player review evidence](validation.md#t15-player-review-fixes) | The Debugger approved the pinned player code. Local UI gates and Docker smoke passed. The browser verified playback states, retry, seek behavior, control order and layout. Hosted CI, live Omny audio decoding and cutover approval remain pending. |
| T15 detail controls handoff · 2026-12-24 UTC | Architect Guardian, The Debugger and Documentation Monk | UI `67f0a59`, backend `902b5a0` and [detail controls evidence](validation.md#t15-detail-controls-before-play) | The Debugger approved the local candidate. Browser checks verified disabled controls and duration display before Play with zero media requests, browser duration and paused seeking after Play, and preserved layout. Local CI and Docker smoke passed. Hosted CI, live Omny audio decoding and cutover approval remain pending. |
| T15 Episode 210 live delivery recheck · 2026-12-24 UTC | Architect Guardian | [Episode 210 evidence](validation.md#t15-episode-210-live-delivery-recheck) | Confirmed the published clip, byte-range response headers and exact media URL selected by the player. Listener-started playback remains open. PR #90 and production holds continue. |
| T15 listener-started homepage playback · 2026-12-24 UTC | Architect Guardian | [Homepage evidence](validation.md#listener-started-playback-on-the-homepage) | Observed native playback of the matching live Episode 210 clip on the development homepage. The paused UI did not reflect the native position during that observation. A fresh controlled replay synchronized normally. Live detail and list checks and the production holds remain open. |
| T15 featured synchronization handoff · 2026-12-24 UTC | Architect Guardian, The Debugger and Documentation Monk | UI `b57869d`, backend `902b5a0` and [featured synchronization evidence](validation.md#t15-featured-player-synchronization) | The Debugger approved the pin after Fast Refresh recovery and optimized playback checks with the local AAC fixture. Local CI, visual comparisons and Docker smoke passed. Live homepage synchronization on the pin, live detail and list playback, hosted CI and cutover approval remain pending. |
| T15 live homepage pause and resume · 2026-12-26 UTC | Architect Guardian | UI `b57869d` and [live homepage evidence](validation.md#episode-210-live-pause-and-resume-on-the-homepage) | Assisted check passed. Browser captures confirmed pause synchronization and the listener confirmed the resume point. Detail, list, hosted CI and cutover approval remain open. |
| T15 live Omny playback on detail and list · 2026-12-26 UTC | Architect Guardian | UI `faa01e2`, backend `902b5a0` and [live detail and list evidence](validation.md#t15-live-omny-playback-on-detail-and-list) | Local browser playback passed on both routes. Hosted CI and cutover approval remain open. |
| T15 featured guest profile · 2026-12-26 UTC | Architect Guardian | UI `d0ea1cc`, backend `902b5a0` and [featured guest evidence](validation.md#t15-featured-guest-profile) | The existing homepage card showed the job title and company from the public detail API. Optional reads, local gates and live detail and list playback passed. |
| T15 hosted UI validation · 2026-12-26 UTC | Architect Guardian, The Debugger and Documentation Monk | UI `d0ea1cc` and [hosted UI evidence](validation.md#t15-hosted-ui-validation) | The hosted UI gate passed on a second attempt with the same Git tree after an intermittent admin test teardown failure. Hosted backend CI, real API and playback checks, and cutover approval remain open. |

## Acceptance traceability

| Criteria | Work | Required evidence | Execution |
| --- | --- | --- | --- |
| AC-01 | T01–T03, T06–T09 | Generated diff, type checks, backend smoke and admin regression | Passed |
| AC-02, AC-03 | T04, T06–T08 | T11–T12 query, state and failure checks | Passed |
| AC-04, AC-05, AC-06 | T03–T05, T07–T09 | T11–T13 navigation, guest, omission and player checks | Passed |
| AC-07 | T05, T10 | T12 HTML, sitemap and structured data checks | Passed |
| AC-08 | T01, T13 | Paired visual and accessibility evidence | Passed |
| AC-09 | T06, T14 | Redacted event and metric assertions | Passed |

The execution table describes the compatible local environment. T15 also records the approved dependency fix, the local candidate gates and the restored-copy checks. Use the [rollout plan](production-rollout-plan.md) to collect hosted and production evidence for a separate cutover decision.
