# Stable dependency upgrades

Run the public site, admin, and workspace tooling on Node.js 26 LTS. Upgrade direct dependencies to stable releases and preserve the public site, admin workflows, and API contract. Record the exact compatibility constraint for any package that stays on an older stable release.

Both apps must pass their production builds, tests, lint, and type checks on Node.js 26. Verify the shared API client and standalone containers. Report application source edits separately from dependency, build, infrastructure, and generated files.
