"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { normalizeApiError } from "@cafedebug/api-client";
import { appRoutes } from "@/lib/routes";
import { useGuestList } from "../hooks/use-guest-list";
import { GuestAvatar } from "./guest-avatar";
import { GuestAppearances } from "./guest-appearances";
import { GuestStatusBadge } from "./guest-status-badge";
const button =
  "inline-flex min-h-10 items-center justify-center rounded-lg border border-outline-variant/60 px-4 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50";
const iconButton =
  "inline-flex size-9 shrink-0 items-center justify-center rounded-md text-on-surface-variant hover:bg-surface-container hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50";
function ListIcon({ name }: { name: string }) {
  return (
    <span
      aria-hidden="true"
      className="material-symbols-outlined !text-[18px] !leading-none"
    >
      {name}
    </span>
  );
}

export function GuestListPage() {
  const list = useGuestList();
  const [input, setInput] = useState("");
  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    list.setSearch(input.trim());
  }
  const items = list.query.data?.items ?? [];
  return (
    <div className="space-y-6 text-on-surface">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">Manage Guests</h1>
          <p className="mt-2 text-sm text-on-surface-variant">
            Create, edit, and organize guest profiles across episodes.
          </p>
        </div>
        <Link
          className={`${button} gap-2 border-primary bg-primary text-on-primary hover:bg-primary-strong`}
          href={appRoutes.newGuest}
        >
          <ListIcon name="person_add" /> New Guest
        </Link>
      </header>
      <div className="flex flex-wrap items-center gap-3">
        <form
          className="flex w-full min-w-0 items-center rounded-lg border border-outline-variant/60 bg-surface-container-lowest px-2 shadow-ambient focus-within:ring-2 focus-within:ring-focus-ring sm:w-auto sm:flex-1"
          onSubmit={search}
        >
          <label className="sr-only" htmlFor="guest-search">
            Search guests by name
          </label>
          <button
            aria-label="Search"
            title="Search"
            className={iconButton}
            type="submit"
          >
            <ListIcon name="search" />
          </button>
          <input
            className="min-w-0 flex-1 bg-transparent px-2 py-3 text-sm placeholder:text-on-surface-variant focus:outline-none"
            id="guest-search"
            onChange={(event) => {
              const value = event.target.value;
              setInput(value);
              if (!value.trim() && list.search) list.setSearch("");
            }}
            placeholder="Search guests by name…"
            type="search"
            value={input}
          />
        </form>
        <div
          aria-label="Guest status filter"
          className="flex rounded-lg border border-outline-variant/60 bg-surface-container-lowest p-1"
          role="group"
        >
          {["all", "active", "retired"].map((status) => (
            <button
              aria-pressed={list.status === status}
              className={`rounded-md px-4 py-1.5 text-xs capitalize focus-visible:ring-2 focus-visible:ring-focus-ring ${list.status === status ? "bg-on-surface font-semibold text-surface dark:bg-surface-container-highest dark:text-on-surface" : "text-on-surface-variant"}`}
              key={status}
              onClick={() => list.setStatus(status)}
              type="button"
            >
              {status}
            </button>
          ))}
        </div>
      </div>
      {list.notice ? (
        <p className="[overflow-wrap:anywhere]" role="status">
          {list.notice}
        </p>
      ) : null}
      {list.error ? (
        <p className="text-danger [overflow-wrap:anywhere]" role="alert">
          {list.error.detail}
          {list.error.code === "Guest.VersionConflict" && (
            <> Review the latest status before trying again.</>
          )}
        </p>
      ) : null}
      {list.query.isPending ? <p role="status">Loading guests…</p> : null}
      {list.query.isError ? (
        <div className="[overflow-wrap:anywhere]" role="alert">
          <p>{normalizeApiError(list.query.error).detail}</p>
          <button
            className={`${button} mt-2`}
            onClick={() => void list.query.refetch()}
            type="button"
          >
            Retry
          </button>
        </div>
      ) : null}
      {list.query.isSuccess ? (
        <div className="overflow-hidden rounded-lg border border-outline-variant/60 bg-surface-container-lowest shadow-ambient">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] table-fixed text-left text-sm">
              <colgroup>
                <col />
                <col className="w-32" />
                <col className="w-44" />
                <col className="w-32" />
              </colgroup>
              <thead className="bg-table-header-surface text-xs uppercase tracking-wide text-on-surface-variant">
                <tr>
                  <th className="px-5 py-4" scope="col">
                    Guest
                  </th>
                  <th className="px-5 py-4" scope="col">
                    Status
                  </th>
                  <th className="px-5 py-4" scope="col">
                    Appearances
                  </th>
                  <th className="px-5 py-4 text-right" scope="col">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/60">
                {items.map((guest) => (
                  <tr className="hover:bg-table-row-hover" key={guest.id}>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <GuestAvatar
                          name={guest.name}
                          url={guest.profilePhotoUrl}
                        />
                        <div className="min-w-0 [overflow-wrap:anywhere]">
                          <Link
                            className="font-semibold hover:underline"
                            href={appRoutes.editGuest(guest.id)}
                          >
                            {guest.name}
                          </Link>
                          <p className="text-xs text-on-surface-variant">
                            {[guest.jobTitle, guest.company]
                              .filter(Boolean)
                              .join(" · ") || "—"}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <GuestStatusBadge retired={guest.isRetired} />
                    </td>
                    <td className="px-5 py-4">
                      <GuestAppearances id={guest.id} />
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-1">
                        <Link
                          aria-label={`Edit ${guest.name}`}
                          title="Edit"
                          className={iconButton}
                          href={appRoutes.editGuest(guest.id)}
                        >
                          <ListIcon name="edit" />
                        </Link>
                        <button
                          aria-label={`${guest.isRetired ? "Reactivate" : "Retire"} ${guest.name}`}
                          title={guest.isRetired ? "Reactivate" : "Retire"}
                          className={iconButton}
                          disabled={list.busy !== null || list.query.isFetching}
                          onClick={() => void list.toggle(guest)}
                          type="button"
                        >
                          <ListIcon
                            name={guest.isRetired ? "unarchive" : "archive"}
                          />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!items.length ? (
            <p className="p-6 text-sm text-on-surface-variant">
              No matching guest profiles.
            </p>
          ) : null}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-outline-variant/60 bg-table-header-surface px-5 py-4 text-sm text-on-surface-variant">
            <span>
              {list.query.data.totalCount === undefined
                ? `Page ${list.page}`
                : `Showing ${list.pagination.from} to ${list.pagination.to} of ${list.query.data.totalCount} guests`}
            </span>
            <div className="flex items-center gap-2">
              <button
                aria-label="Previous"
                title="Previous"
                className={iconButton}
                disabled={list.page <= 1}
                onClick={() => list.setPage(list.page - 1)}
                type="button"
              >
                <ListIcon name="chevron_left" />
              </button>
              <button
                aria-label="Next"
                title="Next"
                className={iconButton}
                disabled={list.page >= list.query.data.pageCount}
                onClick={() => list.setPage(list.page + 1)}
                type="button"
              >
                <ListIcon name="chevron_right" />
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
