"use client";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  normalizeApiError,
  type NormalizedApiError,
} from "@cafedebug/api-client";
import {
  guestListPagination,
  guestListPageSize,
} from "../services/guest-list-pagination";
import { changeGuestStatus, findGuests } from "../services/guest.service";
import { publishGuestDetail } from "../services/guest-detail-cache";
import type { GuestProfile } from "../types/guest.types";
export function useGuestList() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState<NormalizedApiError | null>(null);
  const [notice, setNotice] = useState("");
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["guests", search, status, page, guestListPageSize],
    queryFn: () => findGuests(search, status, page, guestListPageSize),
    // Recheck row versions and page counts when returning to a cached page.
    staleTime: 0,
  });
  const pagination = guestListPagination(
    page,
    query.data?.pageCount ?? page,
    query.data?.items.length ?? 0,
  );
  // A status change can remove the final row of a filtered page. Wait for
  // fresh totals before switching query keys, since cached pages may be stale.
  if (query.isSuccess && !query.isFetching && pagination.page !== page) {
    setPage(pagination.page);
  }

  async function toggle(guest: GuestProfile) {
    setBusy(guest.id);
    setError(null);
    setNotice("");
    try {
      const saved = await changeGuestStatus(guest);
      await publishGuestDetail(client, saved);
      setNotice(
        `${saved.name} ${saved.isRetired ? "retired" : "reactivated"}.`,
      );
      await client.invalidateQueries({ queryKey: ["guests"] });
    } catch (e) {
      const failure = normalizeApiError(e);
      setError(failure);
      if (failure.code === "Guest.VersionConflict") {
        // Refresh rows without replaying the mutation or resetting an editor.
        await Promise.all([
          client.invalidateQueries({ queryKey: ["guests"] }),
          client.invalidateQueries({
            queryKey: ["guest", guest.id],
            exact: true,
            refetchType: "none",
          }),
        ]);
      }
    } finally {
      setBusy(null);
    }
  }
  return {
    search,
    setSearch: (v: string) => {
      setSearch(v);
      setPage(1);
    },
    status,
    setStatus: (v: string) => {
      setStatus(v);
      setPage(1);
    },
    page,
    setPage,
    pagination,
    query,
    busy,
    error,
    notice,
    toggle,
  };
}
