export function GuestStatusBadge({ retired }: { retired: boolean }) {
  const colors = retired
    ? "border-status-draft-border bg-nav-active-surface text-primary-strong dark:text-primary"
    : "border-[color-mix(in_srgb,var(--color-success)_30%,transparent)] bg-[color-mix(in_srgb,var(--color-success)_10%,transparent)] text-[color-mix(in_srgb,var(--color-success)_50%,var(--color-on-surface))] dark:text-success";

  return (
    <span
      className={`inline-flex shrink-0 rounded-md border px-2.5 py-0.5 text-xs font-semibold ${colors}`}
    >
      {retired ? "Retired" : "Active"}
    </span>
  );
}
