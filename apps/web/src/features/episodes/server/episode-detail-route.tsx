import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";

import { env } from "@/lib/env";
import { buildEpisodeMetadata } from "@/lib/seo/metadata";

import { EpisodeDetailPage } from "../components/episode-detail-page";
import { episodeBreadcrumbJsonLd, podcastEpisodeJsonLd, serializeJsonLd } from "../structured-data";
import type { EpisodeSummary } from "../types";
import { getEpisodeDetail } from "./get-episode";
import { withOmnyPlayback } from "./omny-playback";
import { CatalogReadError, listPublicEpisodes, type CatalogContext } from "./public-catalog";

export async function getEpisodeDetailMetadata(slug: string): Promise<Metadata> {
  try {
    const { result } = await getEpisodeDetail(slug);
    if (result.kind === "found") return buildEpisodeMetadata(result.episode);
    return { robots: { index: false } };
  } catch (error) {
    if (!(error instanceof CatalogReadError)) throw error;
    return { robots: { index: false } };
  }
}

async function getRelatedEpisodes(slug: string, context: CatalogContext): Promise<EpisodeSummary[]> {
  try {
    const related = await listPublicEpisodes(
      { page: 1, pageSize: 4, sortBy: "publishedAt", descending: true },
      { ...context, operation: "related" }
    );
    return related.items.filter(item => item.slug !== slug).slice(0, 3);
  } catch (error) {
    if (!(error instanceof CatalogReadError)) throw error;
    return [];
  }
}

export async function EpisodeDetailRoute({ slug }: { slug: string }) {
  const { result, context } = await getEpisodeDetail(slug);
  if (result.kind === "not_found") notFound();
  if (result.kind === "redirect") permanentRedirect(`/episodes/${result.slug}`);
  const { episode } = result;
  const [playbackEpisode, relatedEpisodes] = await Promise.all([
    withOmnyPlayback(episode, context),
    getRelatedEpisodes(episode.slug, context)
  ]);
  const jsonLd = podcastEpisodeJsonLd(episode, env.NEXT_PUBLIC_SITE_URL);
  const breadcrumbJsonLd = episodeBreadcrumbJsonLd(episode, env.NEXT_PUBLIC_SITE_URL);

  return (
    <>
      <EpisodeDetailPage episode={playbackEpisode} relatedEpisodes={relatedEpisodes} />
      <script dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }} type="application/ld+json" />
      <script dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }} type="application/ld+json" />
    </>
  );
}
