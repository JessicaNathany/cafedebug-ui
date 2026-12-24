import Image from "next/image";

import type { EpisodeGuest } from "../types";

const avatarSizes = {
  28: "size-7 text-xs",
  32: "size-8 text-xs",
  48: "size-12 text-base",
  56: "size-14 text-lg"
};

function guestInitials(name: string) {
  const initials = name.split(/\s+/u).flatMap((word) => {
    const initial = word.match(/[\p{L}\p{N}]\p{M}*/u)?.[0];
    return initial ? [initial] : [];
  });
  const last = initials.length > 1 ? initials.at(-1) ?? "" : "";
  return (initials[0] ? initials[0] + last : "?").toUpperCase();
}

export function EpisodeGuestAvatar({ guest, size }: {
  guest: Pick<EpisodeGuest, "name" | "profilePhotoUrl">;
  size: keyof typeof avatarSizes;
}) {
  const shape = `shrink-0 rounded-pill ${avatarSizes[size]}`;

  return guest.profilePhotoUrl ? (
    <Image alt="" className={`${shape} object-cover`} height={size} sizes={`${size}px`} src={guest.profilePhotoUrl} width={size} />
  ) : (
    <span aria-hidden="true" className={`${shape} grid place-items-center bg-secondary font-primary font-semibold text-secondary-foreground`}>
      {guestInitials(guest.name)}
    </span>
  );
}
