import Link from "next/link";
import Image from "next/image";
import { buildEpisodesUrl } from "../episode-list-query";
import type { EpisodeGuest } from "../types";

export function EpisodeGuestCard({ guests }: { guests: EpisodeGuest[] }) {
  if (!guests.length) return null;
  return (
    <section aria-labelledby="episode-guest-title" className="grid gap-4 rounded-m border border-border bg-card p-6">
      <h2 className="font-primary text-xs font-semibold tracking-widest text-muted-foreground" id="episode-guest-title">
        Sobre os convidados
      </h2>
      <ul className="grid gap-5">
        {guests.map((guest) => (
          <li className="grid gap-2" key={guest.id}>
            <div className="flex items-center gap-3">
              {guest.profilePhotoUrl ? (
                <Image alt="" className="size-14 rounded-pill object-cover" height={56} src={guest.profilePhotoUrl} unoptimized width={56} />
              ) : null}
              <div>
                <Link className="font-semibold hover:underline" href={buildEpisodesUrl({ guestId: guest.id })}>{guest.name}</Link>
                <p className="text-sm text-muted-foreground">{[guest.jobTitle, guest.company].filter(Boolean).join(" · ")}</p>
              </div>
            </div>
            {guest.shortDescription ? <p className="text-sm text-muted-foreground">{guest.shortDescription}</p> : null}
            <div className="flex gap-3 text-sm">
              {guest.linkedInUrl ? <a className="underline" href={guest.linkedInUrl} rel="noreferrer" target="_blank">LinkedIn</a> : null}
              {guest.gitHubUrl ? <a className="underline" href={guest.gitHubUrl} rel="noreferrer" target="_blank">GitHub</a> : null}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
