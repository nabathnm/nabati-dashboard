import { Suspense } from "react";
import { NotesHome } from "@/features/notes/components/notes-home";

export default function NotesPage() {
  return (
    <Suspense>
      <NotesHome />
    </Suspense>
  );
}
