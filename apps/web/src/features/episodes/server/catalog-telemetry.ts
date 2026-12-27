import { randomBytes, randomUUID } from "node:crypto";

import type { DroppedOptionalFields } from "../public-catalog-schema";

const routes = {
  list: "/episodes",
  categories: "/episodes",
  detail: "/episodes/[slug]",
  related: "/episodes/[slug]",
  omny: "/episodes/[slug]",
  home: "/",
  featured_guest: "/",
  sitemap: "/sitemap.xml"
} as const;

export type CatalogOperation = keyof typeof routes;
export const optionalCatalogOperations: ReadonlySet<CatalogOperation> = new Set(["related", "omny", "featured_guest"]);
type CatalogRejection = "invalid-identifier" | "invalid-page" | "invalid-guest" | "unknown-category" | "unknown-sort" | "page-out-of-range";

export type CatalogFailure = "timeout" | "network_error" | "http_error" | "decode_error" | "schema_error" | "cancelled";
export type CatalogOutcome = "ok" | "empty" | "redirect" | "not_found" | CatalogFailure;

export type CatalogContext = {
  operation: CatalogOperation;
  route?: (typeof routes)[CatalogOperation];
  traceId: string;
  signal?: AbortSignal;
};

export function forOmnyRead(context: CatalogContext): CatalogContext {
  return { ...context, operation: "omny", route: context.route ?? routes[context.operation] };
}

export function createCatalogContext(
  operation: CatalogOperation,
  { signal }: { signal?: AbortSignal } = {}
): CatalogContext {
  return {
    operation,
    traceId: randomUUID().replaceAll("-", ""),
    ...(signal !== undefined && { signal })
  };
}

export function traceparentForRead(context: CatalogContext): string {
  return `00-${context.traceId}-${randomBytes(8).toString("hex")}-00`;
}

type CatalogRead = {
  outcome: CatalogOutcome;
  durationMs: number;
  status?: number;
  itemCount?: number;
  hasSearch?: boolean;
  hasCategory?: boolean;
  hasGuest?: boolean;
  droppedFields: DroppedOptionalFields;
};

export function logCatalogRead(context: CatalogContext, read: CatalogRead) {
  const failed = !["ok", "empty", "redirect", "not_found", "cancelled"].includes(read.outcome);
  const degraded = optionalCatalogOperations.has(context.operation) && failed;
  const level = degraded || read.outcome === "cancelled" ? "warn" : failed ? "error" : "info";
  const event = JSON.stringify({
    event: "episode_catalog.read",
    level,
    traceId: context.traceId,
    route: context.route ?? routes[context.operation],
    operation: context.operation,
    ...read,
    ...(degraded && { degraded })
  });
  // eslint-disable-next-line no-console -- Railway captures the structured server event.
  console[level](event);
}

export function logCatalogRejection(context: CatalogContext, reason: CatalogRejection) {
  // eslint-disable-next-line no-console -- Local rejections are visible in server logs.
  console.info(JSON.stringify({
    event: "episode_catalog.rejected",
    level: "info",
    traceId: context.traceId,
    route: routes[context.operation],
    operation: context.operation,
    reason
  }));
}
