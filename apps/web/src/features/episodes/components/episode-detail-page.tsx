import { FullPlayer } from "@/features/player/full-player";

import { episodeToTrack } from "../mappers";
import type { Episode, EpisodeDetailContent } from "../types";
import { EpisodeBreadcrumb } from "./episode-breadcrumb";
import { EpisodeChapters } from "./episode-chapters";
import { EpisodeComments } from "./episode-comments";
import { EpisodeGuestCard } from "./episode-guest-card";
import { EpisodeHero } from "./episode-hero";
import { EpisodeRelated } from "./episode-related";
import { EpisodeResources } from "./episode-resources";
import { ShowNotes } from "./show-notes";

type EpisodeDetailPageProps = {
  content: EpisodeDetailContent;
  episode: Episode;
  relatedEpisodes: Episode[];
};

export function EpisodeDetailPage({ content, episode, relatedEpisodes }: EpisodeDetailPageProps) {
  const track = episodeToTrack(episode);

  return (
    <main className="w-full bg-background px-4 pb-20 pt-9 text-foreground sm:px-6 md:px-10">
      <div className="mx-auto grid w-full min-w-0 max-w-340 grid-cols-1 gap-12">
        <EpisodeBreadcrumb episode={episode} />
        <EpisodeHero episode={episode} />
        {track ? <FullPlayer track={track} /> : null}
        <section className="grid min-w-0 grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="grid min-w-0 grid-cols-1 content-start gap-12">
            <ShowNotes episode={episode} />
            {track && content.chapters.length > 0 ? <EpisodeChapters chapters={content.chapters} track={track} /> : null}
          </div>
          <aside className="grid min-w-0 grid-cols-1 content-start gap-5">
            <EpisodeGuestCard guests={episode.guests} />
            {content.resources.length > 0 ? <EpisodeResources resources={content.resources} /> : null}
          </aside>
        </section>
        {content.comments.length > 0 ? <EpisodeComments avatarUrl={episode.artworkUrl} comments={content.comments} /> : null}
        <EpisodeRelated episodes={relatedEpisodes} />
      </div>
    </main>
  );
}
