# Upgrade design

Use the root pnpm version in CI, Docker, and local validation. Build and run both standalone apps on Node.js 26. Preserve the existing app architecture and group framework, React types, linting, editor, styling, and API generation upgrades so each package family stays compatible.

Preserve the admin theme selector, design tokens, utility values, and editor behavior when moving to Tailwind CSS 4. Generate the shared API client from the checked-in OpenAPI contract and verify its consumers.
