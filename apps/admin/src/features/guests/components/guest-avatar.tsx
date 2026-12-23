"use client";
import { useState } from "react";
import Image from "next/image";
import { guestFormSchema } from "../schemas/guest.schema";
export function GuestAvatar({
  name,
  url,
  large = false,
}: {
  name: string;
  url?: string | null;
  large?: boolean;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const photo = guestFormSchema.shape.profilePhotoUrl.safeParse(url);
  const source = photo.success ? photo.data : null;
  const initials =
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "?";
  return (
    <span
      className={`${large ? "size-16 text-lg" : "size-10 text-xs"} inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-status-draft-border bg-[var(--color-guest-picker-avatar)] font-display font-bold text-[var(--color-guest-picker-avatar-text)] dark:bg-nav-active-surface dark:text-primary`}
    >
      {source && source !== failedUrl ? (
        <Image
          alt=""
          className="h-full w-full object-cover"
          height={64}
          width={64}
          unoptimized
          src={source}
          onError={() => setFailedUrl(source)}
        />
      ) : (
        initials
      )}
    </span>
  );
}
