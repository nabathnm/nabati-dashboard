"use client";

import type { ReactNode } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { usePortfolioList } from "../hooks/use-portfolio";
import type { PortfolioItemMap, PortfolioKind } from "../types";

interface PortfolioSectionProps<K extends PortfolioKind> {
  id: string;
  kind: K;
  title: string;
  emptyText: string;
  createLabel: string;
  onCreate: () => void;
  children: (items: PortfolioItemMap[K][]) => ReactNode;
}

export function PortfolioSection<K extends PortfolioKind>({
  id,
  kind,
  title,
  emptyText,
  createLabel,
  onCreate,
  children,
}: PortfolioSectionProps<K>) {
  const { data: items, isPending, isError, error, refetch } = usePortfolioList(kind);
  const headingId = `${id}-heading`;

  return (
    <section id={id} aria-labelledby={headingId} className="min-w-0 scroll-mt-20">
      <div className="mb-3 flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <h2 id={headingId} className="text-lg font-bold tracking-tight">
          {title}
          {items && (
            <span className="ml-2 text-sm font-medium text-muted-foreground tabular-nums">
              {items.length}
            </span>
          )}
        </h2>
        <Button variant="outline" onClick={onCreate} className="h-11 bg-card sm:h-9">
          <Plus aria-hidden="true" />
          {createLabel}
        </Button>
      </div>

      {isPending ? (
        <div role="status" aria-label={`Memuat ${title}`} className="space-y-2">
          <Skeleton className="h-20 rounded-xl" />
          <Skeleton className="h-20 rounded-xl" />
        </div>
      ) : isError ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4 text-sm"
        >
          <p>{error.message} Periksa apakah layanan API portfolio sedang berjalan.</p>
          <Button variant="outline" onClick={() => refetch()} className="h-11 sm:h-9">
            Coba lagi
          </Button>
        </div>
      ) : items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border bg-card/50 p-5 text-sm text-muted-foreground">
          {emptyText}
        </p>
      ) : (
        children(items)
      )}
    </section>
  );
}
