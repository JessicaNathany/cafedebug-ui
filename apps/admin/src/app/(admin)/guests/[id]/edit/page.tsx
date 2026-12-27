import { GuestEditorPage } from "@/features/guests/components/guest-editor-page";

export default async function EditGuestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <GuestEditorPage id={id} />;
}
