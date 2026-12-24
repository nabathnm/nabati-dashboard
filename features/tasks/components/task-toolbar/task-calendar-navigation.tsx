"use client";

import { format } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

interface TaskCalendarNavigationProps {
  currentMonth: Date;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onToday: () => void;
}

export default function TaskCalendarNavigation({
  currentMonth,
  onPrevMonth,
  onNextMonth,
  onToday,
}: TaskCalendarNavigationProps) {
  return (
    <div className="flex shrink-0 items-center gap-2">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="h-9 rounded-full border border-border/60 bg-background/60 px-3.5 text-xs font-medium text-muted-foreground hover:bg-muted/70 hover:text-foreground transition-colors cursor-pointer"
        onClick={onToday}
      >
        Hari Ini
      </Button>

      <div className="inline-flex h-9 items-center gap-0.5 rounded-full border border-border/60 bg-muted/60 p-1">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="size-7 rounded-full text-muted-foreground hover:bg-background/80 hover:text-foreground transition-colors cursor-pointer"
          aria-label="Bulan sebelumnya"
          onClick={onPrevMonth}
        >
          <ChevronLeft className="size-3.5" aria-hidden="true" />
        </Button>

        <span className="min-w-28 px-2 text-center text-xs font-semibold tracking-tight text-foreground tabular-nums select-none">
          {format(currentMonth, "MMMM yyyy")}
        </span>

        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="size-7 rounded-full text-muted-foreground hover:bg-background/80 hover:text-foreground transition-colors cursor-pointer"
          aria-label="Bulan berikutnya"
          onClick={onNextMonth}
        >
          <ChevronRight className="size-3.5" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
