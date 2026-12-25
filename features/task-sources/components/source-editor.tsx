"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ExternalLink, Loader2, RefreshCw } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/page-header";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import {
  useInspectSpreadsheet,
  useSheetsConnection,
  useSourceActions,
  useTaskSources,
} from "../hooks/use-task-sources";
import { createSource, updateSource } from "../services/task-source-service";
import { buildSheetUrl, parseSheetUrl } from "../sheet-url";
import type { TaskSource, TaskSourceInput } from "../types";
import { SelectField } from "./select-field";
import { SheetsConnection } from "./sheets-connection";
import { SourceForm } from "./source-form";

const LIST_PATH = "/tasks/integrations";

function EditorHeader({ title }: { title: string }) {
  return (
    <div className="space-y-2">
      <Link
        href={LIST_PATH}
        className="inline-flex min-h-11 items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground sm:min-h-0"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Sumber Tugas
      </Link>
      <PageHeader title={title} />
    </div>
  );
}

function useSaveSource(source?: TaskSource) {
  const router = useRouter();
  const { sync } = useSourceActions();
  const [isSaving, setIsSaving] = useState(false);

  const save = async (input: TaskSourceInput) => {
    setIsSaving(true);
    try {
      const id = source?.id ?? (await createSource(input));
      if (source) await updateSource(source.id, input);
      // Sinkron yang gagal tetap tersimpan dan pesannya terlihat di daftar sumber.
      await sync.mutateAsync({ id }).catch(() => null);
      router.push(LIST_PATH);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal menyimpan sumber.");
      setIsSaving(false);
    }
  };
  return { save, isSaving };
}

interface SheetEditorProps {
  target: { spreadsheetId: string; sheetId: number | null };
  source?: TaskSource;
  onSheetChange?: (sheetId: number) => void;
}

function SheetEditor({ target, source, onSheetChange }: SheetEditorProps) {
  const queryClient = useQueryClient();
  const { data, error, isPending, isFetching, refetch } = useInspectSpreadsheet(target);
  const { save, isSaving } = useSaveSource(source);

  if (isPending) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Membaca spreadsheet">
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }
  if (error) {
    return (
      <div role="alert" className="space-y-3 rounded-xl border border-border bg-card p-4">
        <p className="text-sm text-foreground">{error.message}</p>
        <Button
          variant="outline"
          className="h-11 sm:h-9"
          disabled={isFetching}
          onClick={() => refetch()}
        >
          Coba lagi
        </Button>
      </div>
    );
  }
  if (source && data.sheetId !== source.sheet_id) {
    return (
      <p role="alert" className="rounded-xl border border-border bg-card p-4 text-sm">
        Worksheet &quot;{source.sheet_title}&quot; sudah tidak ada di spreadsheet ini.
        Hapus sumber ini lalu tambahkan worksheet penggantinya.
      </p>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        {onSheetChange && (
          <div className="w-full sm:max-w-sm">
            <SelectField
              label="Worksheet"
              value={String(data.sheetId)}
              options={data.sheets.map(sheet => ({
                value: String(sheet.sheetId),
                label: sheet.title,
              }))}
              onChange={value => onSheetChange(Number(value))}
            />
          </div>
        )}
        <Button
          variant="outline"
          className="h-11 sm:h-9"
          disabled={isFetching}
          onClick={() => {
            void refetch();
            void queryClient.invalidateQueries({ queryKey: ["task-sources", "preview"] });
          }}
        >
          <RefreshCw className={cn(isFetching && "animate-spin")} aria-hidden="true" />
          Baca ulang sheet
        </Button>
        <a
          href={buildSheetUrl(data.spreadsheetId, data.sheetId)}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(buttonVariants({ variant: "ghost" }), "h-11 sm:h-9")}
        >
          <ExternalLink aria-hidden="true" />
          Buka di Google Sheets
        </a>
      </div>
      {data.rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">Worksheet ini masih kosong.</p>
      ) : (
        <SourceForm
          key={data.sheetId}
          inspect={data}
          source={source}
          isSaving={isSaving}
          onSubmit={save}
        />
      )}
    </div>
  );
}

export function NewSource() {
  const { data: connection } = useSheetsConnection();
  const [url, setUrl] = useState("");
  const [target, setTarget] = useState<SheetEditorProps["target"] | null>(null);
  const [isInvalid, setIsInvalid] = useState(false);

  return (
    <div className="space-y-6">
      <EditorHeader title="Tambah sumber tugas" />
      <SheetsConnection />
      {connection?.connected && (
        <>
          <form
            className="max-w-2xl space-y-1.5"
            onSubmit={event => {
              event.preventDefault();
              const parsed = parseSheetUrl(url);
              setIsInvalid(!parsed);
              setTarget(parsed);
            }}
          >
            <Label htmlFor="sheet-url" className="leading-5">
              Link Google Sheets
            </Label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                id="sheet-url"
                inputMode="url"
                autoComplete="off"
                value={url}
                placeholder="https://docs.google.com/spreadsheets/d/..."
                aria-invalid={isInvalid || undefined}
                aria-describedby="sheet-url-note"
                onChange={event => setUrl(event.target.value)}
                className="h-11 font-normal text-foreground sm:h-9"
              />
              <Button type="submit" disabled={!url.trim()} className="h-11 sm:h-9">
                Baca sheet
              </Button>
            </div>
            <p
              id="sheet-url-note"
              className={cn(
                "text-xs",
                isInvalid ? "text-rose-700 dark:text-rose-300" : "text-muted-foreground"
              )}
            >
              {isInvalid
                ? "Link ini bukan link Google Sheets. Salin dari bilah alamat saat sheet terbuka."
                : "Akun Google yang terhubung harus bisa membuka sheet ini."}
            </p>
          </form>
          {target && (
            <SheetEditor
              target={target}
              onSheetChange={sheetId => setTarget({ ...target, sheetId })}
            />
          )}
        </>
      )}
    </div>
  );
}

export function EditSource({ sourceId }: { sourceId: string }) {
  const { data: connection } = useSheetsConnection();
  const { data: sources, error, isPending } = useTaskSources();
  const source = sources?.find(item => item.id === sourceId);

  return (
    <div className="space-y-6">
      <EditorHeader title={source ? `Ubah ${source.name}` : "Ubah sumber tugas"} />
      {isPending ? (
        <div className="flex justify-center py-10">
          <Loader2
            className="size-5 animate-spin text-muted-foreground"
            aria-label="Memuat sumber"
          />
        </div>
      ) : !source ? (
        <p role="alert" className="text-sm text-foreground">
          {error?.message ?? "Sumber ini tidak ditemukan. Mungkin sudah dihapus."}
        </p>
      ) : (
        <>
          <SheetsConnection />
          {connection?.connected && (
            <SheetEditor
              target={{ spreadsheetId: source.spreadsheet_id, sheetId: source.sheet_id }}
              source={source}
            />
          )}
        </>
      )}
    </div>
  );
}
