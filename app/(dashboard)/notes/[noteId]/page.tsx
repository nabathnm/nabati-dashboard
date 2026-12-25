import { NotePage } from "@/features/notes/components/note-page";

export default async function Page({ params }: { params: Promise<{ noteId: string }> }) {
  const { noteId } = await params;
  return <NotePage noteId={noteId} />;
}
