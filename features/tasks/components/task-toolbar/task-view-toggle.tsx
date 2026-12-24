"use client";

import { CalendarDays, LayoutList } from "lucide-react";
import { cn } from "@/lib/utils";
import type { TaskView } from "./task-toolbar";

interface TaskViewToggleProps {
  view: TaskView;
  onViewChange: (view: TaskView) => void;
  onBeforeChange?: () => void;
}

const VIEW_OPTIONS: {
  id: TaskView;
  label: string;
  icon: typeof CalendarDays;
}[] = [
  { id: "calendar", label: "Kalender", icon: CalendarDays },
  { id: "list", label: "Daftar", icon: LayoutList },
];

export default function TaskViewToggle({
  view,
  onViewChange,
  onBeforeChange,
}: TaskViewToggleProps) {
  const handleSelect = (newView: TaskView) => {
    if (newView === view) return;
    onBeforeChange?.();

    const transitionDocument = document as Document & {
      startViewTransition?: (callback: () => void) => unknown;
    };

    if (transitionDocument.startViewTransition) {
      transitionDocument.startViewTransition(() => {
        onViewChange(newView);
      });
    } else {
      onViewChange(newView);
    }
  };

  return (
    <div
      role="group"
      aria-label="Pilih tampilan tugas"
      className="inline-flex h-9 items-center gap-0.5 rounded-full border border-border/60 bg-muted/60 p-1 shrink-0"
    >
      {VIEW_OPTIONS.map(option => {
        const Icon = option.icon;
        const isActive = view === option.id;

        return (
          <button
            key={option.id}
            type="button"
            aria-pressed={isActive}
            onClick={() => handleSelect(option.id)}
            className={cn(
              "inline-flex h-full items-center gap-1.5 rounded-full px-3 text-xs transition-all duration-200 cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
              isActive
                ? "bg-foreground text-background dark:bg-primary dark:text-primary-foreground font-semibold shadow-2xs"
                : "text-muted-foreground hover:text-foreground hover:bg-background/60 font-medium"
            )}
          >
            <Icon className="size-3.5 shrink-0" aria-hidden="true" />
            <span>{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
