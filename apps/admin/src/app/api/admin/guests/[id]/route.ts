import { guestsHandler } from "@/features/guests/server/guests-handler";

type Context = { params: Promise<{ id: string }> };
const handle = async (request: Request, { params }: Context) => guestsHandler(request, (await params).id);
export { handle as GET, handle as PATCH, handle as DELETE };
