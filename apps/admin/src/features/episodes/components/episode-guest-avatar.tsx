function guestInitials(name: string) {
  const initials = name.split(/\s+/u).flatMap((word) => {
    const initial = word.match(/[\p{L}\p{N}]\p{M}*/u)?.[0];
    return initial ? [initial] : [];
  });
  const last = initials.length > 1 ? initials.at(-1) : "";
  return (initials[0] ? initials[0] + last : "?").toUpperCase();
}

export function EpisodeGuestAvatar({ name, muted = false, compact = false }: {
  name: string;
  muted?: boolean;
  compact?: boolean;
}) {
  const size = compact ? "size-6 text-[11px]" : "size-7 text-xs";
  const colors = muted
    ? "bg-[var(--color-guest-picker-border)] text-[color:var(--color-guest-picker-neutral-text)]"
    : "bg-[var(--color-guest-picker-avatar)] text-[color:var(--color-guest-picker-avatar-text)]";

  return (
    <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-full font-display font-semibold ${size} ${colors}`}>
      {guestInitials(name)}
    </span>
  );
}
