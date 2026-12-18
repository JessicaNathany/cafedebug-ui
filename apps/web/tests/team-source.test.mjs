import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const root = process.cwd();
const readSource = (file) => readFileSync(join(root, file), "utf8");

test("Team fixtures preserve the split between team members and GitHub contributors", () => {
  const fixtureSource = readSource("src/features/team/mock/team-content.mock.ts");

  assert.match(fixtureSource, /eyebrow: "\/\/ COMUNIDADE"/);
  assert.match(fixtureSource, /export const mockGitHubContributors = \[/);
  assert.equal((fixtureSource.match(/platform: "github"/g) ?? []).length, 3);
});

test("Team service integrates backend team-members endpoint and keeps contributors mocked", () => {
  const serviceSource = readSource("src/features/team/services/get-team-content.ts");
  const routeSource = readSource("src/features/team/server/team-route.tsx");

  assert.match(serviceSource, /new URL\("\/api\/v1\/public\/team-members", env\.WEB_API_BASE_URL\)/);
  assert.match(serviceSource, /endpoint\.searchParams\.set\("page", "1"\)/);
  assert.match(serviceSource, /endpoint\.searchParams\.set\("pageSize", "10"\)/);
  assert.match(serviceSource, /if \(!response\.ok\)/);
  assert.match(serviceSource, /extractTeamMembers\(await response\.json\(\)\)/);
  assert.match(serviceSource, /id: "team-members"/);
  assert.match(serviceSource, /id: "github-contributors"/);
  assert.match(serviceSource, /mockGitHubContributors/);
  assert.match(routeSource, /getTeamContent/);
});

test("Team route is thin, indexable, and wired into sitemap and top navigation", () => {
  const routeSource = readSource("src/app/(beta)/team/page.tsx");
  const metadataSource = readSource("src/features/team/metadata.ts");

  assert.match(routeSource, /getTeamMetadata/);
  assert.match(routeSource, /TeamRoute/);
  assert.match(routeSource, /dynamic = "force-dynamic"/);
  assert.doesNotMatch(routeSource, /<Header|<Footer|fetch\(|mock/);
  assert.match(metadataSource, /alternates: \{ canonical: canonicalUrl \}/);
  assert.match(metadataSource, /const canonicalUrl = "\/team"/);
  assert.match(metadataSource, /robots: \{ follow: true, index: true \}/);
  assert.match(readSource("src/app/sitemap.ts"), /\$\{env\.NEXT_PUBLIC_SITE_URL\}\/team/);
  assert.match(readSource("src/components/layout/navigation-items.ts"), /\{ label: "Time", href: "\/team" \}/);
});

test("Team page preserves semantic structure, tokenized cards, and accessible social links", () => {
  const pageSource = readSource("src/features/team/components/team-page.tsx");
  const cardSource = readSource("src/features/team/components/team-member-card.tsx");

  assert.match(pageSource, /<main/);
  assert.match(pageSource, /<h1/);
  assert.match(pageSource, /content\.sections\.map/);
  assert.match(pageSource, /section\.members\.length\.toString\(\)\.padStart\(2, "0"\)/);
  assert.match(pageSource, /grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3/);
  assert.match(cardSource, /<article/);
  assert.match(cardSource, /rounded-m border border-border bg-card/);
  assert.match(cardSource, /target="_blank"/);
  assert.match(cardSource, /rel="noopener noreferrer"/);
  assert.match(cardSource, /member\.role\.toUpperCase\(\)/);
  assert.match(cardSource, /getInitials/);
  assert.doesNotMatch(`${pageSource}\n${cardSource}`, /#[0-9a-fA-F]{3,8}/);
});
