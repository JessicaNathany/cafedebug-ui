# Upgrade validation

| Package | Previous resolution | Updated resolution |
| --- | --- | --- |
| Node.js | 22 LTS | 26 LTS, tested on 26.15.1 |
| pnpm | 12.15.0 | 12.31.0 |
| Next.js and Next.js ESLint plugin | 16.2.3 | 16.5.3 |
| React and React DOM | 19.2.4 | 19.3.1 |
| Tailwind CSS, admin and web | 3.4.19 and 4.3.2 | 4.3.5 |
| ESLint | 9.39.4 | 10.17.0 |
| Sentry for Next.js | 10.48.0 | 11.29.0 |
| Orval | 8.7.0 | 8.56.0 |
| TypeScript | 6.0.2 | 6.0.3 |

The final recursive pnpm outdated check listed only TypeScript. TypeScript 7.1.2 has a different compiler API. Stable typescript-eslint 8.77.0 requires TypeScript below 6.1, so the workspace uses 6.0.3 across builds and linting. pnpm recorded version-specific release-age exclusions for the five same-day React Hook Form resolver, TanStack Query, and CodeMirror releases requested by the latest-stable update. The general minimum age remains in effect.

The admin stylesheet now loads Tailwind CSS 4 and preserves theme tokens, focus outlines, and the existing small shadow. The Sentry migration uses the new configuration import and explicit data collection settings. Request bodies are excluded and static transaction tracing remains enabled. The CodeMirror packages resolve one shared state version after deduplication. The web test loader uses Node's synchronous hooks. Orval regenerated the shared client from the same checked-in schema.

## Checks before merging main

- Frozen pnpm install and peer consistency passed.
- Both apps passed builds, lint, type checks, and all 164 application tests. Admin lint reported its six baseline warnings.
- Railway configuration checks and six plan validator tests passed. The updated workflows passed actionlint. The Railway CLI plan command was checked locally.
- The shared API client passed lint, type checking, and repeat generation with identical output.
- Both standalone Alpine images built and ran on Node.js 26.15.1. The web smoke test verified health, sitemap, and robots. Admin health passed against a local fixture backend.
- Chromium verified public episode navigation and playback with silent fixture media. It also verified admin sign-in, the rich text and HTML editor modes, and light and dark themes against fixture data. The baseline and updated login and editor were compared in both themes.

## Checks after merging main

Merged upstream `main` at `ea47b34`. Kept its HTML sanitizer and types in the web manifest, resolved the pnpm lockfile with the upgraded versions, and regenerated the API client from the merged OpenAPI contract. The guest-list tests now flush query observer notifications inside React's `act` and wait for the expected rendered results.

- The frozen install and peer checks passed. A second Orval run reproduced the generated client byte for byte. The generated guest client ends with a blank line emitted by Orval.
- Both apps passed their builds, lint, type checks, and 230 application tests. Admin lint reported six existing warnings. The guest-list tests also passed five consecutive runs.
- The shared API client passed lint and type checking. Railway configuration checks, six plan validator tests, and actionlint passed.
- Both production containers ran on Node.js 26.15.1. The web image smoke verified health, sitemap, robots, and catalog category filtering. The admin container passed health against a local fixture backend.
- Chromium rechecked public episode navigation and silent-fixture playback, admin login, both editor modes, and both admin themes.

## Pending catalog integration

A separate rehearsal applied the upgrade to a copy of the uncommitted public catalog work. Zod 4.6 treats omitted `z.unknown()` object fields as required. Mark explicitly optional episode and guest fields with `z.unknown().optional()` to preserve the catalog contract. With that adjustment in the rehearsal, the combined workspace passed 102 web tests, 75 admin tests, builds, lint, and type checks.
