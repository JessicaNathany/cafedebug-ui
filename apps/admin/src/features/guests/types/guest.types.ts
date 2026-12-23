import type { z } from "zod";
import type {
  guestFormSchema,
  guestProfileSchema,
} from "../schemas/guest.schema";
export type GuestProfile = z.infer<typeof guestProfileSchema>;
export type GuestFormValues = z.infer<typeof guestFormSchema>;
export const guestFields = [
  "name",
  "profilePhotoUrl",
  "jobTitle",
  "company",
  "linkedInUrl",
  "gitHubUrl",
  "shortDescription",
] as const;
export const emptyGuestForm: GuestFormValues = {
  name: "",
  profilePhotoUrl: "",
  jobTitle: "",
  company: "",
  linkedInUrl: "",
  gitHubUrl: "",
  shortDescription: "",
};
export function guestFormValues(profile: GuestProfile): GuestFormValues {
  return Object.fromEntries(
    guestFields.map((key) => [key, profile[key] ?? ""]),
  ) as GuestFormValues;
}
export function guestPayload(values: GuestFormValues, current?: GuestProfile) {
  return Object.fromEntries(
    guestFields.flatMap((key) => {
      const value = values[key].trim() || null;
      return current && value === (current[key] || null) ? [] : [[key, value]];
    }),
  );
}
export function parseGuestId(raw?: string): number | undefined {
  if (!raw || !/^\d+$/.test(raw)) return undefined;
  const id = Number(raw);
  return Number.isSafeInteger(id) && id > 0 && id <= 2147483647
    ? id
    : undefined;
}

/** Never replace a dirty draft or roll a profile back to an older version. */
export function shouldAdoptGuestProfile(
  current: GuestProfile | undefined,
  incoming: GuestProfile,
  expectedId: number | undefined,
  dirty: boolean,
): boolean {
  if (incoming.id !== expectedId) return false;
  if (!current || current.id !== incoming.id) return true;
  return !dirty && incoming.version > current.version;
}

export function mayLeaveGuestEditor(
  busy: boolean,
  dirty: boolean,
  confirmDiscard: () => boolean,
): boolean {
  return !busy && (!dirty || confirmDiscard());
}

export function guestEditorLoadState(input: {
  editing: boolean;
  invalidId: boolean;
  hasProfile: boolean;
  hasCachedProfile: boolean;
  isError: boolean;
  isPending: boolean;
}): "error" | "loading" | "ready" {
  if (input.invalidId || (input.editing && input.isError && !input.hasProfile && !input.hasCachedProfile)) return "error";
  if (input.editing && (!input.hasProfile || input.isPending)) return "loading";
  return "ready";
}
