"use client";

import { useId, useState, type RefObject } from "react";
import { useQuery } from "@tanstack/react-query";
import { findGuests, type GuestProfile } from "@/features/guests/guest-api";
import { EpisodeGuestAvatar } from "./episode-guest-avatar";
import { EpisodeGuestIcon } from "./episode-guest-icon";

const focusClass = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring";
const fieldButtonClass =
  `inline-flex size-6 shrink-0 items-center justify-center rounded text-[color:var(--color-guest-picker-icon)] transition-colors hover:bg-[var(--color-guest-picker-divider)] hover:text-[color:var(--color-guest-picker-text)] ${focusClass}`;
const pageButtonClass =
  `inline-flex h-[34px] w-[26px] items-center justify-center rounded border border-[var(--color-guest-picker-border)] bg-surface-container-lowest text-[color:var(--color-guest-picker-muted)] transition-colors hover:bg-surface-neutral-soft aria-disabled:cursor-not-allowed aria-disabled:opacity-50 ${focusClass}`;

export function EpisodeGuestSearch({ ids, inputRef, onAdd, disabled }: {
  ids: number[];
  inputRef: RefObject<HTMLInputElement | null>;
  onAdd: (guest: GuestProfile) => void;
  disabled: boolean;
}) {
  const id = useId();
  const resultsId = `${id}-results`;
  const hintId = `${id}-hint`;
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const results = useQuery({
    queryKey: ["guests", search, "active", page],
    queryFn: () => findGuests(search, "active", page),
    enabled: open && !disabled
  });
  const data = results.data;
  const pageCount = Math.max(1, data?.pageCount ?? page);
  const totalCount = data?.totalCount ?? (pageCount === 1 ? data?.items.length : undefined);
  const previousDisabled = results.isPending || page <= 1;
  const nextDisabled = results.isPending || page >= pageCount;
  const fieldClass = open
    ? "rounded-lg border-[var(--color-guest-picker-accent)] bg-surface-container-lowest ring-2 ring-[color:var(--color-focus-ring)]"
    : "rounded-xl border-[var(--color-guest-picker-border)] bg-surface-neutral-soft focus-within:ring-2 focus-within:ring-focus-ring";

  function updateSearch(value: string) {
    setSearch(value);
    setPage(1);
    setOpen(true);
  }

  return (
    <div
      className="grid min-w-0 gap-2.5 text-[color:var(--color-guest-picker-text)]"
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
          setOpen(false);
        }
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.preventDefault();
          inputRef.current?.focus();
          setOpen(false);
        }
      }}
    >
      <div className={`flex min-w-0 items-center border pl-3 pr-2.5 transition-colors ${fieldClass}`}>
        <EpisodeGuestIcon
          className={open ? "text-[color:var(--color-guest-picker-accent-text)]" : "text-[color:var(--color-guest-picker-icon)]"}
          name="person_search"
          size={20}
        />
        <input
          aria-controls={open ? resultsId : undefined}
          aria-describedby={open ? undefined : hintId}
          aria-label="Add or search guest"
          className="min-w-0 flex-1 bg-transparent py-2.5 pl-2 pr-1 text-sm outline-none placeholder:text-[color:var(--color-guest-picker-icon)] disabled:cursor-not-allowed [&::-webkit-search-cancel-button]:hidden"
          onChange={(event) => updateSearch(event.target.value)}
          onClick={() => setOpen(true)}
          onFocus={() => setOpen(true)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              setOpen(true);
            }
          }}
          placeholder="Add or search guest..."
          ref={inputRef}
          type="search"
          value={search}
        />
        <div className="flex shrink-0 items-center gap-1">
          {open && search ? (
            <button
              aria-label="Clear search"
              className={fieldButtonClass}
              onClick={() => {
                updateSearch("");
                inputRef.current?.focus();
              }}
              type="button"
            >
              <EpisodeGuestIcon name="close" />
            </button>
          ) : null}
          <button
            aria-controls={open ? resultsId : undefined}
            aria-expanded={open}
            aria-label={open ? "Collapse guest search" : "Expand guest search"}
            className={fieldButtonClass}
            onClick={() => {
              if (!open) inputRef.current?.focus();
              setOpen(!open);
            }}
            type="button"
          >
            <EpisodeGuestIcon name={open ? "expand_less" : "expand_more"} size={20} />
          </button>
        </div>
      </div>

      {open ? (
        <div
          aria-busy={results.isPending}
          className="min-w-0 overflow-hidden rounded-[0.75rem] border border-[var(--color-guest-picker-border)] bg-surface-container-lowest shadow-float"
          id={resultsId}
        >
          <div className="flex flex-wrap items-center justify-between gap-x-2 border-b border-[var(--color-guest-picker-divider)] bg-surface-neutral-soft px-3 py-2 text-[11px] font-medium text-[color:var(--color-guest-picker-muted)]">
            <span className="font-display uppercase tracking-wider">Matching active guests</span>
            {data ? (
              <span role="status">
                {totalCount === undefined ? `${data.items.length} on this page` : `${totalCount} found`}
              </span>
            ) : null}
          </div>
          {results.isPending ? (
            <p className="px-3 py-3 text-sm text-[color:var(--color-guest-picker-muted)]" role="status">Loading guests…</p>
          ) : null}
          {results.isError ? (
            <p className="px-3 py-3 text-sm text-danger" role="alert">Unable to load guests.</p>
          ) : null}
          {data?.items.length === 0 ? (
            <p className="px-3 py-3 text-sm text-[color:var(--color-guest-picker-muted)]">No active guests found.</p>
          ) : null}
          {data?.items.length ? (
            <ul aria-label="Active guest results" className="divide-y divide-[var(--color-guest-picker-divider)]">
              {data.items.map((guest, index) => {
                const details = `#${guest.id}${guest.company ? ` · ${guest.company}` : ""}`;
                const assigned = ids.includes(guest.id);
                return (
                  <li className="flex min-w-0 items-center justify-between gap-2.5 px-3 py-2.5 transition-colors hover:bg-surface-neutral-soft" key={guest.id}>
                    <div className="flex min-w-0 items-center gap-2.5">
                      <EpisodeGuestAvatar name={guest.name} muted={index % 2 === 1} />
                      <div className="grid min-w-0">
                        <span className="truncate text-sm font-medium" title={guest.name}>{guest.name}</span>
                        <span className="truncate text-xs text-[color:var(--color-guest-picker-muted)]" title={details}>{details}</span>
                      </div>
                    </div>
                    <button
                      aria-label={assigned ? `${guest.name} already added` : `Add ${guest.name} (${details})`}
                      className={`inline-flex shrink-0 items-center gap-1 rounded-md bg-[var(--color-guest-picker-accent-soft)] px-2.5 py-1 text-xs font-medium text-[color:var(--color-guest-picker-accent-text)] transition-colors enabled:hover:bg-[var(--color-guest-picker-avatar)] disabled:cursor-not-allowed disabled:opacity-50 ${focusClass}`}
                      disabled={assigned}
                      onClick={() => {
                        inputRef.current?.focus();
                        onAdd(guest);
                      }}
                      type="button"
                    >
                      {assigned ? "Added" : (
                        <>
                          <EpisodeGuestIcon name="add" size={15} />
                          Add
                        </>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : null}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-guest-picker-divider)] bg-surface-neutral-soft px-3 py-2">
            <span className="text-xs text-[color:var(--color-guest-picker-muted)]">
              Page {page}{data ? ` of ${pageCount}` : ""}
            </span>
            <div className="flex items-center gap-1">
              <button
                aria-disabled={previousDisabled}
                aria-label="Previous guests"
                className={pageButtonClass}
                onClick={() => { if (!previousDisabled) setPage(page - 1); }}
                type="button"
              >
                <EpisodeGuestIcon name="chevron_left" />
              </button>
              <button
                aria-disabled={nextDisabled}
                aria-label="Next guests"
                className={pageButtonClass}
                onClick={() => { if (!nextDisabled) setPage(page + 1); }}
                type="button"
              >
                <EpisodeGuestIcon name="chevron_right" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <p className="text-xs text-[color:var(--color-guest-picker-muted)]" id={hintId}>
          Search active guests to assign to this episode.
        </p>
      )}
    </div>
  );
}
