import { NextResponse } from "next/server";
import type { CreateGuestRequest, GuestStatusRequest, UpdateGuestRequest } from "@cafedebug/api-client";

import { getAdminApiClient } from "@/lib/api/admin-client";
import { normalizeBackendResult, withBackendAuthHeaders } from "@/lib/api/backend-api.utils";
import { appendSetCookieHeaders } from "@/lib/auth/next-response-cookies";
import { createEpisodesErrorResponse } from "@/features/episodes/server/episodes-error-response";

const headers = { "Cache-Control": "no-store" };

export async function guestsHandler(request: Request, rawId?: string, statusChange = false) {
  const method = request.method;
  const query = new URL(request.url).searchParams;
  const id = rawId === undefined ? undefined : Number(rawId);
  if (id !== undefined && (!/^\d+$/.test(rawId!) || !Number.isSafeInteger(id) || id < 1 || id > 2147483647)) {
    return NextResponse.json({ title: "Invalid guest ID", detail: "Choose an existing guest." }, { status: 400, headers });
  }
  const client = getAdminApiClient()?.guests;
  if (!client) {
    return NextResponse.json({ title: "Service unavailable", detail: "Admin API is unavailable." }, { status: 503, headers });
  }

  let body: unknown;
  if (method === "POST" || method === "PATCH") {
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ title: "Invalid JSON", detail: "Send a guest profile." }, { status: 400, headers });
    }
  }

  try {
    const options = { cache: "no-store", headers: withBackendAuthHeaders(request.headers.get("cookie") ?? "") } as const;
    const result = id === undefined
      ? method === "POST"
        ? await client.create(body as CreateGuestRequest, options)
        : await client.list({
            ...(query.has("search") ? { search: query.get("search") ?? "" } : {}),
            ...(query.has("status") ? { status: query.get("status") ?? "" } : {}),
            ...(query.has("page") ? { page: Number(query.get("page")) } : {}),
            ...(query.has("pageSize") ? { pageSize: Number(query.get("pageSize")) } : {})
          }, options)
      : method === "PATCH"
        ? statusChange
          ? await client.changeStatus(id, body as GuestStatusRequest, options)
          : await client.update(id, body as UpdateGuestRequest, options)
        : method === "DELETE"
          ? await client.remove(id, { version: Number(query.get("version")) }, options)
          : await client.get(id, options);

    const normalized = normalizeBackendResult(result);
    if ("error" in normalized) {
      return createEpisodesErrorResponse({
        ...normalized.error,
        context: normalized.error,
        setCookieHeaders: normalized.setCookieHeaders
      });
    }

    const response = normalized.status === 204
      ? new NextResponse(null, { status: 204, headers })
      : NextResponse.json(normalized.data, { status: normalized.status, headers });
    appendSetCookieHeaders(response, normalized.setCookieHeaders);
    return response;
  } catch {
    return NextResponse.json({ title: "Service unavailable", detail: "The guest request could not be completed." }, { status: 503, headers });
  }
}
