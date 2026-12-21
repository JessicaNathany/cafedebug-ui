"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { normalizeApiError, type NormalizedApiError } from "@cafedebug/api-client";
import { changeGuestStatus, deleteGuest, findGuests, getGuest, guestProfileSchema, saveGuest, type GuestProfile } from "./guest-api";

const fields = [
  ["name", "Name", 150],
  ["profilePhotoUrl", "Profile photo URL", 2000],
  ["jobTitle", "Job title", 100],
  ["company", "Company", 150],
  ["linkedInUrl", "LinkedIn URL", 500],
  ["gitHubUrl", "GitHub URL", 500],
  ["shortDescription", "Short description", 1000]
] as const;
const inputClass = "w-full rounded-lg border border-outline-variant bg-surface px-3 py-2";
const buttonClass = "rounded-lg border border-outline-variant px-3 py-2 text-sm disabled:opacity-50";

export function GuestManager() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("active");
  const [page, setPage] = useState(1);
  const [editor, setEditor] = useState<GuestProfile | "new" | null>(null);
  const [error, setError] = useState<NormalizedApiError | null>(null);
  const [draft, setDraft] = useState<Partial<GuestProfile>>({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const guests = useQuery({ queryKey: ["guests", search, status, page], queryFn: () => findGuests(search, status, page) });
  const candidates = error?.code === "Guest.DuplicateConfirmationRequired"
    ? (error.candidates ?? []).map((candidate) => guestProfileSchema.safeParse(candidate))
        .flatMap((candidate) => candidate.success ? [candidate.data] : [])
    : null;

  async function perform(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    setNotice("");
    try {
      await action();
    } catch (failure) {
      setError(normalizeApiError(failure));
    } finally {
      setBusy(false);
    }
  }

  function open(guest: GuestProfile | "new") {
    setEditor(guest);
    setDraft(guest === "new" ? {} : guest);
    setError(null);
  }

  function save(confirmedDuplicateIds?: number[]) {
    if (!editor) return;
    const current = editor === "new" ? undefined : editor;
    const profile = Object.fromEntries(fields.flatMap(([key]) => {
      const value = draft[key]?.trim() || null;
      return current ? value === current[key] ? [] : [[key, value]] : [[key, value]];
    }));
    void perform(async () => {
      const saved = await saveGuest(current?.id, {
        ...profile,
        ...(current ? { version: current.version } : {}),
        ...(confirmedDuplicateIds === undefined ? {} : { confirmedDuplicateIds })
      });
      open(saved);
      setNotice("Guest saved.");
      await queryClient.invalidateQueries({ queryKey: ["guests"] });
    });
  }

  return (
    <section className="mx-auto grid max-w-6xl gap-6 px-6 py-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-3xl font-semibold">Guest profiles</h1>
        <button className={buttonClass} disabled={busy} onClick={() => open("new")} type="button">New guest</button>
      </header>
      <form className="flex flex-wrap items-end gap-3" onSubmit={(event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setSearch(String(new FormData(event.currentTarget).get("search") ?? "").trim());
        setPage(1);
      }}>
        <label>Find by name<input className={inputClass} name="search" type="search" /></label>
        <label>Status<select className={inputClass} value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
          <option value="active">Active</option><option value="retired">Retired</option><option value="all">All</option>
        </select></label>
        <button className={buttonClass} type="submit">Search</button>
      </form>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-3">
          {guests.isPending ? <p role="status">Loading guests…</p> : null}
          {guests.isError ? <p role="alert">{normalizeApiError(guests.error).detail}</p> : null}
          {guests.data?.items.length === 0 ? <p>No matching guest profiles.</p> : null}
          <ul aria-label="Guest profiles" className="divide-y divide-outline-variant rounded-lg border border-outline-variant">
            {guests.data?.items.map((guest) => (
              <li key={guest.id}>
                <button className="grid w-full gap-1 px-4 py-3 text-left hover:bg-surface-container-low" disabled={busy} type="button"
                  onClick={() => void perform(async () => open(await getGuest(guest.id)))}>
                  <span className="font-semibold">{guest.name}</span>
                  <span className="text-sm text-on-surface-variant">{[guest.jobTitle, guest.company, `#${guest.id}`, guest.isRetired ? "Retired" : "Active"].filter(Boolean).join(" · ")}</span>
                </button>
              </li>
            ))}
          </ul>
          <div className="flex items-center gap-3">
            <button className={buttonClass} disabled={page <= 1} onClick={() => setPage(page - 1)} type="button">Previous</button>
            <span>Page {page}</span>
            <button className={buttonClass} disabled={page >= (guests.data?.pageCount ?? 0)} onClick={() => setPage(page + 1)} type="button">Next</button>
          </div>
        </div>
        <div className="space-y-4">
          {notice ? <p role="status">{notice}</p> : null}
          {error ? <div className="rounded-lg border border-danger p-3" role="alert">
            <p>{error.detail}</p>
            {Object.entries(error.fieldErrors ?? {}).map(([key, messages]) => <p key={key}>{key} · {messages.join(" ")}</p>)}
            {error.appearanceCount !== undefined ? <p>Credited episodes: {error.appearanceCount}</p> : null}
            {error.code === "Guest.VersionConflict" && editor && editor !== "new" ? (
              <button className={buttonClass} onClick={() => void perform(async () => open(await getGuest(editor.id)))} type="button">Reload guest</button>
            ) : null}
          </div> : null}
          {editor ? (
            <form className="grid gap-4 rounded-lg border border-outline-variant p-5" onSubmit={(event) => { event.preventDefault(); save(); }}>
              <h2 className="text-xl font-semibold">{editor === "new" ? "New guest" : `Edit guest #${editor.id}`}</h2>
              {fields.map(([key, label, maxLength]) => {
                const props = {
                  className: inputClass,
                  name: key,
                  maxLength,
                  disabled: busy,
                  value: draft[key] ?? "",
                  onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
                    setDraft({ ...draft, [key]: event.target.value });
                    setError(null);
                  }
                };
                return <label key={key}>{label}{key === "shortDescription" ? <textarea {...props} rows={3} /> :
                  <input {...props} required={key === "name"} type={key.endsWith("Url") ? "url" : "text"} />}</label>;
              })}
              {candidates ? (
                <section aria-label="Possible matches" className="grid gap-2 rounded-lg border border-outline-variant p-3">
                  <h3 className="font-semibold">Review possible matches</h3>
                  <ul className="grid gap-2">{candidates.map((guest) => (
                    <li key={guest.id}>
                      {guest.name} (#{guest.id}{guest.isRetired ? ", retired" : ""}) {guest.company ?? ""}
                      <button className={buttonClass} disabled={busy} onClick={() => void perform(async () => open(await getGuest(guest.id)))} type="button">Open existing profile #{guest.id}</button>
                    </li>
                  ))}</ul>
                  <button className={buttonClass} disabled={busy} onClick={() => save(candidates.length ? candidates.map((guest) => guest.id) : undefined)} type="button">
                    {candidates.length === 0 ? "Retry without confirmation" : editor === "new" ? "Create a separate guest" : "Confirm these are different people"}
                  </button>
                </section>
              ) : null}
              <div className="flex flex-wrap gap-2">
                <button className={buttonClass} disabled={busy || candidates !== null} type="submit">Save guest</button>
                {editor !== "new" ? <>
                  <Link className={buttonClass} href={`/episodes?guestId=${editor.id}`}>Credited episodes</Link>
                  <button className={buttonClass} disabled={busy} type="button" onClick={() => void perform(async () => {
                    const current = await changeGuestStatus(editor);
                    open(current);
                    setNotice(current.isRetired ? "Guest retired." : "Guest reactivated.");
                    await queryClient.invalidateQueries({ queryKey: ["guests"] });
                  })}>{editor.isRetired ? "Reactivate guest" : "Retire guest"}</button>
                  <button className={buttonClass} disabled={busy} type="button" onClick={() => {
                    if (!window.confirm(`Permanently delete ${editor.name}?`)) return;
                    void perform(async () => {
                      await deleteGuest(editor);
                      setEditor(null);
                      setNotice("Guest deleted.");
                      await queryClient.invalidateQueries({ queryKey: ["guests"] });
                    });
                  }}>Delete guest</button>
                </> : null}
              </div>
            </form>
          ) : null}
        </div>
      </div>
    </section>
  );
}
