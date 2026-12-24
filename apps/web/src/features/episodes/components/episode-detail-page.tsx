import { FullPlayer } from "@/features/player/full-player";

import { episodeToTrack } from "../mappers";
import type { EpisodeSummary, PublicEpisodeDetail } from "../types";
import { EpisodeBreadcrumb } from "./episode-breadcrumb";
import { EpisodeGuestCard } from "./episode-guest-card";
import { EpisodeHero } from "./episode-hero";
import { EpisodeRelated } from "./episode-related";
import { ShowNotes } from "./show-notes";

type EpisodeDetailPageProps = {
  episode: PublicEpisodeDetail;
  relatedEpisodes: readonly EpisodeSummary[];
};

export function EpisodeDetailPage({ episode, relatedEpisodes }: EpisodeDetailPageProps) {
  const track = episodeToTrack(episode);

  return (
    <main className="w-full bg-background px-4 pb-20 pt-9 text-foreground sm:px-6 md:px-10">
      <div className="mx-auto grid w-full min-w-0 max-w-340 grid-cols-1 gap-12">
        <EpisodeBreadcrumb episode={episode} />
        <EpisodeHero episode={episode} />
        {track ? <FullPlayer track={track} /> : null}
        {episode.showNotesHtml || episode.guests.length > 0 ? (
          <section className="grid min-w-0 grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_360px]">
            {episode.showNotesHtml ? (
              <div className="grid min-w-0 grid-cols-1 content-start gap-12">
                <ShowNotes sanitizedHtml={episode.showNotesHtml} />
              </div>
            ) : null}
            {episode.guests.length > 0 ? (
              <aside className="grid min-w-0 grid-cols-1 content-start gap-5 lg:col-start-2">
                {episode.guests.map((guest) => <EpisodeGuestCard guest={guest} key={guest.id} />)}
              </aside>
            ) : null}
          </section>
        ) : null}
        <EpisodeRelated episodes={relatedEpisodes} />
      </div>
    </main>
  );
}
