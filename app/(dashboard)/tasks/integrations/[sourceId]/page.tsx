import { Suspense } from "react";
import { EditSource } from "@/features/task-sources/components/source-editor";

export default async function EditTaskSourcePage({
  params,
}: PageProps<"/tasks/integrations/[sourceId]">) {
  const { sourceId } = await params;
  return (
    <Suspense>
      <EditSource sourceId={sourceId} />
    </Suspense>
  );
}
