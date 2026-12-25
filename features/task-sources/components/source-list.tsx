"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import {
  useAutoSyncSources,
  useSheetsConnection,
  useTaskSources,
} from "../hooks/use-task-sources";
import { DailySync } from "./daily-sync";
import { SheetsConnection } from "./sheets-connection";
import { SourceListItem } from "./source-list-item";

export function SourceList() {
  const { data: sources, error, isPending, refetch } = useTaskSources();
  const { data: connection } = useSheetsConnection();
  useAutoSyncSources();
  const isConnected = connection?.connected ?? false;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sumber Tugas"
        description="Tugas dari Google Sheets masuk ke daftar tugas Anda dan diperbarui saat Nabatu dibuka."
      >
        <Link
          href="/tasks"
          className={cn(buttonVariants({ variant: "outline" }), "h-11 sm:h-9")}
        >
          Lihat tugas
        </Link>
        <Link
          href="/tasks/integrations/new"
          className={cn(buttonVariants(), "h-11 sm:h-9")}
        >
          <Plus aria-hidden="true" />
          Tambah sumber
        </Link>
      </PageHeader>

      <SheetsConnection />

      {isPending ? (
        <Skeleton className="h-32 w-full rounded-xl" />
      ) : error ? (
        <div
          role="alert"
          className="space-y-3 rounded-xl border border-border bg-card p-4"
        >
          <p className="text-sm wrap-anywhere text-foreground">{error.message}</p>
          <Button variant="outline" className="h-11 sm:h-9" onClick={() => refetch()}>
            Coba lagi
          </Button>
        </div>
      ) : sources.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
          Belum ada sumber. Tambahkan link Google Sheets, lalu pilih kolom mana yang
          berisi judul dan tenggat.
        </p>
      ) : (
        <ul className="divide-y divide-border rounded-xl border border-border bg-card">
          {sources.map(source => (
            <SourceListItem key={source.id} source={source} canSync={isConnected} />
          ))}
        </ul>
      )}

      {(sources?.length ?? 0) > 0 && <DailySync isConnected={isConnected} />}
    </div>
  );
}
