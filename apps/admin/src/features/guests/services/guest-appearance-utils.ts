import { z } from "zod";
export const guestAppearancePageSize = 3;
const itemSchema = z.object({
  id: z.number().int().positive(),
  title: z.string().nullable().optional(),
  number: z.number().int().nullable().optional(),
});
const pageSchema = z.object({
  items: z.array(itemSchema),
  totalCount: z.unknown().optional(),
});
export type GuestAppearances = {
  items: z.infer<typeof itemSchema>[];
  totalCount: number | null;
};
export function parseAppearances(data: unknown): GuestAppearances {
  const root =
    data && typeof data === "object" && "value" in data ? data.value : data;
  const page = pageSchema.parse(root);
  return {
    items: page.items.slice(0, guestAppearancePageSize),
    totalCount:
      typeof page.totalCount === "number" &&
      Number.isSafeInteger(page.totalCount) &&
      page.totalCount >= page.items.length
        ? page.totalCount
        : null,
  };
}
export function createRequestLimiter(maximum: number) {
  let running = 0;
  const waiting: Array<() => void> = [];
  return async function limited<T>(
    signal: AbortSignal,
    action: () => Promise<T>,
  ): Promise<T> {
    if (running < maximum) running++;
    else await new Promise<void>((resolve) => waiting.push(resolve));
    try {
      if (signal.aborted) throw new DOMException("Aborted", "AbortError");
      return await action();
    } finally {
      const next = waiting.shift();
      if (next) next();
      else running--;
    }
  };
}
