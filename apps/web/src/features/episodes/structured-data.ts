import type { BreadcrumbList, CollectionPage, PodcastEpisode, WithContext } from "schema-dts";

import type { EpisodeSummary } from "./types";

export function podcastEpisodeJsonLd(
  episode: EpisodeSummary,
  baseUrl: string
): WithContext<PodcastEpisode> {
  return {
    "@context": "https://schema.org",
    "@type": "PodcastEpisode",
    name: episode.title,
    ...(episode.summary ? { description: episode.summary } : {}),
    datePublished: episode.publishedAt,
    ...(episode.durationSeconds ? { duration: `PT${episode.durationSeconds}S` } : {}),
    url: `${baseUrl}/episodes/${episode.slug}`,
    ...(episode.audioUrl ? {
      associatedMedia: { "@type": "MediaObject", contentUrl: episode.audioUrl }
    } : {}),
    partOfSeries: {
      "@type": "PodcastSeries",
      name: "CafeDebug",
      url: baseUrl
    }
  };
}

export function episodeCollectionJsonLd(episodes: EpisodeSummary[], baseUrl: string): WithContext<CollectionPage> {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Episódios do Café Debug",
    url: `${baseUrl}/episodes`,
    mainEntity: {
      "@type": "ItemList",
      itemListElement: episodes.map((episode, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: `${baseUrl}/episodes/${episode.slug}`
      }))
    }
  } as WithContext<CollectionPage>;
}

export function episodeBreadcrumbJsonLd(episode: EpisodeSummary, baseUrl: string): WithContext<BreadcrumbList> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Início", item: baseUrl },
      { "@type": "ListItem", position: 2, name: "Episódios", item: `${baseUrl}/episodes` },
      { "@type": "ListItem", position: 3, name: `EP ${episode.number}`, item: `${baseUrl}/episodes/${episode.slug}` }
    ]
  } as WithContext<BreadcrumbList>;
}

export function serializeJsonLd(value: object): string {
  return JSON.stringify(value).replaceAll("<", "\\u003c").replaceAll(">", "\\u003e").replaceAll("&", "\\u0026");
}
