"use client";

import { useLinkStatus } from "next/link";

export function EpisodeNavigationStatus() {
  const { pending } = useLinkStatus();
  if (!pending) return null;

  return (
    <span className="fixed inset-x-0 top-0 z-50 h-0.5 bg-primary" role="status">
      <span className="sr-only">Carregando episódios…</span>
    </span>
  );
}
