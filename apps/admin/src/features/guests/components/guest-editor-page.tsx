"use client";
import { useEffect, useRef } from "react";
import { normalizeApiError } from "@cafedebug/api-client";
import { useGuestEditor } from "../hooks/use-guest-editor";
import {
  guestEditorLoadState,
  parseGuestId,
  type GuestFormValues,
} from "../types/guest.types";
import { GuestAvatar } from "./guest-avatar";
import { GuestAppearances } from "./guest-appearances";
import { GuestStatusBadge } from "./guest-status-badge";
const fieldClass =
  "mt-1.5 block w-full min-w-0 rounded-lg border border-outline-variant/60 bg-surface-neutral-soft px-3.5 py-2.5 text-sm font-normal normal-case tracking-normal text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50";
const buttonClass =
  "inline-flex min-h-10 items-center justify-center rounded-lg border border-outline-variant/60 px-4 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50";
const cardClass =
  "min-w-0 rounded-lg border border-outline-variant/60 bg-surface-container-lowest p-5 [overflow-wrap:anywhere]";
const fields: {
  key: keyof GuestFormValues;
  label: string;
  max: number;
  type?: string;
}[] = [
  { key: "name", label: "Name", max: 150 },
  {
    key: "profilePhotoUrl",
    label: "Profile photo URL",
    max: 2000,
    type: "url",
  },
  { key: "jobTitle", label: "Job title", max: 100 },
  { key: "company", label: "Company", max: 150 },
];
const social: {
  key: keyof GuestFormValues;
  label: string;
  max: number;
  type?: string;
}[] = [
  { key: "linkedInUrl", label: "LinkedIn URL", max: 500, type: "url" },
  { key: "gitHubUrl", label: "GitHub URL", max: 500, type: "url" },
];
export function GuestEditorPage({ id }: { id?: string }) {
  const editor = useGuestEditor(id);
  const { form } = editor;
  const reviewRef = useRef<HTMLElement>(null);
  const matches = editor.candidates?.data;
  useEffect(() => {
    if (editor.error?.code === "Guest.DuplicateConfirmationRequired") {
      reviewRef.current?.focus();
    }
  }, [editor.error]);
  const expectedId = parseGuestId(id);
  const profile =
    id === undefined || editor.profile?.id === expectedId
      ? editor.profile
      : undefined;
  const hasCachedProfile =
    expectedId !== undefined && editor.query.data?.id === expectedId;
  const loadState = guestEditorLoadState({
    editing: id !== undefined,
    invalidId: editor.invalidId,
    hasProfile: !!profile,
    hasCachedProfile,
    isError: editor.query.isError,
    isPending: editor.query.isPending,
  });
  const values = form.watch();
  const field = ({ key, label, max, type }: (typeof fields)[number]) => {
    const registration = form.register(key);
    const error = form.formState.errors[key];
    return (
      <label
        className={`block min-w-0 text-xs text-on-surface-variant ${key === "linkedInUrl" || key === "gitHubUrl" ? "" : "font-semibold uppercase tracking-wide"}`}
        key={key}
      >
        {label}
        <input
          aria-invalid={!!error}
          aria-describedby={error ? `${key}-error` : undefined}
          className={fieldClass}
          disabled={editor.busy}
          maxLength={max}
          type={type ?? "text"}
          {...registration}
          onChange={(event) => {
            registration.onChange(event);
            editor.clearError();
          }}
        />
        {error ? (
          <span
            className="mt-1 block text-xs normal-case text-danger"
            id={`${key}-error`}
          >
            {error.message}
          </span>
        ) : null}
      </label>
    );
  };
  const header = (
    <header className="sticky top-0 z-10 flex min-h-16 items-center justify-between gap-2 border-b border-outline-variant/60 bg-surface-container-lowest px-4 sm:px-6">
      <button
        className="flex min-h-10 items-center gap-1.5 rounded-md text-left text-xs text-on-surface-variant hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring sm:gap-2"
        disabled={editor.busy}
        onClick={editor.leave}
        type="button"
      >
        <span
          aria-hidden="true"
          className="material-symbols-outlined !text-[20px] sm:mx-2"
        >
          arrow_back
        </span>
        <span className="font-semibold uppercase">Guests</span> /
        <span className="font-display text-sm font-semibold text-on-surface">
          {id ? "Editing Guest" : "New Guest"}
        </span>
      </button>
      {loadState === "ready" ? (
        <GuestStatusBadge retired={!!profile?.isRetired} />
      ) : null}
    </header>
  );
  if (loadState === "error")
    return (
      <div className="min-h-screen bg-surface text-on-surface">
        {header}
        <div className="mx-auto max-w-4xl p-8">
          <h1 className="font-display text-2xl font-bold">Guest unavailable</h1>
          <p className="mt-2 [overflow-wrap:anywhere]" role="alert">
            {editor.invalidId
              ? "The guest ID is invalid."
              : normalizeApiError(editor.query.error).detail}
          </p>
          {!editor.invalidId ? (
            <button
              className={`${buttonClass} mt-4`}
              onClick={() => void editor.query.refetch()}
              type="button"
            >
              Retry
            </button>
          ) : null}{" "}
          <button
            className="ml-3 text-primary underline"
            disabled={editor.busy}
            onClick={editor.leave}
            type="button"
          >
            Back to guests
          </button>
        </div>
      </div>
    );
  if (loadState === "loading")
    return (
      <div className="min-h-screen bg-surface text-on-surface">
        {header}
        <p className="p-8" role="status">
          Loading guest…
        </p>
      </div>
    );
  return (
    <div className="flex min-h-screen flex-col bg-surface text-on-surface">
      {header}
      <form
        className="flex flex-1 flex-col"
        onSubmit={form.handleSubmit((data) => {
          if (!editor.candidates) return editor.save(data);
          reviewRef.current?.focus();
        })}
      >
        <div className="mx-auto grid w-full max-w-[1120px] flex-1 grid-cols-1 content-start items-start gap-6 px-4 py-6 sm:px-6 sm:py-8 lg:grid-cols-[minmax(0,44fr)_minmax(260px,21fr)] lg:gap-8">
          <section className={`${cardClass} space-y-6 sm:p-6`}>
            <div>
              <h1 className="font-display text-2xl font-bold">Guest Details</h1>
              <p className="mt-1 text-sm text-on-surface-variant">
                Update profile information shown on episode pages and search
                results.
              </p>
            </div>
            {editor.notice ? (
              <p className="text-sm" role="status">
                {editor.notice}
              </p>
            ) : null}
            {editor.restoredDraft ? (
              <p
                className="rounded-lg border border-outline-variant/60 bg-surface p-3 text-sm"
                role="status"
              >
                Your unsaved draft was restored in this tab.
              </p>
            ) : null}
            {editor.createOutcome ? (
              <div
                className="rounded-lg border border-outline-variant/60 bg-surface p-3 text-sm"
                role="status"
              >
                <p>
                  {editor.createOutcome.status === "created"
                    ? `A previous request created ${editor.createOutcome.name} (#${editor.createOutcome.guestId}).`
                    : editor.createOutcome.status === "pending"
                      ? `A previous request to create ${editor.createOutcome.name} may still be running.`
                      : `The outcome of a previous request to create ${editor.createOutcome.name} is unknown.`}{" "}
                  Check the guest list before creating another profile.
                </p>
                {editor.createOutcome.status === "created" ? (
                  <button
                    className="mr-3 mt-2 text-primary underline"
                    onClick={() =>
                      editor.openExisting(
                        editor.createOutcome!.status === "created"
                          ? editor.createOutcome!.guestId
                          : 0,
                      )
                    }
                    type="button"
                  >
                    Open created guest
                  </button>
                ) : null}
                <button
                  className="mt-2 text-primary underline"
                  onClick={editor.dismissCreateOutcome}
                  type="button"
                >
                  I checked the guest list
                </button>
              </div>
            ) : null}
            {editor.storageUnavailable ? (
              <p
                className="rounded-lg border border-outline-variant/60 bg-surface p-3 text-sm"
                role="status"
              >
                Draft storage is unavailable. Browser Back may replace forward
                history while editing.
              </p>
            ) : null}
            {editor.query.isError && profile ? (
              <div
                className="rounded-lg border border-danger/30 bg-danger/10 p-4 text-sm"
                role="alert"
              >
                Could not refresh this guest. Your draft is still here.
                <button
                  className="ml-2 underline"
                  disabled={editor.busy}
                  onClick={() => void editor.query.refetch()}
                  type="button"
                >
                  Retry refresh
                </button>
              </div>
            ) : null}
            {editor.error || editor.canReload ? (
              <div
                className="rounded-lg border border-danger/30 bg-danger/10 p-4 text-sm"
                role="alert"
              >
                <p>{editor.error?.detail ?? "This guest changed elsewhere."}</p>
                {Object.entries(editor.error?.fieldErrors ?? {}).map(
                  ([key, messages]) => (
                    <p key={key}>
                      {key}: {messages.join(" ")}
                    </p>
                  ),
                )}
                {editor.error?.appearanceCount !== undefined ? (
                  <p>Credited episodes: {editor.error.appearanceCount}</p>
                ) : null}
                {editor.canReload ? (
                  <button
                    className={`${buttonClass} mt-3`}
                    disabled={editor.busy}
                    onClick={() => void editor.reload()}
                    type="button"
                  >
                    Reload guest
                  </button>
                ) : null}
              </div>
            ) : null}
            <div className="grid grid-cols-1 gap-x-5 gap-y-6 sm:grid-cols-2">
              {fields.map(field)}
            </div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-on-surface-variant">
              Short description
              <textarea
                aria-invalid={!!form.formState.errors.shortDescription}
                className={`${fieldClass} leading-relaxed`}
                disabled={editor.busy}
                maxLength={1000}
                rows={4}
                {...form.register("shortDescription", {
                  onChange: editor.clearError,
                })}
              />
              {form.formState.errors.shortDescription ? (
                <span className="text-danger">
                  {form.formState.errors.shortDescription.message}
                </span>
              ) : null}
              <span className="mt-1 block text-xs font-normal normal-case tracking-normal">
                Keep to 1–2 concise sentences for episode show notes.
              </span>
            </label>
            <div className="space-y-4 border-t border-outline-variant/60 pt-5">
              <h2 className="font-display text-sm font-semibold">
                Social &amp; Links
              </h2>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                {social.map(field)}
              </div>
            </div>
            {editor.candidates ? (
              <section
                aria-label="Possible matches"
                className="scroll-my-24 space-y-3 rounded-lg border border-outline-variant/60 p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                ref={reviewRef}
                tabIndex={-1}
              >
                <h2 className="font-semibold">Review possible matches</h2>
                {!matches ? (
                  <p className="text-sm" role="alert">
                    The match details are incomplete. Retry saving to check
                    again without confirming any matches.
                  </p>
                ) : matches.length === 0 ? (
                  <p className="text-sm" role="status">
                    The previous matches no longer apply. Retry to save with the
                    updated list.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {matches.map((candidate) => (
                      <li
                        className="flex flex-wrap items-center justify-between gap-2 text-sm"
                        key={candidate.id}
                      >
                        <span className="min-w-0">
                          {candidate.name} (#{candidate.id}
                          {candidate.isRetired ? ", retired" : ""}){" "}
                          {candidate.company}
                        </span>
                        <button
                          className={buttonClass}
                          disabled={editor.busy}
                          onClick={() => editor.openExisting(candidate.id)}
                          type="button"
                        >
                          Open existing profile
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                <button
                  className={buttonClass}
                  disabled={editor.busy}
                  onClick={form.handleSubmit((data) =>
                    editor.save(
                      data,
                      matches?.map(({ id }) => id),
                    ),
                  )}
                  type="button"
                >
                  {!matches
                    ? "Retry save"
                    : matches.length
                      ? profile
                        ? "Confirm these are different people"
                        : "Create a separate guest"
                      : "Retry"}
                </button>
              </section>
            ) : null}
          </section>
          <aside className="min-w-0 space-y-6">
            <section className={`${cardClass} group space-y-4`}>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-on-surface-variant">
                <h2 className="font-semibold uppercase tracking-wide">
                  Avatar Preview
                </h2>
                <span className="hidden group-has-[img]:inline">From URL</span>
              </div>
              <div className="flex items-center gap-4">
                <GuestAvatar
                  large
                  name={values.name || "New guest"}
                  url={values.profilePhotoUrl}
                />
                <div className="min-w-0">
                  <p className="text-sm font-medium">
                    {values.name || "New guest"}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-on-surface-variant">
                    Initials are shown when the photo is unavailable.
                  </p>
                </div>
              </div>
            </section>
            <section className={`${cardClass} space-y-3`}>
              <h2 className="text-xs font-semibold uppercase tracking-wide text-on-surface-variant">
                Profile Status
              </h2>
              <div
                aria-label="Guest profile status"
                className="grid grid-cols-2 gap-1 rounded-lg border border-outline-variant/60 bg-status-published-surface p-1 dark:bg-surface"
                role="group"
              >
                {[false, true].map((retired) => (
                  <button
                    aria-pressed={Boolean(profile?.isRetired) === retired}
                    className={`rounded-md px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${Boolean(profile?.isRetired) === retired ? "bg-surface-container-lowest font-semibold text-on-surface shadow-sm dark:bg-surface-container-high" : "text-on-surface-variant enabled:hover:text-on-surface disabled:opacity-60"}`}
                    disabled={
                      !profile ||
                      editor.busy ||
                      Boolean(profile.isRetired) === retired
                    }
                    key={String(retired)}
                    onClick={() => void editor.status()}
                    type="button"
                  >
                    {retired ? "Retired" : "Active"}
                  </button>
                ))}
              </div>
              <p className="text-xs leading-relaxed text-on-surface-variant">
                Retired guests stay linked to past episodes but are hidden from
                new episode search.
              </p>
            </section>
            {profile ? (
              <section className={`${cardClass} space-y-3`}>
                <GuestAppearances id={profile.id} detailed />
                <button
                  className="text-xs text-primary underline disabled:opacity-50"
                  disabled={editor.busy}
                  onClick={editor.openEpisodes}
                  type="button"
                >
                  View credited episodes
                </button>
              </section>
            ) : null}
            {profile ? (
              <button
                className={`${buttonClass} text-danger`}
                disabled={editor.busy}
                onClick={() => void editor.remove()}
                type="button"
              >
                Delete guest
              </button>
            ) : null}
          </aside>
        </div>
        <footer className="sticky bottom-0 z-10 border-t border-outline-variant/60 bg-surface-container-lowest px-4 py-3.5 sm:px-6">
          <div className="mx-auto flex max-w-[1120px] items-center justify-between gap-2">
            <button
              className="min-h-10 rounded-lg px-4 text-sm text-on-surface-variant hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50"
              disabled={editor.busy}
              onClick={editor.leave}
              type="button"
            >
              Cancel
            </button>
            <button
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-primary-strong px-5 py-2 font-display text-sm font-semibold text-on-primary hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 dark:bg-primary dark:text-surface"
              disabled={
                editor.busy ||
                editor.candidates !== null ||
                !!editor.createOutcome
              }
              type="submit"
            >
              {!editor.busy ? (
                <span
                  aria-hidden="true"
                  className="material-symbols-outlined !text-[16px]"
                >
                  check
                </span>
              ) : null}
              {editor.busy ? "Saving…" : "Save Guest"}
            </button>
          </div>
        </footer>
      </form>
    </div>
  );
}
