"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

export function useEpisodeRetry(reset: () => void) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const retry = () => {
    startTransition(() => {
      router.refresh();
      reset();
    });
  };

  return { pending, retry };
}
