import Link from "next/link";
import { Fragment } from "react";

import { buildEpisodesUrl } from "../episode-list-query";
import type { EpisodeGuest } from "../types";

export function EpisodeGuestLinks({ guests }: { guests: readonly EpisodeGuest[] }) {
  return guests.map(({ id, name }, index) => (
    <Fragment key={id}>
      {index > 0 ? ", " : null}
      <Link className="hover:underline focus-visible:underline" href={buildEpisodesUrl({ guestId: id })}>
        {name}
      </Link>
    </Fragment>
  ));
}
