"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import type { GuestSummary } from "@cafedebug/api-client";
import { findGuests } from "@/features/guests/guest-api";

const buttonClass = "rounded-lg border border-outline-variant px-2 py-1 text-sm disabled:opacity-50";

export function EpisodeGuestPicker({ initialGuests, ids, onChange, disabled }: {
  initialGuests: GuestSummary[];
  ids: number[];
  onChange: (ids: number[]) => void;
  disabled: boolean;
}) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [added, setAdded] = useState<GuestSummary[]>([]);
  const results = useQuery({ queryKey: ["guests", search, "active", page], queryFn: () => findGuests(search, "active", page) });
  const guests = new Map([...added, ...initialGuests].map((guest) => [guest.id, guest]));

  function move(index: number, direction: number) {
    const panel = [...ids];
    const destination = index + direction;
    const [guestId] = panel.splice(index, 1);
    if (guestId === undefined) return;
    panel.splice(destination, 0, guestId);
    onChange(panel);
  }

  return (
    <fieldset className="grid gap-3 rounded-xl border border-outline-variant p-4" disabled={disabled}>
      <legend className="px-2 text-sm font-semibold">Episode guests</legend>
      <Link className="w-fit text-primary underline" href="/episodes/guests" target="_blank" rel="noopener">Manage guest profiles</Link>
      {ids.length === 0 ? <p className="text-sm">No guests assigned.</p> : null}
      <ol aria-label="Guest order" className="grid gap-2">
        {ids.map((id, index) => {
          const guest = guests.get(id);
          const name = guest?.name ?? `Guest #${id}`;
          return (
            <li className="grid gap-1 rounded-lg bg-surface-container-low p-2" key={id}>
              <span>{name}{guest?.isRetired ? " (retired)" : ""}</span>
              <div className="flex flex-wrap gap-1">
                <button aria-label={`Move ${name} up`} className={buttonClass} disabled={index === 0} onClick={() => move(index, -1)} type="button">Up</button>
                <button aria-label={`Move ${name} down`} className={buttonClass} disabled={index === ids.length - 1} onClick={() => move(index, 1)} type="button">Down</button>
                <button aria-label={`Remove ${name}`} className={buttonClass} onClick={() => onChange(ids.filter((guestId) => guestId !== id))} type="button">Remove</button>
              </div>
            </li>
          );
        })}
      </ol>
      <label>Find active guests<input className="block w-full rounded-lg border border-outline-variant bg-surface px-3 py-2" type="search" value={search}
        onChange={(event) => { setSearch(event.target.value); setPage(1); }} /></label>
      {results.isPending ? <p role="status">Loading guests…</p> : null}
      {results.isError ? <p role="alert">Unable to load guests.</p> : null}
      {results.data?.items.length === 0 ? <p className="text-sm">No active guests found.</p> : null}
      <ul aria-label="Active guest results" className="grid gap-1">
        {results.data?.items.map((guest) => (
          <li key={guest.id}>
            <button type="button" className={buttonClass} disabled={ids.includes(guest.id)} onClick={() => {
              setAdded((previous) => [...previous.filter((item) => item.id !== guest.id), guest]);
              onChange([...ids, guest.id]);
            }}>Add {guest.name} (#{guest.id}){guest.company ? ` · ${guest.company}` : ""}</button>
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        <button className={buttonClass} disabled={page <= 1} onClick={() => setPage(page - 1)} type="button">Previous guests</button>
        <button className={buttonClass} disabled={page >= (results.data?.pageCount ?? 0)} onClick={() => setPage(page + 1)} type="button">Next guests</button>
      </div>
    </fieldset>
  );
}
