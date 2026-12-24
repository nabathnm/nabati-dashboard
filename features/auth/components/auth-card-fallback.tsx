"use client";

import { Loader2 } from "lucide-react";

export function AuthCardFallback() {
  return (
    <div className="relative w-full max-w-md h-96 rounded-2xl border border-border/50 glass-card p-8 flex items-center justify-center">
      <Loader2 className="size-8 animate-spin text-primary" />
    </div>
  );
}
