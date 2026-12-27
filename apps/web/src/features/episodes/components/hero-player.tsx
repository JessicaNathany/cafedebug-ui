import Image from "next/image";
import Link from "next/link";
import { Pause, SkipBack, SkipForward, Volume2 } from "lucide-react";

import { Button } from "@/components/ui/button";

import { episodeToTrack, toEpisodeSummary } from "../mappers";
import type { Episode, EpisodeSummary } from "../types";
import { EpisodeGuestAvatar } from "./episode-guest-avatar";
import { EpisodeNavigationStatus } from "./episode-navigation-status";
import { FeaturedPlayback } from "./featured-playback";

type HeroPlayerProps = {
  episode: Episode | EpisodeSummary;
};

export function HeroPlayer({ episode: entry }: HeroPlayerProps) {
  const episode = toEpisodeSummary(entry);
  const track = episodeToTrack(episode);
  const isLegacy = "durationMinutes" in entry;
  const durationLabel = !isLegacy && !track && episode.durationSeconds
    ? `${Math.ceil(episode.durationSeconds / 60)} min`
    : null;
  const episodeHref = `/episodes/${episode.slug}`;
  const guestNames = episode.guests.map(({ name }) => name).join(", ");
  const featuredGuest = episode.guests[0];
  const guestRole = episode.guests.length === 1 && featuredGuest
    ? [featuredGuest.jobTitle, featuredGuest.company].filter(Boolean).join(" · ")
    : undefined;
  const artwork = episode.artworkUrl ? (
    <Image
      alt={`Capa do episódio ${episode.number}: ${episode.title}`}
      className="object-cover"
      fill
      priority
      sizes="(max-width: 1023px) 100vw, 520px"
      src={episode.artworkUrl}
    />
  ) : null;

  return (
    <article aria-label="Player do episódio em destaque" className="w-full max-w-130 justify-self-center overflow-hidden rounded-[var(--radius-m)] border border-border bg-card text-card-foreground shadow-card lg:min-h-[559px]">
      <div className="relative h-60 overflow-hidden">
        {artwork && !isLegacy ? (
          <Link
            aria-label={`Abrir episódio ${episode.number}: ${episode.title}`}
            className="absolute inset-0 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
            href={episodeHref}
          >
            {artwork}
            <EpisodeNavigationStatus />
          </Link>
        ) : artwork}
        {episode.category ? <span className="pointer-events-none absolute left-5 top-5 rounded-pill bg-background/80 px-3 py-1.5 font-primary text-[11px] font-semibold tracking-[1px] text-primary">
          {episode.category}
        </span> : null}
        <span className="pointer-events-none absolute right-5 top-5 inline-flex items-center gap-1.5 rounded-pill bg-background/80 px-3 py-1.5 font-primary text-[11px] font-semibold tracking-[1px] text-foreground">
          <span aria-hidden className="size-2 rounded-pill bg-primary" />
          NOVO
        </span>
      </div>

      <div className="grid gap-4 p-6">
        <div className="flex items-center gap-2 font-secondary text-xs text-muted-foreground">
          <span className="font-primary font-semibold text-primary">EP {episode.number}</span>
          <span aria-hidden>·</span>
          <span>{episode.dateLabel}</span>
          {durationLabel ? (
            <>
              <span aria-hidden>·</span>
              <span>{durationLabel}</span>
            </>
          ) : null}
        </div>
        <h2 className="text-[21px] font-semibold leading-[1.3] text-foreground">
          {isLegacy ? episode.title : (
            <Link className="hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" href={episodeHref}>
              {episode.title}
              <EpisodeNavigationStatus />
            </Link>
          )}
        </h2>

        {featuredGuest ? <div className="flex items-center gap-2.5">
          <EpisodeGuestAvatar guest={featuredGuest} size={32} />
          <div className="grid min-w-0 gap-px">
            <p className="truncate text-sm font-medium text-foreground" title={guestNames}>com {guestNames}</p>
            {guestRole ? <p className="text-xs text-muted-foreground">{guestRole}</p> : null}
          </div>
        </div> : null}

        {isLegacy ? <div className="grid gap-3 border-t border-transparent pt-4">
          <div aria-label="Progresso do episódio: 18 minutos e 24 segundos de 48 minutos e 12 segundos" className="relative h-1.5 rounded-pill bg-secondary">
            <span aria-hidden className="absolute inset-y-0 left-0 w-[38.14%] rounded-pill bg-primary" />
            <span aria-hidden className="absolute left-[calc(38.14%-7px)] top-1/2 size-3.5 -translate-y-1/2 rounded-pill bg-primary" />
          </div>
          <div className="flex items-center justify-between font-primary text-xs text-muted-foreground">
            <span>18:24</span>
            <span>48:12</span>
          </div>

          <div className="flex items-center justify-between pt-1">
            <Button aria-disabled="true" aria-label="Velocidade de reprodução: uma vez" className="h-8 px-3 font-primary text-xs disabled:bg-secondary disabled:text-secondary-foreground disabled:opacity-100" disabled variant="secondary">
              1.0x
            </Button>
            <div className="flex items-center gap-5">
              <Button aria-disabled="true" aria-label="Voltar 15 segundos" className="bg-transparent text-muted-foreground hover:bg-transparent disabled:bg-transparent disabled:text-muted-foreground disabled:opacity-100" disabled size="icon" variant="ghost">
                <SkipBack aria-hidden size={20} />
              </Button>
              <Button aria-disabled="true" aria-label="Pausar episódio em reprodução" aria-pressed="true" className="h-13 w-13 disabled:bg-primary disabled:text-primary-foreground disabled:opacity-100" disabled size="icon" variant="primary">
                <Pause aria-hidden size={20} />
              </Button>
              <Button aria-disabled="true" aria-label="Avançar 15 segundos" className="bg-transparent text-muted-foreground hover:bg-transparent disabled:bg-transparent disabled:text-muted-foreground disabled:opacity-100" disabled size="icon" variant="ghost">
                <SkipForward aria-hidden size={20} />
              </Button>
            </div>
            <Button aria-disabled="true" aria-label="Controle de volume" className="bg-transparent text-muted-foreground hover:bg-transparent disabled:bg-transparent disabled:text-muted-foreground disabled:opacity-100" disabled size="icon" variant="ghost">
              <Volume2 aria-hidden size={20} />
            </Button>
          </div>
        </div> : track ? <FeaturedPlayback track={track} /> : null}
      </div>
    </article>
  );
}
