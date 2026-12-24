import Image from "next/image";
import Link from "next/link";
import { Headphones } from "lucide-react";

import { EpisodeNavigationStatus } from "./episode-navigation-status";
import { EpisodeGuestLinks } from "./episode-guest-links";

import { PlayButton } from "./play-button";
import { episodeToTrack, toEpisodeSummary } from "../mappers";
import type { Episode, EpisodeSummary } from "../types";

export function EpisodeCard({ episode: entry }: { episode: Episode | EpisodeSummary }) {
  const episode = toEpisodeSummary(entry);
  const episodeHref = `/episodes/${episode.slug}`;
  const track = episodeToTrack(episode);
  const durationLabel = "durationLabel" in entry
    ? entry.durationLabel
    : episode.durationSeconds ? `${Math.ceil(episode.durationSeconds / 60)} min` : undefined;
  const guestNames = episode.guests.map(({ name }) => name).join(", ");
  const guestPhoto = episode.guests[0]?.profilePhotoUrl;

  return (
    <article className="group flex h-103 w-full min-w-0 flex-col overflow-hidden rounded-m bg-card text-card-foreground ring-1 ring-inset ring-border shadow-card dark:shadow-none transition-colors motion-reduce:transition-none focus-within:bg-secondary/25 dark:focus-within:bg-secondary/50 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-secondary/25 dark:[@media(hover:hover)_and_(pointer:fine)]:hover:bg-secondary/50">
      {episode.artworkUrl || episode.category || track || durationLabel ? <div className="relative h-50 shrink-0">
        {episode.artworkUrl ? <Link aria-label={`Abrir episódio ${episode.number}: ${episode.title}`} className="absolute inset-0 z-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" href={episodeHref}>
          <Image
            alt={`Capa do episódio ${episode.number}: ${episode.title}`}
            className="object-cover"
            fill
            sizes="(max-width: 767px) 100vw, (max-width: 1439px) 33vw, 421px"
            src={episode.artworkUrl}
          />
          <EpisodeNavigationStatus />
        </Link> : null}

        {episode.category ? <span className="pointer-events-none absolute left-4 top-4 z-10 rounded-pill bg-header/80 px-3 py-1.5 font-primary text-[11px] font-semibold leading-[15px] tracking-[1px] text-primary">
          {episode.category}
        </span> : null}

        {track ? <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center opacity-100 transition-opacity motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:opacity-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:group-focus-within:opacity-100">
          <PlayButton className="pointer-events-auto h-14 w-14" episode={episode} iconOnly iconSize={22} label={`Reproduzir episódio ${episode.number}`} />
        </div> : null}

        {durationLabel ? <div className="pointer-events-none absolute bottom-[18px] right-4 z-10 inline-flex items-center gap-[5px] rounded-pill bg-header/80 px-2.5 py-[5px] font-secondary text-[11px] font-medium leading-[14px] text-header-foreground">
          <Headphones aria-hidden size={12} />
          <span>{durationLabel}</span>
        </div> : null}
      </div> : null}

      <div className="grid flex-1 content-start gap-2.5 overflow-hidden p-5">
        <p className="flex items-center gap-2 font-secondary text-xs leading-4 text-muted-foreground">
          <span className="font-primary font-semibold text-primary">EP {episode.number}</span>
          <span aria-hidden>·</span>
          <span>{episode.dateLabel}</span>
        </p>
        <h2 className="line-clamp-2 break-words font-secondary text-lg font-semibold leading-[1.35] text-foreground">
          <Link className="hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" href={episodeHref}>
            {episode.title}
            <EpisodeNavigationStatus />
          </Link>
        </h2>
        {episode.summary ? <p className="line-clamp-2 font-secondary text-sm leading-[1.55] text-muted-foreground">{episode.summary}</p> : null}
        {guestNames ? <div className="flex min-w-0 items-center gap-2.5 pt-1.5">
          {guestPhoto ? <Image alt="" className="size-7 rounded-pill object-cover shrink-0" height={28} sizes="28px" src={guestPhoto} width={28} /> : null}
          <p className="min-w-0 truncate font-secondary text-[13px] text-muted-foreground" title={guestNames}>
            com {"durationMinutes" in entry ? guestNames : <EpisodeGuestLinks guests={episode.guests} />}
          </p>
        </div> : null}
      </div>
    </article>
  );
}
