"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { appRoutes } from "@/lib/routes";
import type { GuestSummary } from "@cafedebug/api-client";
import { EpisodeGuestAvatar } from "./episode-guest-avatar";
import { EpisodeGuestIcon } from "./episode-guest-icon";
import { EpisodeGuestSearch } from "./episode-guest-search";

const focusClass = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring";
const guestActionClass =
  `inline-flex size-6 shrink-0 items-center justify-center rounded text-[color:var(--color-guest-picker-muted)] transition-colors enabled:hover:bg-[var(--color-guest-picker-border)] enabled:hover:text-[color:var(--color-guest-picker-text)] disabled:text-[color:var(--color-guest-picker-icon)] disabled:opacity-40 [@media(pointer:coarse)]:size-10 ${focusClass}`;

type GuestActionFocus = {
  index: number;
  action: "up" | "down" | "remove";
};

export function EpisodeGuestPicker({ initialGuests, ids, onChange, disabled }: {
  initialGuests: GuestSummary[];
  ids: number[];
  onChange: (ids: number[]) => void;
  disabled: boolean;
}) {
  const headingId = useId();
  const [added, setAdded] = useState<GuestSummary[]>([]);
  const selectedGuestsRef = useRef<HTMLOListElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const pendingFocus = useRef<GuestActionFocus | null>(null);
  const guests = new Map([...added, ...initialGuests].map((guest) => [guest.id, guest]));

  useLayoutEffect(() => {
    const target = pendingFocus.current;
    if (!target) return;
    pendingFocus.current = null;
    const row = selectedGuestsRef.current?.children.item(target.index);
    const action = row?.querySelector<HTMLButtonElement>(
      `button[data-guest-action="${target.action}"]:enabled`
    );
    const fallback = row?.querySelector<HTMLButtonElement>("button:enabled");
    (action ?? fallback ?? searchInputRef.current)?.focus();
  }, [ids]);

  function move(index: number, direction: number) {
    const panel = [...ids];
    const destination = index + direction;
    const [guestId] = panel.splice(index, 1);
    if (guestId === undefined) return;
    panel.splice(destination, 0, guestId);
    pendingFocus.current = { index: destination, action: direction < 0 ? "up" : "down" };
    onChange(panel);
  }

  function remove(id: number, index: number) {
    pendingFocus.current = { index: Math.min(index, ids.length - 2), action: "remove" };
    onChange(ids.filter((guestId) => guestId !== id));
  }

  return (
    <fieldset aria-labelledby={headingId} className="min-w-0 border-b border-outline-variant/60 pb-6 text-[color:var(--color-guest-picker-text)]" disabled={disabled}>
      <div className="grid min-w-0 gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
          <h2 className="font-display text-sm font-semibold" id={headingId}>Episode guests</h2>
          <Link
            className={`rounded-sm text-xs font-medium text-[color:var(--color-guest-picker-accent-text)] underline underline-offset-4 transition-opacity hover:opacity-80 ${focusClass}`}
            href={appRoutes.guests}
            rel="noopener"
            target="_blank"
          >
            Manage guest profiles
          </Link>
        </div>
        {ids.length ? (
          <ol aria-label="Guest order" className="grid min-w-0 gap-1.5" ref={selectedGuestsRef}>
            {ids.map((id, index) => {
              const guest = guests.get(id);
              const name = guest?.name?.trim() || `Guest #${id}`;
              return (
                <li
                  className="flex min-w-0 flex-wrap items-center gap-2 rounded-xl border border-[var(--color-guest-picker-border)] bg-surface-neutral-soft px-3 py-2"
                  key={id}
                >
                  <div className="flex min-w-0 flex-[1_1_7rem] items-center gap-2.5">
                    <EpisodeGuestAvatar compact muted={guest?.isRetired === true} name={guest?.name ?? ""} />
                    <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1">
                      <span className="min-w-0 max-w-full break-words text-sm font-medium">
                        {name}
                      </span>
                      {guest?.isRetired ? (
                        <span className="rounded bg-[var(--color-guest-picker-border)] px-1.5 py-0.5 text-[10px] font-medium leading-4 text-[color:var(--color-guest-picker-neutral-text)]">
                          Retired
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <div className="ml-auto flex max-w-full flex-wrap items-center justify-end gap-0.5">
                    <button
                      aria-label={`Move ${name} up`}
                      className={guestActionClass}
                      data-guest-action="up"
                      disabled={index === 0}
                      onClick={() => move(index, -1)}
                      title="Move up"
                      type="button"
                    >
                      <EpisodeGuestIcon name="keyboard_arrow_up" />
                    </button>
                    <button
                      aria-label={`Move ${name} down`}
                      className={guestActionClass}
                      data-guest-action="down"
                      disabled={index === ids.length - 1}
                      onClick={() => move(index, 1)}
                      title="Move down"
                      type="button"
                    >
                      <EpisodeGuestIcon name="keyboard_arrow_down" />
                    </button>
                    <button
                      aria-label={`Remove ${name}`}
                      className={`${guestActionClass} enabled:hover:bg-[var(--color-guest-picker-accent-soft)] enabled:hover:text-danger`}
                      data-guest-action="remove"
                      onClick={() => remove(id, index)}
                      title="Remove guest"
                      type="button"
                    >
                      <EpisodeGuestIcon name="close" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ol>
        ) : null}

        <EpisodeGuestSearch
          disabled={disabled}
          ids={ids}
          inputRef={searchInputRef}
          onAdd={(guest) => {
            setAdded((previous) => [...previous.filter((item) => item.id !== guest.id), guest]);
            onChange([...ids, guest.id]);
          }}
        />
      </div>
    </fieldset>
  );
}
