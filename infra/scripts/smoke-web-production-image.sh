#!/usr/bin/env bash

set -euo pipefail

image_tag="${WEB_IMAGE_TAG:-cafedebug/web:ci}"
host_port="${WEB_SMOKE_PORT:-3100}"
container_name="cafedebug-web-smoke-$$"
api_container_name="${container_name}-api"
network_name="${container_name}-network"
base_url="http://127.0.0.1:${host_port}"
public_url="https://web-ci.example.invalid"
project_root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../.." && pwd)"
first_slug="catalogo-teste-1"
temp_dir="$(mktemp -d)"

cleanup() {
  local exit_status=$?
  if [[ "$exit_status" != 0 ]]; then
    docker logs "$container_name" >&2 || true
    docker logs "$api_container_name" >&2 || true
  fi
  docker rm --force "$container_name" "$api_container_name" >/dev/null 2>&1 || true
  docker network rm "$network_name" >/dev/null 2>&1 || true
  rm -rf "$temp_dir"
}
trap cleanup EXIT

request() {
  local path="$1"
  local label="$2"
  local expected_status="${3:-200}"
  local status
  response_headers="$temp_dir/${label}.headers"
  response_body="$temp_dir/${label}.body"

  for attempt in $(seq 1 30); do
    if status="$(curl --silent --connect-timeout 1 --max-time 5 \
      --dump-header "$response_headers" --output "$response_body" \
      --write-out '%{http_code}' "${base_url}${path}")" && [[ "$status" == "$expected_status" ]]; then
      return 0
    fi
    sleep 1
  done

  printf 'Website container did not return %s for %s (last status %s).\n' \
    "$expected_status" "$path" "$status" >&2
  return 1
}

assert_no_store() {
  local headers_file="$1"
  if ! grep -Eiq '^cache-control:[[:space:]]*no-store([,[:space:]]|$)' "$headers_file"; then
    printf 'Expected Cache-Control: no-store in %s.\n' "$headers_file" >&2
    return 1
  fi
}

docker build \
  --file "$project_root/infra/docker/web/Dockerfile" \
  --target production \
  --build-arg "NEXT_PUBLIC_SITE_URL=${public_url}" \
  --tag "$image_tag" \
  "$project_root"

docker network create "$network_name" >/dev/null

# Use the Node runtime in the shipping image to run a test-only API.
docker run \
  --detach \
  --rm \
  --name "$api_container_name" \
  --network "$network_name" \
  --network-alias episode-api \
  --mount "type=bind,src=${project_root}/infra/scripts/episode-catalog-smoke-api.mjs,dst=/smoke-api/server.mjs,readonly" \
  --mount "type=bind,src=${project_root}/apps/web/tests/fixtures/episode-catalog/catalog-fixture.mjs,dst=/smoke-api/catalog-fixture.mjs,readonly" \
  --entrypoint node \
  "$image_tag" /smoke-api/server.mjs >/dev/null

docker run \
  --detach \
  --rm \
  --name "$container_name" \
  --network "$network_name" \
  --env WEB_API_BASE_URL=http://episode-api:8080 \
  --publish "127.0.0.1:${host_port}:3000" \
  "$image_tag" >/dev/null

request '/api/health' 'health'
grep -Fq '"status":"ok"' "$response_body"
assert_no_store "$response_headers"

request '/' 'homepage'
homepage="$(<"$response_body")"
featured_start='<article aria-label="Player do episódio em destaque"'
if [[ "$homepage" != *"$featured_start"* ]]; then
  printf 'Homepage did not render the featured episode.\n' >&2
  exit 1
fi
featured="${homepage#*"$featured_start"}"
featured="${featured%%</article>*}"
if [[ "$featured" != *'>3 min</span>'* || "$featured" == *'Reproduzir episódio em destaque'* ]]; then
  printf 'Featured episode with duration only should show 3 min without Play.\n' >&2
  exit 1
fi

request '/episodes' 'episode-list'
grep -Fq "href=\"/episodes/${first_slug}\"" "$response_body"
grep -Fq '13 episódios para maratonar' "$response_body"
grep -Fq 'href="/episodes?categoria=computacao-em-nuvem-2"' "$response_body"
grep -Fq 'href="/episodes?guestId=31"' "$response_body"

request '/episodes?categoria=computacao-em-nuvem-2' 'filtered-episodes'
grep -Fq 'Observabilidade' "$response_body"
if grep -Fq "/episodes/${first_slug}" "$response_body"; then
  printf 'Category filter returned an episode from a different category.\n' >&2
  exit 1
fi

request '/episodes?guestId=31' 'guest-episodes'
grep -Fq "href=\"/episodes/${first_slug}\"" "$response_body"
grep -Fq 'Limpar filtro de convidado' "$response_body"
if grep -Fq '/episodes/catalogo-teste-2' "$response_body"; then
  printf 'Guest filter returned an episode without the selected credit.\n' >&2
  exit 1
fi

request "/episodes/${first_slug}" 'episode-detail'
grep -Fq "<link rel=\"canonical\" href=\"${public_url}/episodes/${first_slug}\"" "$response_body"
grep -Fq 'Notas sobre entrevistas técnicas.' "$response_body"

request '/episodes/1' 'episode-legacy-redirect' 308
grep -Eiq "^location:[[:space:]]*/episodes/${first_slug}[[:space:]]*$" "$response_headers"

request '/episodes/catalogo-teste-ausente' 'episode-not-found' 404

request '/sitemap.xml' 'sitemap'
grep -Fq "<loc>${public_url}</loc>" "$response_body"
grep -Fq "<loc>${public_url}/episodes</loc>" "$response_body"
grep -Fq "<loc>${public_url}/about</loc>" "$response_body"
grep -Fq "<loc>${public_url}/episodes/${first_slug}</loc>" "$response_body"
grep -Fq "<loc>${public_url}/episodes/catalogo-teste-13</loc>" "$response_body"

request '/robots.txt' 'robots'
grep -Fq "Sitemap: ${public_url}/sitemap.xml" "$response_body"

printf 'Website production image smoke test passed.\n'
