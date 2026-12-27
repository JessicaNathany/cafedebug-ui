import { NextResponse } from "next/server";
import { deleteEpisodeInBackend } from "@/lib/api/episodes-admin-api";
import { appendSetCookieHeaders } from "@/lib/auth/next-response-cookies";
import { createEpisodesErrorResponse } from "./episodes-error-response";

export async function episodesDeleteHandler(request: Request, rawId: string) {
  const episodeId = Number(rawId);
  const version = Number(new URL(request.url).searchParams.get("version"));
  if (!Number.isSafeInteger(episodeId) || episodeId < 1 || !Number.isSafeInteger(version) || version < 1) {
    return createEpisodesErrorResponse({
      status: 400, title: "Invalid episode or version", detail: "Reload the episode before deleting it.", setCookieHeaders: []
    });
  }
  try {
    const result = await deleteEpisodeInBackend(request.headers.get("cookie") ?? "", episodeId, version);
    if ("error" in result) return createEpisodesErrorResponse({
      ...result.error, context: result.error, setCookieHeaders: result.setCookieHeaders
    });
    const response = new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });
    appendSetCookieHeaders(response, result.setCookieHeaders);
    return response;
  } catch {
    return createEpisodesErrorResponse({
      status: 503, title: "Service unavailable", detail: "Unable to delete the episode.", setCookieHeaders: []
    });
  }
}
