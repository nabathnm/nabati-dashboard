"use client";

import { FileText } from "lucide-react";
import { cn } from "@/lib/utils";

export function NoteIcon({
  icon,
  className,
}: {
  icon: string | null;
  className?: string;
}) {
  return icon ? (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex size-4 shrink-0 items-center justify-center text-sm leading-none",
        className
      )}
    >
      {icon}
    </span>
  ) : (
    <FileText
      aria-hidden="true"
      className={cn("size-4 shrink-0 text-muted-foreground", className)}
    />
  );
}
