import { Suspense } from "react";
import { NewSource } from "@/features/task-sources/components/source-editor";

export default function NewTaskSourcePage() {
  return (
    <Suspense>
      <NewSource />
    </Suspense>
  );
}
