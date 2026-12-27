import { z } from "zod";
import { guestProfileSchema } from "../schemas/guest.schema";
import type { GuestFormValues, GuestProfile } from "../types/guest.types";

const valuesSchema = z.object({ name: z.string(), profilePhotoUrl: z.string(), jobTitle: z.string(), company: z.string(), linkedInUrl: z.string(), gitHubUrl: z.string(), shortDescription: z.string() });
const draftSchema = z.object({ format: z.literal(1), revision: z.string().min(1), guestId: z.number().int().positive().nullable(), baseline: guestProfileSchema.nullable(), values: valuesSchema });
type StoragePort = Pick<Storage, "getItem" | "setItem" | "removeItem">;
export type GuestDraft = { format: 1; revision: string; guestId: number | null; baseline: GuestProfile | null; values: GuestFormValues };
export const guestDraftKey = (id?: number) => `cafedebug:guest-draft:v1:${id === undefined ? "new" : id}`;
export function readGuestDraft(storage: StoragePort, id?: number): { available: boolean; draft: GuestDraft | null } {
  try {
    const raw = storage.getItem(guestDraftKey(id));
    if (raw === null) return { available: true, draft: null };
    let result: ReturnType<typeof draftSchema.safeParse>;
    try { result = draftSchema.safeParse(JSON.parse(raw)); } catch { storage.removeItem(guestDraftKey(id)); return { available: true, draft: null }; }
    if (!result.success || result.data.guestId !== (id ?? null) || (id === undefined ? result.data.baseline !== null : result.data.baseline?.id !== id)) {
      storage.removeItem(guestDraftKey(id)); return { available: true, draft: null };
    }
    return { available: true, draft: result.data };
  } catch { return { available: false, draft: null }; }
}
export function writeGuestDraft(storage: StoragePort, draft: GuestDraft): boolean {
  try { storage.setItem(guestDraftKey(draft.guestId ?? undefined), JSON.stringify(draft)); return true; } catch { return false; }
}
export function clearGuestDraft(storage: StoragePort, id?: number): boolean {
  try { storage.removeItem(guestDraftKey(id)); return true; } catch { return false; }
}
export function clearGuestDraftIfRevision(storage: StoragePort, id: number | undefined, revision: string): { available: boolean; matched: boolean } {
  const result = readGuestDraft(storage, id);
  if (!result.available) return { available: false, matched: false };
  if (result.draft?.revision !== revision) return { available: true, matched: false };
  return { available: clearGuestDraft(storage, id), matched: true };
}
export function updateGuestDraftIfRevision(storage: StoragePort, draft: GuestDraft, revision: string): { available: boolean; matched: boolean } {
  const result = readGuestDraft(storage, draft.guestId ?? undefined);
  if (!result.available) return { available: false, matched: false };
  if (result.draft?.revision !== revision) return { available: true, matched: false };
  return { available: writeGuestDraft(storage, draft), matched: true };
}

const createOutcomeSchema = z.discriminatedUnion("status", [
  z.object({ operation: z.string().min(1), status: z.literal("pending"), name: z.string() }),
  z.object({ operation: z.string().min(1), status: z.literal("created"), name: z.string(), guestId: z.number().int().positive() }),
  z.object({ operation: z.string().min(1), status: z.literal("unknown"), name: z.string() }),
]);
export type GuestCreateOutcome = z.infer<typeof createOutcomeSchema>;
const createOutcomeKey = "cafedebug:guest-create-outcome:v1";
export const guestCreateOutcomeEvent = "cafedebug:guest-create-outcome";
export function readGuestCreateOutcome(storage: StoragePort): GuestCreateOutcome | null {
  try { const raw = storage.getItem(createOutcomeKey); if (!raw) return null; const result = createOutcomeSchema.safeParse(JSON.parse(raw)); if (result.success) return result.data; storage.removeItem(createOutcomeKey); return null; } catch { return null; }
}
export function writeGuestCreateOutcome(storage: StoragePort, outcome: GuestCreateOutcome, expectedOperation?: string): boolean {
  try { if (expectedOperation && readGuestCreateOutcome(storage)?.operation !== expectedOperation) return false; storage.setItem(createOutcomeKey, JSON.stringify(outcome)); return true; } catch { return false; }
}
export function clearGuestCreateOutcome(storage: StoragePort, expectedOperation?: string): boolean {
  try { if (expectedOperation && readGuestCreateOutcome(storage)?.operation !== expectedOperation) return false; storage.removeItem(createOutcomeKey); return true; } catch { return false; }
}
