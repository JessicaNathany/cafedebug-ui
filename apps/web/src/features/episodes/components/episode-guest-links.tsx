import Image from "next/image";
import Link from "next/link";
import { buildEpisodesUrl } from "../episode-list-query";
import type { EpisodeGuest } from "../types";

export function EpisodeGuestLinks({ guests }: { guests: EpisodeGuest[] }) {
  if (!guests.length) return null;

  return (
    <ul aria-label="Convidados" className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted-foreground">
      {guests.map((guest) => (
        <li key={guest.id}>
          <Link className="inline-flex items-center gap-2 hover:underline" href={buildEpisodesUrl({ guestId: guest.id })}>
            {guest.profilePhotoUrl ? (
              <Image alt="" className="size-7 rounded-pill object-cover" height={28} src={guest.profilePhotoUrl} unoptimized width={28} />
            ) : null}
            {guest.name}
          </Link>
        </li>
      ))}
    </ul>
  );
}
