"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import {
  normalizeApiError,
  type NormalizedApiError,
} from "@cafedebug/api-client";
import { appRoutes } from "@/lib/routes";
import { guestDuplicateCandidatesSchema, guestFormSchema } from "../schemas/guest.schema";
import { publishGuestDetail } from "../services/guest-detail-cache";
import { useGuestDetail } from "./use-guest-detail";
import { readGuestDraft, writeGuestDraft, clearGuestDraft, clearGuestDraftIfRevision, updateGuestDraftIfRevision, readGuestCreateOutcome, writeGuestCreateOutcome, clearGuestCreateOutcome, guestCreateOutcomeEvent, type GuestCreateOutcome } from "../services/guest-draft-storage";
import {
  changeGuestStatus,
  deleteGuest,
  getGuest,
  saveGuest,
} from "../services/guest.service";
import {
  emptyGuestForm,
  guestFormValues,
  guestPayload,
  parseGuestId,
  mayLeaveGuestEditor,
  shouldAdoptGuestProfile,
  type GuestFormValues,
  type GuestProfile,
} from "../types/guest.types";

export function useGuestEditor(rawId?: string) {
  const router = useRouter();
  const id = parseGuestId(rawId);
  const invalidId = rawId !== undefined && id === undefined;
  const client = useQueryClient();
  const [profile, setProfile] = useState<GuestProfile | undefined>();
  const [deletedId, setDeletedId] = useState<number>();
  const [error, setError] = useState<NormalizedApiError | null>(null);
  const [conflictedProfile, setConflictedProfile] = useState<GuestProfile>();
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [storageAvailable, setStorageAvailable] = useState<boolean | null>(null);
  const [restoredDraft, setRestoredDraft] = useState(false);
  const [createOutcome, setCreateOutcome] = useState<GuestCreateOutcome | null>(null);
  const busyRef = useRef(false);
  const mountedRef = useRef(false);
  const operationGeneration = useRef(0);
  const routeIdentity = useRef(rawId);
  if (routeIdentity.current !== rawId) {
    routeIdentity.current = rawId;
    operationGeneration.current++;
    busyRef.current = false;
  }
  const persistedDirtyRef = useRef(false);
  const suppressPersistenceRef = useRef(false);
  const draftRevisionRef = useRef<string | null>(null);
  const draftFingerprintRef = useRef<string | null>(null);
  const form = useForm<GuestFormValues>({
    resolver: zodResolver(guestFormSchema),
    defaultValues: emptyGuestForm,
  });
  const {
    reset,
    formState: { isDirty },
  } = form;
  const dirtyRef = useRef(isDirty);
  dirtyRef.current = isDirty;
  const watchedValues = useWatch({ control: form.control });
  // Stop observing an evicted profile while the list route is loading.
  const detailId = id === deletedId ? undefined : id;
  const query = useGuestDetail(detailId, {
    // Back/Forward can restore a draft before the admin cache expires.
    refetchOnMount: "always",
  });
  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);
  useEffect(() => { setBusy(false); setDeletedId(undefined); }, [rawId]);
  useEffect(() => {
    if (rawId !== undefined || (window as Window & { navigation?: EventTarget }).navigation) { setCreateOutcome(null); return; }
    const update = () => { try { setCreateOutcome(readGuestCreateOutcome(window.sessionStorage)); } catch { setCreateOutcome(null); } };
    update();
    window.addEventListener(guestCreateOutcomeEvent, update);
    return () => window.removeEventListener(guestCreateOutcomeEvent, update);
  }, [rawId]);
  function resetDraftTracking() {
    persistedDirtyRef.current = false;
    draftRevisionRef.current = null;
    draftFingerprintRef.current = null;
    if (mountedRef.current) setRestoredDraft(false);
  }
  useEffect(() => {
    resetDraftTracking();
    suppressPersistenceRef.current = false;
    if ((window as Window & { navigation?: EventTarget }).navigation || invalidId) {
      setStorageAvailable(true);
      return;
    }
    try {
      const result = readGuestDraft(window.sessionStorage, id);
      setStorageAvailable(result.available);
      if (result.draft) {
        draftRevisionRef.current = result.draft.revision;
        draftFingerprintRef.current = JSON.stringify({ guestId: result.draft.guestId, baseline: result.draft.baseline, values: result.draft.values });
        persistedDirtyRef.current = true;
        dirtyRef.current = true;
        setProfile(result.draft.baseline ?? undefined);
        reset(result.draft.baseline ? guestFormValues(result.draft.baseline) : emptyGuestForm);
        reset(result.draft.values, { keepDefaultValues: true });
        setRestoredDraft(true);
      }
    } catch { setStorageAvailable(false); }
  }, [id, invalidId, reset]);
  useEffect(() => {
    if (
      query.data &&
      // Restoration marks the draft dirty before React Hook Form rerenders.
      // Once all edits are undone, this render can adopt a newer profile.
      !dirtyRef.current &&
      shouldAdoptGuestProfile(profile, query.data, id, isDirty)
    ) {
      setProfile(query.data);
      reset(guestFormValues(query.data));
    }
  }, [query.data, reset, id, isDirty, profile]);
  useEffect(() => {
    if ((window as Window & { navigation?: EventTarget }).navigation || storageAvailable !== true || invalidId || suppressPersistenceRef.current) return;
    if (!isDirty) {
      if (persistedDirtyRef.current && !busy) {
        try {
          if (!clearGuestDraft(window.sessionStorage, id)) setStorageAvailable(false);
          else resetDraftTracking();
        } catch { setStorageAvailable(false); }
      }
      return;
    }
    if (id !== undefined && profile?.id !== id) return;
    persistDraft(profile);
  }, [watchedValues, isDirty, id, profile, storageAvailable, invalidId, form, busy]);
  const fallbackArmed = useRef(false);
  const fallbackSkipPop = useRef(false);
  useEffect(() => {
    const navigation = (window as Window & { navigation?: EventTarget }).navigation;
    const warn = (event: BeforeUnloadEvent) => {
      if (dirtyRef.current || busyRef.current) event.preventDefault();
    };
    const guardTraversal = (event: Event) => {
      const traversal = event as Event & { navigationType?: string };
      if (traversal.navigationType !== "traverse" || !event.cancelable) return;
      if (!mayLeaveGuestEditor(busyRef.current, dirtyRef.current, () => window.confirm("Discard unsaved guest changes?"))) event.preventDefault();
    };
    const guardFallbackPop = (event: PopStateEvent) => {
      if (fallbackSkipPop.current) { fallbackSkipPop.current = false; return; }
      if (!fallbackArmed.current) return;
      event.stopImmediatePropagation();
      if (mayLeaveGuestEditor(busyRef.current, dirtyRef.current, () => window.confirm("Discard unsaved guest changes?"))) {
        fallbackArmed.current = false;
        fallbackSkipPop.current = true;
        window.history.back();
      } else {
        window.history.pushState({ ...window.history.state, __guestEditorGuard: true }, "", window.location.href);
      }
    };
    window.addEventListener("beforeunload", warn);
    if (navigation) navigation.addEventListener("navigate", guardTraversal);
    else window.addEventListener("popstate", guardFallbackPop, true);
    return () => {
      window.removeEventListener("beforeunload", warn);
      if (navigation) navigation.removeEventListener("navigate", guardTraversal);
      else window.removeEventListener("popstate", guardFallbackPop, true);
    };
  }, [id]);
  useEffect(() => {
    if ((window as Window & { navigation?: EventTarget }).navigation || storageAvailable !== false) return;
    if ((isDirty || busy) && !fallbackArmed.current) {
      fallbackArmed.current = true;
      window.history.pushState({ ...window.history.state, __guestEditorGuard: true }, "", window.location.href);
    } else if (!isDirty && !busy && fallbackArmed.current) {
      fallbackArmed.current = false;
      if (window.history.state?.__guestEditorGuard) {
        fallbackSkipPop.current = true;
        window.history.back();
      }
    }
  }, [id, isDirty, busy, storageAvailable]);
  function persistDraft(baseline: GuestProfile | undefined): string | null {
    if ((window as Window & { navigation?: EventTarget }).navigation || storageAvailable !== true || (id !== undefined && baseline?.id !== id)) return null;
    const values = form.getValues();
    const fingerprint = JSON.stringify({ guestId: id ?? null, baseline: baseline ?? null, values });
    if (draftFingerprintRef.current === fingerprint) return draftRevisionRef.current;
    const revision = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
    try {
      if (!writeGuestDraft(window.sessionStorage, { format: 1, revision, guestId: id ?? null, baseline: baseline ?? null, values })) { setStorageAvailable(false); return null; }
      draftRevisionRef.current = revision;
      draftFingerprintRef.current = fingerprint;
      persistedDirtyRef.current = true;
      return revision;
    } catch { setStorageAvailable(false); return null; }
  }
  function clearDraft(expectedRevision?: string | null, touchUi = true) {
    if (invalidId) return;
    if (touchUi) suppressPersistenceRef.current = true;
    if ((window as Window & { navigation?: EventTarget }).navigation) return;
    try {
      if (expectedRevision) {
        if (!clearGuestDraftIfRevision(window.sessionStorage, id, expectedRevision).available && touchUi) setStorageAvailable(false);
      } else if (touchUi && !clearGuestDraft(window.sessionStorage, id)) setStorageAvailable(false);
    } catch { if (touchUi) setStorageAvailable(false); }
    if (touchUi) resetDraftTracking();
  }
  function canLeave() {
    return mayLeaveGuestEditor(busyRef.current, dirtyRef.current, () =>
      window.confirm("Discard unsaved guest changes?"),
    );
  }
  function leave() {
    if (canLeave()) { clearDraft(); router.push(appRoutes.guests); }
  }
  function openExisting(otherId: number) {
    if (canLeave()) { clearDraft(); router.push(appRoutes.editGuest(otherId)); }
  }
  function openEpisodes() {
    if (profile && canLeave()) { clearDraft(); router.push(`/episodes?guestId=${profile.id}`); }
  }
  function dismissCreateOutcome() {
    if (!createOutcome || !window.confirm("Check the guest list before continuing. Clear this creation notice?")) return;
    try {
      if (clearGuestCreateOutcome(window.sessionStorage, createOutcome.operation)) {
        setCreateOutcome(null);
        window.dispatchEvent(new Event(guestCreateOutcomeEvent));
      } else setNotice("Could not clear the creation notice. Check the guest list before retrying.");
    } catch { setNotice("Could not clear the creation notice. Check the guest list before retrying."); }
  }
  const candidates =
    error?.code === "Guest.DuplicateConfirmationRequired"
      ? guestDuplicateCandidatesSchema.safeParse(error.candidates)
      : null;
  async function perform(action: (isCurrent: () => boolean) => Promise<void>) {
    if (busyRef.current) return;
    const generation = ++operationGeneration.current;
    const origin = rawId;
    const isCurrent = () => mountedRef.current && routeIdentity.current === origin && operationGeneration.current === generation;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    setNotice("");
    try {
      await action(isCurrent);
    } catch (failure) {
      if (isCurrent()) {
        const normalized = normalizeApiError(failure);
        setError(normalized);
        // A failed reload must still offer recovery for the same stale profile.
        if (normalized.code === "Guest.VersionConflict") setConflictedProfile(profile);
      }
    } finally {
      if (isCurrent()) { busyRef.current = false; setBusy(false); }
    }
  }
  async function save(
    values: GuestFormValues,
    confirmedDuplicateIds?: number[],
  ) {
    if (id === undefined && createOutcome) return;
    if (id === undefined && !(window as Window & { navigation?: EventTarget }).navigation) {
      try { const existing = readGuestCreateOutcome(window.sessionStorage); if (existing) { setCreateOutcome(existing); return; } } catch { setStorageAvailable(false); }
    }
    await perform(async (isCurrent) => {
      const expectedRevision = dirtyRef.current ? persistDraft(profile) : draftRevisionRef.current;
      const operation = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
      const legacyCreate = id === undefined && !(window as Window & { navigation?: EventTarget }).navigation;
      if (legacyCreate) {
        try {
          if (!writeGuestCreateOutcome(window.sessionStorage, { operation, status: "pending", name: values.name })) setStorageAvailable(false);
        } catch { setStorageAvailable(false); }
      }
      let saved: GuestProfile;
      try { saved = await saveGuest(profile?.id, {
        ...guestPayload(values, profile),
        ...(profile ? { version: profile.version } : {}),
        ...(confirmedDuplicateIds ? { confirmedDuplicateIds } : {}),
      }); } catch (failure) {
        if (legacyCreate) {
          try {
            const normalized = normalizeApiError(failure);
            if (isCurrent() && normalized.status >= 400 && normalized.status < 500) clearGuestCreateOutcome(window.sessionStorage, operation);
            else writeGuestCreateOutcome(window.sessionStorage, { operation, status: "unknown", name: values.name }, operation);
            window.dispatchEvent(new Event(guestCreateOutcomeEvent));
          } catch { /* The pending marker remains as a recovery warning if it cannot be updated. */ }
        }
        throw failure;
      }
      if (legacyCreate) {
        try {
          if (isCurrent()) clearGuestCreateOutcome(window.sessionStorage, operation);
          else writeGuestCreateOutcome(window.sessionStorage, { operation, status: "created", name: saved.name, guestId: saved.id }, operation);
          window.dispatchEvent(new Event(guestCreateOutcomeEvent));
        } catch { /* A pending marker remains if completion cannot be stored. */ }
      }
      clearDraft(expectedRevision, isCurrent());
      const latest = await publishGuestDetail(client, saved);
      if (isCurrent()) { setProfile(latest); reset(guestFormValues(latest)); }
      await client.invalidateQueries({ queryKey: ["guests"] });
      if (isCurrent()) { setNotice("Guest saved."); if (!id) router.replace(appRoutes.editGuest(saved.id)); }
    });
  }
  async function status() {
    if (!profile) return;
    await perform(async (isCurrent) => {
      const expectedRevision = dirtyRef.current ? persistDraft(profile) : draftRevisionRef.current;
      const draftValues = form.getValues();
      const saved = await changeGuestStatus(profile);
      const latest = await publishGuestDetail(client, saved);
      if (latest.version > saved.version) {
        // Keep dirty fields on their original version for conflict detection.
        // Pristine forms adopt the newer detail through the query observer.
        await client.invalidateQueries({ queryKey: ["guests"] });
        return;
      }
      if (!(window as Window & { navigation?: EventTarget }).navigation && expectedRevision) {
        const values = draftValues;
        const revision = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
        try {
          const result = updateGuestDraftIfRevision(window.sessionStorage, { format: 1, revision, guestId: saved.id, baseline: saved, values }, expectedRevision);
          if (!result.available && isCurrent()) setStorageAvailable(false);
          if (result.matched && result.available && isCurrent()) {
            draftRevisionRef.current = revision;
            draftFingerprintRef.current = JSON.stringify({ guestId: saved.id, baseline: saved, values });
          }
        } catch { if (isCurrent()) setStorageAvailable(false); }
      }
      if (isCurrent()) setProfile(saved);
      await client.invalidateQueries({ queryKey: ["guests"] });
      if (isCurrent()) setNotice(saved.isRetired ? "Guest retired." : "Guest reactivated.");
    });
  }
  async function remove() {
    if (!profile || !window.confirm(`Permanently delete ${profile.name}?`))
      return;
    await perform(async (isCurrent) => {
      const expectedRevision = dirtyRef.current ? persistDraft(profile) : draftRevisionRef.current;
      await deleteGuest(profile);
      if (isCurrent()) setDeletedId(profile.id);
      clearDraft(expectedRevision, isCurrent());
      client.removeQueries({ queryKey: ["guest", profile.id], exact: true });
      await client.invalidateQueries({ queryKey: ["guests"] });
      if (isCurrent()) router.push(appRoutes.guests);
    });
  }
  async function reload() {
    if (!profile || !canLeave()) return;
    await perform(async (isCurrent) => {
      const expectedRevision = dirtyRef.current ? persistDraft(profile) : draftRevisionRef.current;
      const fresh = await publishGuestDetail(client, await getGuest(profile.id));
      clearDraft(expectedRevision, isCurrent());
      if (isCurrent()) setProfile(fresh);
      if (isCurrent()) { setConflictedProfile(undefined); reset(guestFormValues(fresh)); setNotice("Guest reloaded."); }
    });
  }
  return {
    form,
    query,
    profile,
    invalidId,
    busy,
    error,
    notice,
    createOutcome,
    dismissCreateOutcome,
    restoredDraft,
    storageUnavailable: storageAvailable === false,
    candidates,
    canReload: !!profile && conflictedProfile === profile,
    save,
    status,
    remove,
    reload,
    leave,
    openExisting,
    openEpisodes,
    clearError: () => { suppressPersistenceRef.current = false; setError(null); setNotice(""); },
  };
}
