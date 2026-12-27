import { guestsHandler } from "@/features/guests/server/guests-handler";

export const GET = (request: Request) => guestsHandler(request);
export const POST = (request: Request) => guestsHandler(request);
