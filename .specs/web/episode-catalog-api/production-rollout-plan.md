# Episode catalog production cutover plan

**Decision on 2026-12-23 UTC** — The owner approved the YamlDotNet fix. Production cutover approval is pending. Backend PR #90 stays draft and unmerged. Keep the production migration and release on hold.

## Verified baseline and release inputs

| Target | Observed state | Input needed for the window |
| --- | --- | --- |
| Railway backend | `9dc71bbd` active. Backend `main` is `a38e0a58`, which Railway skipped after CI failed. Readiness returned 200. The public list had no slugs, a known slug returned 404, and numeric ID 1 returned 200 without Location. | [PR #90](https://github.com/JessicaNathany/cafedebug-backend.api/pull/90) at reviewed head `c46f0bace2168351093feed4f704c2ff005bd60e`. [Full PR CI](https://github.com/JessicaNathany/cafedebug-backend.api/actions/runs/51466351457) passed. Record the actual main merge SHA and its own CI after authorization. |
| Migration source | [Devstack PR #42](https://github.com/JessicaNathany/local-devstack/pull/42) merged at `126dc697af7c95bf34f2967942e904f50b11fce1`. The local tracked migration files match that revision. | Use the [pinned guarded migration runbook](https://github.com/JessicaNathany/local-devstack/blob/126dc697af7c95bf34f2967942e904f50b11fce1/database/mysql/cafedebugdb/migrations/production/README.md). |
| Railway web and admin | Both active at `6e736541` from version-aware [UI PR #32](https://github.com/JessicaNathany/cafedebug-ui/pull/32). UI `main` is `ea47b341`. | Pin the integrated UI candidate from current upstream with the version-aware admin changes, catalog patch and corrected image smoke. Its final SHA and hosted validation are pending. |
| Production MySQL | Public API reported 214 published items. The frozen database count, target identity, schema and restore evidence are pending. | DBA-confirmed database and server UUID, verified backup and restore, reviewed guest and media inputs, and measured lock and recovery durations. |

Railway project `cafedebug-backend.api-railway`, environment `production`, services `cafedebug-backend.api`, `web` and `admin`. The backend is documented to deploy from GitHub `main` with **Wait for CI**, port 8080 and `/health/ready`. The operator should confirm the live settings, deployment source and freeze at the window. [Railway backend service](https://railway.com/project/8bbaed6f-c14a-400b-b2a6-e4c332c31ed7/service/ad7c6871-6b48-4393-bd7f-c6d0f2ce1caa) · [Backend rollout procedure](https://github.com/JessicaNathany/cafedebug-backend.api/blob/a38e0a58a56cf60b34858ac0904b0ed6f71d9479/DEPLOYMENT.md#public-episode-catalog-schema-rollout) · [Railway GitHub autodeploys](https://docs.railway.com/deployments/github-autodeploys)

## Preparation and cutover approval

1. **Assign owners and confirm the window.** Identify the release coordinator, DBA, Railway operator, admin smoke tester and recovery decision owner. Record the UTC window and recovery budget based on restore, DDL and deployment measurements. Confirm how maintenance mode will block public traffic, drain legacy readers and in-flight sessions, and pause all catalog writers including engagement counters.
2. **Freeze release inputs.** Keep PR #90 draft and both application merges on hold through database `verify`. Coordinate a freeze on unrelated changes to both `main` branches for the window. If that cannot be assured, arrange an approved Railway autodeploy hold before any merge. Verify the intended release setting and leave **Wait for CI** in the approved release path. The Docker image-publishing workflow and Railway source deployment are separate.
3. **Rehearse the exact software on an authorized restore.** Use the pinned devstack revision, reviewed backend head and integrated UI candidate. Run the candidate's application gate, including `pnpm docker:web:smoke`. Verify the version-aware admin read and edit, ordered guest data, blank edits preserving saved media, and new episodes requiring both fields.
4. **Repeat the nullable-media checks on the integrated candidate.** The [local player](../../../apps/web/src/features/episodes/mappers.ts) now accepts a valid direct audio URL with no API duration, as the guarded runbook requires. The [local four-case browser check](validation.md#t15-local-partial-media-verification) used controlled media. On the authorized restore, verify both fields present, URL only, duration only and neither with the exact candidate and suitable real media. Verify that browser metadata enables seeking when duration is missing, the exact API duration takes priority when supplied, and playback survives navigation without carrying stale duration into another track. Keep this check open until the evidence is recorded.
5. **Prepare the database evidence.** Run `00-preflight.sql` on the authorized restore. Check MySQL version, engine, strict mode, collation, columns, keys and foreign keys. Compare with the legacy schema. Review historical editor findings, orphan categories, unsupported statuses and duplicate episode numbers. Resolve data corrections through reviewed decisions. Measure write-blocking table-copy and FULLTEXT work and confirm disk headroom. Verify a restore and rehearse recovery. Keep protected schema snapshots, reviewed inputs and SQL, checksums, guest identity map, and comparisons outside Git.

**Synthetic evidence from preparation:** Both default and `--complete` runs of `test-production.py` passed on isolated MySQL 8.0.46 with 209 synthetic episodes. They verified backup comparison, wrong-target and count guards, nullable playback, repeat imports, guarded cutover, FULLTEXT, guest order and preserved metadata. The harness also tests later media enforcement in isolation. This evidence covers SQL mechanics. The authorized production-shaped restore and timing evidence are still pending.

**Current decision: no-go.** Provide the coordinator with the exact candidate SHAs, hosted checks, restore and recovery results, approved traffic controls, reviewed guest and media evidence, measured window, and named owners. Request a cutover decision against that evidence. Approval of the YamlDotNet fix is already recorded.

## Sequence for an approved window

| Order | Owner | Action and checkpoint |
| --- | --- | --- |
| 1 | Coordinator and DBA | Enter maintenance mode, pause all writers, and verify the database identity. Take and restore a frozen backup, then compare it with the frozen catalog. Create fresh private settings from the reviewed literal database, UUID and count. Set the backup and pause flags only after checking evidence. |
| 2 | DBA | Run `expand → backfill → defer → versions → guest-tables → import`. Re-export and review inputs as the runbook requires. Run backfill and import twice in separate connections and compare their results. Save the protected guest map and leave playback nullable. |
| 3 | Coordinator and DBA | Confirm no legacy readers or in-flight sessions remain. Check the destructive-step prerequisites against the approved backup, protected map and restore evidence. Run `cutover → verify` while writes are paused. Verify row counts, metadata and ordering against the frozen inventory, publication and FULLTEXT indexes, unique slugs and keys, versions, guest credits and playback inventory. |
| 4 | Maintainer and Railway operator | After successful `verify`, merge approved PR #90 and record the actual main merge SHA. Require green backend main CI. Track the matching Railway backend deployment and require active status, correct revision, readiness and public contract acceptance while maintenance remains in place. |
| 5 | Release owners | Release or confirm the approved web and admin builds in order after backend acceptance. Confirm the web origin was set at build time and clear applicable caches. Complete the smoke checks below. Reopen traffic and writers only after the coordinator accepts the evidence. Restore normal triggers if changed during the window. |

Assemble and inspect each guarded phase using the pinned runbook. Use one fresh MySQL batch connection per phase with the verified database selected, UTF-8, auto-reconnect disabled and stop-on-error behavior. Stop after any failure. The initial rollout uses `defer`. The strict 001 enforcement and later `require` phase are outside this cutover.

## Acceptance before reopening

| Check | Evidence to capture |
| --- | --- |
| Backend | Green main CI URL, Railway deployment ID and active SHA, `/health/ready` HTTP 200 and schema verification. A readiness 200 on the old revision cannot satisfy this gate. |
| Public API | Published list includes canonical slugs with correct ordering, pagination, category and search behavior. Lookup by a returned slug gives 200 with the same slug. A verified legacy numeric ID gives 301 with relative `Location: /api/v1/public/episodes/<slug>`. Missing and unpublished episodes return 404. Guests appear in reviewed order and unavailable media is nullable. |
| Web | Both pages and homepage use the new catalog. Legacy web route returns 308, sitemap includes canonical episode URLs under the expected origin, and existing layouts and optional data states pass. Check telemetry for schema and upstream failures. |
| Backoffice | Authorized login, version-aware episode read and ordered guest data. Use the restore for write compatibility tests. For production, any write smoke needs approved disposable data and write authorization. Follow the backend runbook's disposable S3 upload, retrieval and cleanup check where authorized. Keep credentials out of the evidence. |

The [Production Smoke workflow](../../../.github/workflows/production-smoke.yml) checks health, sitemap and other general endpoints after authorized release. Record the slug, redirect, guest and authenticated checks separately.

## Stop and recovery

- **Before guest-column removal:** Keep writers paused. Inspect actual tables and data because MySQL DDL commits independently. Compare with the protected backup and phase evidence. Regenerate stale exports and resume only an unapplied phase after review. Restore if required by the runbook.
- **After guest-column removal:** Keep traffic drained and writers paused. The legacy backend is incompatible with the new schema. Preserve the current catalog and guest map. Either recover forward with compatible code or restore the frozen backup to a separate database and reconcile later edits, ordered guest credits, versions, media and counters before routing matching applications.
- **Deployment or smoke failure:** Hold maintenance if CI fails, the deployment SHA differs, readiness fails or the API, data, web or admin checks disagree. Use the [guarded recovery procedure](https://github.com/JessicaNathany/local-devstack/blob/126dc697af7c95bf34f2967942e904f50b11fce1/database/mysql/cafedebugdb/migrations/production/README.md#interruption-and-recovery). An application rollback alone cannot restore the database.
