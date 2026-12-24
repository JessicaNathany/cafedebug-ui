import type { Metadata } from "next";
import { unstable_cache } from "next/cache";
import { notFound, redirect } from "next/navigation";

import { env } from "@/lib/env";

import { EpisodesListPage } from "../components/episodes-list-page";
import { buildEpisodesUrl, parseEpisodeListQuery } from "../episode-list-query";
import { episodeCollectionJsonLd, serializeJsonLd } from "../structured-data";
import type { EpisodeListSearchParams } from "../episode-list-query";
import { getEpisodeList } from "./get-episode-list";
import { createCatalogContext, logCatalogRejection } from "./catalog-telemetry";
import { listEpisodeCategories } from "./list-episode-categories";

const getEpisodeCategories = unstable_cache(listEpisodeCategories, ["public-episode-category-filters"], { revalidate: 60 });

export async function getEpisodesListMetadata(searchParams: EpisodeListSearchParams): Promise<Metadata> {
  const parsed = parseEpisodeListQuery(searchParams);
  if (parsed.status === "not-found") return { robots: { index: false } };

  const { q, category, guestId, sort, page } = parsed.query;
  const isTransientQuery = q !== undefined || category !== undefined || guestId !== undefined || sort !== undefined;
  const canonical = isTransientQuery ? "/episodes" : buildEpisodesUrl({ page });
  const pageTitle = page > 1 ? `Episódios — Página ${page}` : "Episódios";

  return {
    title: pageTitle,
    description: "Explore os episódios do Café Debug sobre carreira, tecnologia e a comunidade de desenvolvimento.",
    alternates: { canonical },
    ...(isTransientQuery ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      type: "website",
      title: "Episódios do Café Debug",
      description: "Explore os episódios do Café Debug sobre carreira, tecnologia e a comunidade de desenvolvimento.",
      url: canonical
    },
    twitter: { card: "summary_large_image" }
  };
}

export async function EpisodesListRoute({ searchParams }: { searchParams: EpisodeListSearchParams }) {
  const parsed = parseEpisodeListQuery(searchParams);

  const context = createCatalogContext("list");
  if (parsed.status === "not-found") {
    logCatalogRejection(context, parsed.reason);
    notFound();
  }

  if (parsed.requiresRedirect) {
    redirect(buildEpisodesUrl(parsed.query));
  }

  const categories = await getEpisodeCategories();
  if (parsed.query.category !== undefined && !categories.some(({ key }) => key === parsed.query.category)) {
    logCatalogRejection(context, "unknown-category");
    notFound();
  }

  const result = await getEpisodeList(parsed.query, context);
  if (result.totalItems > 0 && result.page > result.totalPages) {
    logCatalogRejection(context, "page-out-of-range");
    notFound();
  }

  const jsonLd = result.items.length > 0 && result.page === 1 && Object.keys(result.activeQuery).length === 0
    ? episodeCollectionJsonLd(result.items, env.NEXT_PUBLIC_SITE_URL)
    : null;

  return (
    <>
      <EpisodesListPage categories={categories} result={result} />
      {jsonLd ? <script dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }} type="application/ld+json" /> : null}
    </>
  );
}
