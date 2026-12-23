"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { useGuestDetail } from "@/features/guests/hooks/use-guest-detail";
import { parseGuestId } from "@/features/guests/types/guest.types";

export function useDebouncedSearch() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const guestId = parseGuestId(params.get("guestId") ?? undefined);
  const search = params.get("search")?.trim() ?? "";
  const guest = useGuestDetail(guestId, { retry: false });
  const guestName = guestId ? guest.data?.name ?? `Guest #${guestId}` : "";

  // Keep the displayed name out of full-text search. Only user edits become keywords.
  const query = params.toString();
  const [draft, setDraft] = useState<{ value: string; query: string; pending?: string } | null>(null);
  const timer = useRef<number | undefined>(undefined);
  // A previous replace may finish while the next word is being typed.
  // Only that navigation can carry a pending edit to another URL.
  if (draft && draft.query !== query) {
    setDraft(draft.pending === query ? { value: draft.value, query } : null);
  }
  useEffect(() => {
    if (!draft) window.clearTimeout(timer.current);
  }, [draft]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  function applySearch(value: string) {
    const keyword = value.trim();
    const next = new URLSearchParams();
    if (keyword) {
      if (guestId && search && draft?.pending !== "") next.set("guestId", String(guestId));
      next.set("search", keyword);
    }
    // Keep spaces between words when the user pauses, but never restore them on another URL.
    setDraft((current) => ({
      value: keyword ? value : "",
      query: current?.query ?? query,
      pending: next.toString()
    }));
    router.replace(keyword ? `${pathname}?${next}` : pathname, { scroll: false });
  }

  function setSearchInput(value: string) {
    window.clearTimeout(timer.current);
    if (!value.trim()) {
      applySearch("");
      return;
    }
    setDraft({ ...draft, value, query });
    timer.current = window.setTimeout(() => applySearch(value), 300);
  }

  return {
    guestId,
    search,
    searchInput: draft?.value ?? (search || guestName),
    guestPrefix: search && draft?.pending !== "" ? guestName : "",
    setSearchInput
  };
}
