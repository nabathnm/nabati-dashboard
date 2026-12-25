import { Suspense } from "react";
import { SourceList } from "@/features/task-sources/components/source-list";

export default function TaskSourcesPage() {
  return (
    <Suspense>
      <SourceList />
    </Suspense>
  );
}
