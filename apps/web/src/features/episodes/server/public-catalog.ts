import type { GetApiV1PublicEpisodesParams } from "@cafedebug/api-client";

import { publicApi } from "../../../lib/public-api";
import {
  isEpisodeSlug,
  mapPublicEpisode,
  publicEpisodeDetailSchema,
  publicEpisodeListSchema,
  toLegacyEpisodeId,
  type DroppedOptionalFields
} from "../public-catalog-schema";
import type { EpisodeSummary, PublicEpisodeDetail } from "../types";
import {
  logCatalogRead,
  logCatalogRejection,
  optionalCatalogOperations,
  traceparentForRead,
  type CatalogContext,
  type CatalogFailure
} from "./catalog-telemetry";
import { sanitizeShowNotes } from "./sanitize-show-notes";

export { createCatalogContext, logCatalogRejection } from "./catalog-telemetry";
export type { CatalogContext } from "./catalog-telemetry";

export class CatalogReadError extends Error {
  readonly outcome: CatalogFailure;

  constructor(outcome: CatalogFailure) {
    super("Episode catalog API read failed.");
    this.name = "CatalogReadError";
    this.outcome = outcome;
  }
}

type WireResponse = { data: unknown; status: number; headers: Headers };
type ReadResult<T> = {
  value: T;
  outcome: "ok" | "empty" | "redirect" | "not_found";
  itemCount?: number;
};

export async function readCatalog<T>(
  context: CatalogContext,
  request: (options: RequestInit) => Promise<WireResponse>,
  interpret: (response: WireResponse, droppedFields: DroppedOptionalFields) => ReadResult<T>,
  queryFlags?: { hasSearch: boolean; hasCategory: boolean; hasGuest: boolean }
): Promise<T> {
  if (context.signal?.aborted) throw new CatalogReadError("cancelled");

  const optional = optionalCatalogOperations.has(context.operation);
  const deadline = AbortSignal.timeout(optional ? 2_000 : 5_000);
  const signal = context.signal ? AbortSignal.any([context.signal, deadline]) : deadline;
  const options: RequestInit = {
    signal,
    cache: "no-store",
    credentials: "omit",
    redirect: "manual",
    headers: { accept: "application/json", traceparent: traceparentForRead(context) }
  };
  const started = performance.now();
  const droppedFields: DroppedOptionalFields = {};
  let status: number | undefined;

  try {
    const response = await request(options);
    status = response.status;
    const { value, outcome, itemCount } = interpret(response, droppedFields);
    logCatalogRead(context, {
      ...queryFlags,
      outcome,
      status,
      ...(itemCount !== undefined && { itemCount }),
      durationMs: Math.round(performance.now() - started),
      droppedFields
    });
    return value;
  } catch (error) {
    let outcome: CatalogFailure;
    if (error instanceof CatalogReadError) outcome = error.outcome;
    else if (signal.aborted) outcome = signal.reason === deadline.reason ? "timeout" : "cancelled";
    else if (error instanceof SyntaxError) outcome = "decode_error";
    else outcome = "network_error";
    logCatalogRead(context, {
      ...queryFlags,
      outcome,
      ...(status !== undefined && { status }),
      durationMs: Math.round(performance.now() - started),
      droppedFields
    });
    throw new CatalogReadError(outcome);
  }
}

type PageParams = GetApiV1PublicEpisodesParams & { page: number; pageSize: number };
type CatalogPage = {
  items: EpisodeSummary[];
  page: number;
  pageSize: number;
  pageCount: number;
  totalCount: number;
};

export function listPublicEpisodes(params: PageParams, context: CatalogContext): Promise<CatalogPage> {
  return readCatalog(context, (options) => publicApi.episodes.list(params, options), (response, dropped) => {
    if (response.status !== 200) throw new CatalogReadError("http_error");
    const result = publicEpisodeListSchema.safeParse(response.data);
    if (!result.success) throw new CatalogReadError("schema_error");

    const { items, page, pageSize, pageCount, totalCount } = result.data;
    const expectedLength = Math.max(0, Math.min(pageSize, totalCount - (page - 1) * pageSize));
    if (
      page !== params.page || pageSize !== params.pageSize || pageCount !== Math.ceil(totalCount / pageSize)
      || items.length !== expectedLength || new Set(items.map(({ slug }) => slug)).size !== items.length
    ) {
      throw new CatalogReadError("schema_error");
    }

    return {
      value: { items: items.map((item) => mapPublicEpisode(item, dropped)), page, pageSize, pageCount, totalCount },
      outcome: items.length === 0 ? "empty" : "ok",
      itemCount: items.length
    };
  }, {
    hasSearch: Boolean(params.search),
    hasCategory: Boolean(params.category),
    hasGuest: params.guestId !== undefined
  });
}

type DetailResult =
  | { kind: "found"; episode: PublicEpisodeDetail }
  | { kind: "not_found" }
  | { kind: "redirect"; slug: string };

const publicEpisodeLocation = "/api/v1/public/episodes/";

export async function getPublicEpisode(identifier: string, context: CatalogContext): Promise<DetailResult> {
  const legacyId = toLegacyEpisodeId(identifier);
  if (!legacyId && !isEpisodeSlug(identifier)) {
    logCatalogRejection(context, "invalid-identifier");
    return { kind: "not_found" };
  }

  return readCatalog<DetailResult>(
    context,
    (options) => publicApi.episodes.get(legacyId ?? identifier, options),
    (response, droppedFields) => {
      if (response.status === 404) return { value: { kind: "not_found" }, outcome: "not_found", itemCount: 0 };
      if (response.status === 301 && legacyId) {
        const location = response.headers.get("location");
        const slug = location?.startsWith(publicEpisodeLocation) ? location.slice(publicEpisodeLocation.length) : "";
        if (isEpisodeSlug(slug)) return { value: { kind: "redirect", slug }, outcome: "redirect" };
      }
      if (response.status !== 200 || legacyId) throw new CatalogReadError("http_error");

      const result = publicEpisodeDetailSchema.safeParse(response.data);
      if (!result.success || result.data.slug !== identifier) throw new CatalogReadError("schema_error");
      const showNotesHtml = sanitizeShowNotes(result.data.description, droppedFields);
      return {
        value: {
          kind: "found",
          episode: {
            ...mapPublicEpisode(result.data, droppedFields, true),
            ...(showNotesHtml !== undefined && { showNotesHtml })
          }
        },
        outcome: "ok",
        itemCount: 1
      };
    }
  );
}
