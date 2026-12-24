import Image from "next/image";
import { CalendarDays, Timer } from "lucide-react";

import { env } from "@/lib/env";

import { PlayButton } from "./play-button";
import { EpisodeGuestLinks } from "./episode-guest-links";
import { EpisodeHeroActions } from "./episode-hero-actions";
import type { PublicEpisodeDetail } from "../types";

type EpisodeHeroProps = {
  episode: PublicEpisodeDetail;
};

export function EpisodeHero({ episode }: EpisodeHeroProps) {
  const canonicalUrl = new URL(`/episodes/${episode.slug}`, env.NEXT_PUBLIC_SITE_URL).href;
  const guestNames = episode.guests.map(({ name }) => name).join(", ");
  const featuredGuest = episode.guests[0];
  const guestRole = episode.guests.length === 1 && featuredGuest
    ? [featuredGuest.jobTitle, featuredGuest.company].filter(Boolean).join(" · ")
    : undefined;

  return (
    <section className="grid min-w-0 grid-cols-1 gap-8 lg:grid-cols-[380px_minmax(0,1fr)] lg:gap-11">
      {episode.artworkUrl ? <div className="relative aspect-square overflow-hidden rounded-m border border-border">
        <Image alt={`Capa do episódio ${episode.number}: ${episode.title}`} className="object-cover" fill sizes="(max-width: 768px) 100vw, 380px" src={episode.artworkUrl} />
      </div> : null}

      <div className="flex min-w-0 flex-col lg:col-start-2">
        {episode.category ? <span className="inline-flex h-8 w-fit items-center rounded-pill bg-info px-3 font-primary text-[11px] font-semibold tracking-[0.15em] text-info-foreground">{episode.category}</span> : null}
        <p className="mt-4 font-primary text-[13px] font-semibold uppercase tracking-[0.15em] text-muted-foreground">EPISÓDIO {episode.number}</p>
        <h1 className="mt-3 break-words font-primary text-3xl font-bold leading-[1.2] text-foreground md:text-[38px]">{episode.title}</h1>

        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 font-secondary text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-2"><CalendarDays aria-hidden size={16} />{episode.dateLabel}</span>
          {episode.durationSeconds ? <span className="inline-flex items-center gap-2"><Timer aria-hidden size={16} />{Math.ceil(episode.durationSeconds / 60)} min</span> : null}
        </div>

        {guestNames ? <div className="mt-5 flex items-center gap-3">
          {featuredGuest?.profilePhotoUrl ? <Image alt="" className="size-12 shrink-0 rounded-pill object-cover" height={48} sizes="48px" src={featuredGuest.profilePhotoUrl} width={48} /> : null}
          <div className="min-w-0 font-secondary">
            <p className="truncate text-[15px] font-semibold text-foreground" title={guestNames}>
              <EpisodeGuestLinks guests={episode.guests} />
            </p>
            {guestRole ? <p className="truncate text-[13px] text-muted-foreground">{guestRole}</p> : null}
          </div>
        </div> : null}

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <PlayButton className="h-12 w-[215px] gap-2 font-secondary text-sm font-semibold" episode={episode} iconSize={18} label="Reproduzir episódio" />
          <EpisodeHeroActions canonicalUrl={canonicalUrl} episode={{ title: episode.title, ...(episode.summary ? { summary: episode.summary } : {}) }} key={episode.slug} />
        </div>
      </div>
    </section>
  );
}
