import { TOOL_CATEGORY_LABELS } from "../resources";
import type { Tool } from "../types";
import { ToolIcon } from "./tool-icon";

interface ToolListProps {
  tools: Tool[];
  onEdit: (id: number) => void;
}

function groupByCategory(tools: Tool[]) {
  const groups = Object.entries(TOOL_CATEGORY_LABELS).map(([category, label]) => ({
    label,
    tools: tools.filter(tool => tool.category === category),
  }));
  const uncategorized = tools.filter(
    tool => !tool.category || !(tool.category in TOOL_CATEGORY_LABELS)
  );
  return [...groups, { label: "Tanpa kategori", tools: uncategorized }].filter(
    group => group.tools.length > 0
  );
}

export function ToolList({ tools, onEdit }: ToolListProps) {
  return (
    <div className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5">
      <p className="text-xs text-muted-foreground">
        Pilih tool untuk mengubah atau menghapusnya.
      </p>
      {groupByCategory(tools).map(group => (
        <div key={group.label}>
          <h3 className="mb-2 text-sm font-medium text-muted-foreground">
            {group.label}
          </h3>
          <ul className="flex flex-wrap gap-2">
            {group.tools.map(tool => {
              const name = tool.name || "Tanpa nama";
              return (
                <li key={tool.id} className="max-w-full">
                  <button
                    type="button"
                    aria-label={`Edit ${name}`}
                    onClick={() => onEdit(tool.id)}
                    className="flex min-h-11 max-w-full cursor-pointer items-center gap-2 rounded-lg border border-border bg-background px-2.5 text-sm font-medium transition-colors hover:border-foreground/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:min-h-9"
                  >
                    {tool.svg && (
                      <span className="flex size-6 shrink-0 items-center justify-center rounded bg-white">
                        <ToolIcon svg={tool.svg} className="size-4" />
                      </span>
                    )}
                    <span className="truncate">{name}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}
