"use client";
import { useGuestAppearances } from "../hooks/use-guest-appearances";
export function GuestAppearances({
  id,
  detailed = false,
}: {
  id: number;
  detailed?: boolean;
}) {
  const query = useGuestAppearances(id);
  const total = query.data?.totalCount;
  const count =
    total == null
      ? "Count unavailable"
      : `${total} ${total === 1 ? "episode" : "episodes"}`;
  const heading = detailed ? (
    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
      <h2 className="uppercase tracking-wide text-on-surface-variant">
        Appearances
      </h2>
      {query.isSuccess ? <p>{count}</p> : null}
    </div>
  ) : null;
  if (query.isPending)
    return (
      <>
        {heading}
        <p className="text-xs text-on-surface-variant" role="status">
          Loading appearances…
        </p>
      </>
    );
  if (query.isError)
    return (
      <>
        {heading}
        <p className="text-xs text-danger" role="alert">
          Appearances unavailable.{" "}
          <button
            className="underline"
            onClick={() => void query.refetch()}
            type="button"
          >
            Retry
          </button>
        </p>
      </>
    );
  const { items, totalCount } = query.data;
  return (
    <div className="min-w-0 space-y-2 text-sm">
      {heading ?? <p>{count}</p>}
      {items.length === 0 && totalCount === 0 ? (
        <p className="text-xs text-on-surface-variant">No credited episodes.</p>
      ) : null}
      {detailed ? (
        <ul className="divide-y divide-outline-variant/60">
          {items.map((episode) => (
            <li
              className="flex items-baseline justify-between gap-2 py-2.5 last:pb-0"
              key={episode.id}
            >
              <span className="min-w-0 [overflow-wrap:anywhere]">
                {episode.title || "Untitled episode"}
              </span>
              <span className="shrink-0 text-xs text-on-surface-variant">
                {episode.number == null ? "" : `#${episode.number}`}
              </span>
            </li>
          ))}
        </ul>
      ) : items[0]?.number != null ? (
        <p className="text-xs text-on-surface-variant">
          Latest: #{items[0].number}
        </p>
      ) : null}
    </div>
  );
}
