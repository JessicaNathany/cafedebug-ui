"use client";

import { useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import type { GuestSummary } from "@cafedebug/api-client";
import { findGuests } from "@/features/guests/guest-api";

const focusClass = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring";
const buttonClass =
  `min-h-9 rounded-full border border-outline-variant bg-surface-container-lowest px-3 py-1.5 text-xs font-semibold text-on-surface transition-colors enabled:hover:bg-surface-container disabled:cursor-not-allowed disabled:opacity-50 ${focusClass}`;
const guestActionClass =
  `inline-flex size-10 shrink-0 items-center justify-center rounded-lg text-on-surface-variant transition-colors enabled:hover:bg-surface-container enabled:hover:text-on-surface disabled:opacity-40 ${focusClass}`;
const messageClass = "rounded-xl bg-surface-neutral-soft px-4 py-3 text-sm";

type GuestActionFocus = {
  index: number;
  action: "up" | "down" | "remove";
};

function guestInitials(name: string) {
  const initials = name.split(/\s+/u).flatMap((word) => {
    const initial = word.match(/[\p{L}\p{N}]\p{M}*/u)?.[0];
    return initial ? [initial] : [];
  });
  const lastInitial = initials.length > 1 ? initials.at(-1) : "";
  return (initials[0] ? initials[0] + lastInitial : "?").toUpperCase();
}

export function EpisodeGuestPicker({ initialGuests, ids, onChange, disabled }: {
  initialGuests: GuestSummary[];
  ids: number[];
  onChange: (ids: number[]) => void;
  disabled: boolean;
}) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [added, setAdded] = useState<GuestSummary[]>([]);
  const selectedGuestsRef = useRef<HTMLOListElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const pendingFocus = useRef<GuestActionFocus | null>(null);
  const results = useQuery({ queryKey: ["guests", search, "active", page], queryFn: () => findGuests(search, "active", page) });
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
    <fieldset className="min-w-0 border-b border-outline-variant/60 pb-6" disabled={disabled}>
      <legend className="font-display text-base font-semibold tracking-tight text-on-surface">
        Episode guests
      </legend>
      <div className="grid min-w-0 gap-4 pt-2">
        <Link
          className={`w-fit rounded-sm text-sm font-medium text-on-surface-variant underline underline-offset-4 transition-colors hover:text-primary-strong ${focusClass}`}
          href="/episodes/guests"
          rel="noopener"
          target="_blank"
        >
          Manage guest profiles
        </Link>

        {ids.length === 0 ? (
          <p className={`${messageClass} text-on-surface-variant`}>No guests assigned.</p>
        ) : (
          <ol aria-label="Guest order" className="grid min-w-0 gap-1.5" ref={selectedGuestsRef}>
            {ids.map((id, index) => {
              const guest = guests.get(id);
              const name = guest?.name?.trim() || `Guest #${id}`;
              const initialsColor = guest?.isRetired
                ? "bg-surface-container-high text-on-surface"
                : "bg-primary-container text-on-primary-container";
              return (
                <li
                  className="flex min-w-0 flex-wrap items-center gap-1 rounded-xl border border-outline-variant/70 bg-surface-neutral-soft px-2 py-1"
                  key={id}
                >
                  <div className="flex min-w-0 flex-[1_1_7rem] items-center gap-2">
                    <span
                      aria-hidden="true"
                      className={`grid size-7 shrink-0 place-items-center rounded-full text-[10px] font-semibold ${initialsColor}`}
                    >
                      {guestInitials(guest?.name ?? "")}
                    </span>
                    <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1">
                      <span className="min-w-0 max-w-full break-words text-sm font-medium text-on-surface">
                        {name}
                      </span>
                      {guest?.isRetired ? (
                        <span className="rounded-full bg-surface-container-high px-1 text-[10px] font-medium leading-4 text-on-surface">
                          Retired
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <div className="ml-auto flex max-w-full flex-wrap items-center justify-end">
                    <button
                      aria-label={`Move ${name} up`}
                      className={guestActionClass}
                      data-guest-action="up"
                      disabled={index === 0}
                      onClick={() => move(index, -1)}
                      title="Move up"
                      type="button"
                    >
                      <span aria-hidden="true" className="material-symbols-outlined text-[18px]">
                        keyboard_arrow_up
                      </span>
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
                      <span aria-hidden="true" className="material-symbols-outlined text-[18px]">
                        keyboard_arrow_down
                      </span>
                    </button>
                    <button
                      aria-label={`Remove ${name}`}
                      className={guestActionClass}
                      data-guest-action="remove"
                      onClick={() => remove(id, index)}
                      title="Remove guest"
                      type="button"
                    >
                      <span aria-hidden="true" className="material-symbols-outlined text-[18px]">
                        close
                      </span>
                    </button>
                  </div>
                </li>
              );
            })}
          </ol>
        )}

        <div className="grid min-w-0 gap-2">
          <label className="grid min-w-0 gap-2">
            <span className="text-sm font-semibold tracking-tight text-on-surface">Find active guests</span>
            <span className="relative block">
              <span
                aria-hidden="true"
                className="material-symbols-outlined pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[18px] text-on-surface-variant"
              >
                search
              </span>
              <input
                className="w-full rounded-xl border border-outline-variant bg-surface-neutral-soft py-2.5 pl-10 pr-4 text-sm text-on-surface outline-none transition focus:border-primary focus:ring-2 focus:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-50"
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                ref={searchInputRef}
                type="search"
                value={search}
              />
            </span>
          </label>
          {results.isPending ? (
            <p className={`${messageClass} text-on-surface-variant`} role="status">Loading guests…</p>
          ) : null}
          {results.isError ? (
            <p className={`${messageClass} text-danger`} role="alert">Unable to load guests.</p>
          ) : null}
          {results.data?.items.length === 0 ? (
            <p className={`${messageClass} text-on-surface-variant`}>No active guests found.</p>
          ) : null}
          {results.data?.items.length ? (
            <ul aria-label="Active guest results" className="grid min-w-0 gap-2">
              {results.data.items.map((guest) => {
                const details = `#${guest.id}${guest.company ? ` · ${guest.company}` : ""}`;
                return (
                  <li className="min-w-0" key={guest.id}>
                    <button
                      aria-label={`Add ${guest.name} (${details})`}
                      className={`flex w-full items-center justify-between gap-3 rounded-xl border border-outline-variant px-4 py-2.5 text-left transition-colors enabled:hover:bg-surface-neutral-soft disabled:cursor-not-allowed disabled:opacity-50 ${focusClass}`}
                      disabled={ids.includes(guest.id)}
                      onClick={() => {
                        setAdded((previous) => [...previous.filter((item) => item.id !== guest.id), guest]);
                        onChange([...ids, guest.id]);
                      }}
                      type="button"
                    >
                      <span className="min-w-0 break-words">
                        <span className="block text-sm font-semibold text-on-surface">{guest.name}</span>
                        <span className="block text-xs text-on-surface-variant">{details}</span>
                      </span>
                      <span className="shrink-0 text-xs font-semibold text-primary-strong">Add</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-2">
          <button className={buttonClass} disabled={page <= 1} onClick={() => setPage(page - 1)} type="button">
            Previous guests
          </button>
          <button className={buttonClass} disabled={page >= (results.data?.pageCount ?? 0)} onClick={() => setPage(page + 1)} type="button">
            Next guests
          </button>
        </div>
      </div>
    </fieldset>
  );
}
