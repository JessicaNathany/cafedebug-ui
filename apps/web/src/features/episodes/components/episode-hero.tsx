import Image from "next/image";
import { CalendarDays, Headphones, Timer } from "lucide-react";

import { PlayButton } from "./play-button";
import { EpisodeHeroActions } from "./episode-hero-actions";
import { EpisodeGuestLinks } from "./episode-guest-links";
import type { Episode } from "../types";

type EpisodeHeroProps = {
  episode: Episode;
};

export function EpisodeHero({ episode }: EpisodeHeroProps) {
  return (
    <section className="grid min-w-0 grid-cols-1 gap-8 lg:grid-cols-[380px_minmax(0,1fr)] lg:gap-11">
      <div className="relative aspect-square overflow-hidden rounded-m border border-border">
        <Image alt={`Capa do episódio ${episode.number}: ${episode.title}`} className="object-cover" fill sizes="(max-width: 768px) 100vw, 380px" src={episode.artworkUrl} unoptimized />
      </div>

      <div className="flex min-w-0 flex-col">
        <span className="inline-flex h-8 w-fit items-center rounded-pill bg-info px-3 font-primary text-[11px] font-semibold tracking-[0.15em] text-info-foreground">{episode.category}</span>
        <p className="mt-4 font-primary text-[13px] font-semibold uppercase tracking-[0.15em] text-muted-foreground">EPISÓDIO {episode.number}</p>
        <h1 className="mt-3 font-primary text-3xl font-bold leading-[1.2] text-foreground md:text-[38px]">{episode.title}</h1>

        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 font-secondary text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-2"><CalendarDays aria-hidden size={16} />{episode.dateLabel}</span>
          {episode.durationLabel ? (
            <span className="inline-flex items-center gap-2"><Timer aria-hidden size={16} />{episode.durationLabel}</span>
          ) : null}
          <span className="inline-flex items-center gap-2"><Headphones aria-hidden size={16} />{episode.plays}</span>
        </div>

        <EpisodeGuestLinks guests={episode.guests} />

        <div className="mt-6 flex flex-wrap items-center gap-3">
          {episode.audioUrl ? (
            <PlayButton className="h-12 w-[215px] gap-2 font-secondary text-sm font-semibold" episode={episode} iconSize={18} label="Reproduzir episódio" />
          ) : (
            <span className="font-secondary text-sm text-muted-foreground">Áudio indisponível</span>
          )}
          <EpisodeHeroActions episode={episode} />
        </div>
      </div>
    </section>
  );
}
