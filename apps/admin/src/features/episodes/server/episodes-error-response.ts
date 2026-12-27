import type { NormalizedApiError } from "@cafedebug/api-client";
import { NextResponse } from "next/server";

import {
  appendSetCookieHeaders,
  clearKnownAuthCookies
} from "@/lib/auth/next-response-cookies";

export const createEpisodesErrorResponse = ({
  status,
  title,
  detail,
  traceId,
  context,
  setCookieHeaders
}: {
  status: number;
  title: string;
  detail: string;
  traceId?: string;
  context?: NormalizedApiError;
  setCookieHeaders: string[];
}) => {
  const response = NextResponse.json(
    {
      ok: false,
      error: {
        ...context,
        status,
        title,
        detail,
        ...(traceId ? { traceId } : {})
      }
    },
    { status, headers: { "Cache-Control": "no-store" } }
  );

  appendSetCookieHeaders(response, setCookieHeaders);

  if (status === 401) {
    clearKnownAuthCookies(response);
  }

  return response;
};
