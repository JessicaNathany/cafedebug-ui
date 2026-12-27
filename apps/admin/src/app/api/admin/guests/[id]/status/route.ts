import { guestsHandler } from "@/features/guests/server/guests-handler";

export const PATCH = async (request: Request, { params }: { params: Promise<{ id: string }> }) =>
  guestsHandler(request, (await params).id, true);
