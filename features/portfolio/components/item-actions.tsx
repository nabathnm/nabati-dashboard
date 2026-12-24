import { Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ItemActionsProps {
  name: string;
  onEdit: () => void;
  onDelete: () => void;
}

export function ItemActions({ name, onEdit, onDelete }: ItemActionsProps) {
  return (
    <div className="flex shrink-0 gap-1">
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Edit ${name}`}
        title="Edit"
        onClick={onEdit}
        className="size-11 text-muted-foreground sm:size-9"
      >
        <Pencil aria-hidden="true" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Hapus ${name}`}
        title="Hapus"
        onClick={onDelete}
        className="size-11 text-muted-foreground hover:text-rose-700 sm:size-9 dark:hover:text-rose-300"
      >
        <Trash2 aria-hidden="true" />
      </Button>
    </div>
  );
}
