"use client";

import { useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MANUAL_CATEGORY_OPTIONS } from "@/features/tasks/constants/category-config";
import type { TaskCategory } from "@/features/tasks/types";
import { findColumn } from "../columns";
import { useSourcePreview } from "../hooks/use-task-sources";
import { normalizeText } from "../parse-values";
import { columnLetter } from "../sheet-url";
import type {
  ColumnRef,
  DateOrder,
  InspectResult,
  SourceConfig,
  SourceField,
  StatusValue,
  TaskSource,
  TaskSourceInput,
} from "../types";
import { SelectField } from "./select-field";
import { SourcePreview } from "./source-preview";

type ColumnIndexes = Partial<Record<SourceField, number>>;

const FIELDS: { field: SourceField; label: string; hint?: string }[] = [
  { field: "title", label: "Judul tugas" },
  { field: "due", label: "Tenggat" },
  { field: "status", label: "Status" },
  { field: "description", label: "Deskripsi" },
  { field: "group", label: "Mata kuliah atau grup" },
  { field: "assignee", label: "Penanggung jawab" },
  { field: "id", label: "ID unik", hint: "Kode yang tidak pernah berubah, jika ada" },
];
const DATE_ORDERS: { value: DateOrder; label: string }[] = [
  { value: "DMY", label: "Hari dulu, 31/12/2026" },
  { value: "MDY", label: "Bulan dulu, 12/31/2026" },
];
const STATUSES: { value: StatusValue; label: string }[] = [
  { value: "todo", label: "Belum mulai" },
  { value: "in_progress", label: "Sedang dikerjakan" },
  { value: "done", label: "Selesai" },
];
const CATEGORIES = MANUAL_CATEGORY_OPTIONS.map(({ value, label }) => ({ value, label }));
const UNUSED = "unused";
const NO_ROW: string[] = [];
/** Mengganti salah satunya mengubah identitas setiap baris. */
const IDENTITY_FIELDS: SourceField[] = ["title", "group", "id"];

const cellCount = (row: string[]) => row.filter(cell => cell.trim()).length;

/** Baris pertama yang terisi paling lebar biasanya judul kolom, bukan judul tabel. */
function guessHeaderRow(rows: string[][]): number {
  const widest = Math.max(0, ...rows.map(cellCount));
  return Math.max(
    1,
    rows.findIndex(row => cellCount(row) >= widest / 2 && cellCount(row) > 1) + 1
  );
}

function resolveIndexes(config: SourceConfig, headers: string[]): ColumnIndexes {
  const entries = Object.entries(config.columns) as [SourceField, ColumnRef][];
  return Object.fromEntries(
    entries.flatMap(([field, ref]) => {
      const index = findColumn(headers, ref);
      return index === null ? [] : [[field, index]];
    })
  );
}

interface SourceFormProps {
  inspect: InspectResult;
  source?: TaskSource;
  isSaving: boolean;
  onSubmit: (input: TaskSourceInput) => void;
}

export function SourceForm({ inspect, source, isSaving, onSubmit }: SourceFormProps) {
  const { rows, spreadsheetId, sheetId } = inspect;
  const sheetTitle = inspect.sheets.find(sheet => sheet.sheetId === sheetId)?.title ?? "";
  const saved = source?.config;

  const [headerRow, setHeaderRow] = useState(
    () => saved?.headerRow ?? guessHeaderRow(rows)
  );
  const headers = rows[headerRow - 1] ?? NO_ROW;
  const [indexes, setIndexes] = useState<ColumnIndexes>(() =>
    saved ? resolveIndexes(saved, headers) : {}
  );
  const [dateOrder, setDateOrder] = useState<DateOrder>(saved?.dateOrder ?? "DMY");
  const [onlyAssignee, setOnlyAssignee] = useState(saved?.onlyAssignee ?? "");
  const [statusMap, setStatusMap] = useState(saved?.statusMap ?? {});
  const [statusLabels, setStatusLabels] = useState<Record<string, string>>({});
  const [category, setCategory] = useState<TaskCategory>(
    source?.default_category ?? "Kuliah"
  );
  const [name, setName] = useState(source?.name ?? inspect.title);

  const columnOptions = useMemo(
    () =>
      headers.flatMap((header, index) =>
        header.trim()
          ? [{ value: String(index), label: `${columnLetter(index)} · ${header.trim()}` }]
          : []
      ),
    [headers]
  );

  const config = useMemo<SourceConfig | null>(() => {
    const refs = Object.fromEntries(
      Object.entries(indexes).map(([field, index]) => [
        field,
        { index, name: headers[index]?.trim() ?? "" },
      ])
    ) as Partial<Record<SourceField, ColumnRef>>;
    if (!refs.title) return null;
    return {
      headerRow,
      columns: { ...refs, title: refs.title },
      dateOrder,
      statusMap: refs.status ? statusMap : {},
      onlyAssignee: (refs.assignee && onlyAssignee.trim()) || null,
    };
  }, [indexes, headers, headerRow, dateOrder, statusMap, onlyAssignee]);

  const preview = useSourcePreview(spreadsheetId, sheetId, config);

  const unknownStatuses = preview.data?.unknownStatuses ?? [];
  const statusKeys = [
    ...new Set([
      ...Object.keys(statusMap),
      ...unknownStatuses.map(value => normalizeText(value) || value),
    ]),
  ].sort();
  const labelOf = (key: string) =>
    statusLabels[key] ??
    unknownStatuses.find(value => (normalizeText(value) || value) === key) ??
    key;

  const identityChanged = Boolean(
    saved &&
    IDENTITY_FIELDS.some(
      field => saved.columns[field]?.name !== config?.columns[field]?.name
    )
  );

  const changeHeaderRow = (value: string) => {
    setHeaderRow(Number(value));
    setIndexes({});
  };

  const changeColumn = (field: SourceField, value: string) => {
    const rest = { ...indexes };
    delete rest[field];
    setIndexes(value === UNUSED ? rest : { ...rest, [field]: Number(value) });
  };

  const getSamples = (index: number | undefined) => {
    if (index === undefined) return undefined;
    const samples = rows
      .slice(headerRow)
      .map(row => row[index]?.trim())
      .filter(Boolean)
      .slice(0, 3);
    return samples.length > 0 ? `Isi: ${samples.join(", ")}` : "Kolom ini masih kosong";
  };

  const canSave =
    config !== null && preview.isSuccess && !preview.isUpdating && Boolean(name.trim());

  return (
    <form
      className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]"
      onSubmit={event => {
        event.preventDefault();
        if (!config || !canSave || isSaving) return;
        onSubmit({
          name: name.trim(),
          spreadsheet_id: spreadsheetId,
          sheet_id: sheetId,
          sheet_title: sheetTitle,
          default_category: category,
          config,
        });
      }}
    >
      <div className="min-w-0 space-y-8">
        <fieldset className="min-w-0 space-y-4">
          <legend className="text-base font-semibold text-foreground">Kolom</legend>
          <SelectField
            label="Baris judul kolom"
            value={String(headerRow)}
            options={rows.map((row, index) => ({
              value: String(index + 1),
              label: `Baris ${index + 1} · ${row.filter(cell => cell.trim()).join(", ") || "kosong"}`,
            }))}
            onChange={changeHeaderRow}
          />
          {columnOptions.length === 0 ? (
            <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">
              Baris {headerRow} kosong. Pilih baris yang berisi nama kolom.
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {FIELDS.map(({ field, label, hint }) => {
                const isRequired = field === "title";
                const index = indexes[field];
                const lost = index === undefined && saved?.columns[field]?.name;
                return (
                  <SelectField
                    key={field}
                    label={label}
                    required={isRequired}
                    placeholder="Pilih kolom"
                    value={
                      index === undefined ? (isRequired ? null : UNUSED) : String(index)
                    }
                    options={
                      isRequired
                        ? columnOptions
                        : [{ value: UNUSED, label: "Tidak dipakai" }, ...columnOptions]
                    }
                    onChange={value => changeColumn(field, value)}
                    hint={
                      lost
                        ? `Sebelumnya memakai kolom "${lost}"`
                        : (getSamples(index) ?? hint)
                    }
                  />
                );
              })}
            </div>
          )}
          {identityChanged && config && (
            <p className="rounded-lg bg-amber-500/10 px-3 py-2.5 text-sm text-amber-900 dark:text-amber-200">
              Mengganti kolom judul, grup, atau ID membuat semua baris dianggap tugas
              baru. Tugas lama tetap ada dan ditandai tidak ada lagi di sheet.
            </p>
          )}
        </fieldset>

        {config && (
          <fieldset className="min-w-0 space-y-4">
            <legend className="text-base font-semibold text-foreground">
              Cara membaca isinya
            </legend>
            <div className="grid gap-4 sm:grid-cols-2">
              {config.columns.due && (
                <SelectField
                  label="Urutan tanggal"
                  value={dateOrder}
                  options={DATE_ORDERS}
                  onChange={setDateOrder}
                  hint="Dipakai jika tanggal ditulis sebagai teks"
                />
              )}
              {config.columns.assignee && (
                <div className="space-y-1.5">
                  <Label htmlFor="only-assignee" className="leading-5">
                    Hanya tugas milik
                  </Label>
                  <Input
                    id="only-assignee"
                    value={onlyAssignee}
                    maxLength={200}
                    placeholder="Semua orang"
                    onChange={event => setOnlyAssignee(event.target.value)}
                    className="h-11 font-normal text-foreground sm:h-9"
                  />
                  <p className="text-xs text-muted-foreground">
                    Cukup sebagian nama, misalnya nama panggilan
                  </p>
                </div>
              )}
              <SelectField
                label="Kategori tugas"
                value={category}
                options={CATEGORIES}
                onChange={setCategory}
                hint={source ? "Berlaku untuk tugas baru saja" : undefined}
              />
            </div>

            {config.columns.status && statusKeys.length > 0 && (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  Status berikut belum dikenali dan dianggap belum mulai sampai Anda
                  memilih artinya.
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  {statusKeys.map(key => (
                    <SelectField
                      key={key}
                      label={labelOf(key)}
                      value={statusMap[key] ?? null}
                      options={STATUSES}
                      placeholder="Pilih artinya"
                      onChange={value => {
                        setStatusLabels(labels => ({ ...labels, [key]: labelOf(key) }));
                        setStatusMap(map => ({ ...map, [key]: value }));
                      }}
                    />
                  ))}
                </div>
              </div>
            )}
          </fieldset>
        )}

        {config && (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="source-name" className="leading-5">
                Nama sumber
              </Label>
              <Input
                id="source-name"
                value={name}
                maxLength={120}
                onChange={event => setName(event.target.value)}
                aria-invalid={name.trim() ? undefined : true}
                className="h-11 font-normal text-foreground sm:h-9"
              />
              {!name.trim() && (
                <p className="text-xs text-rose-700 dark:text-rose-300">
                  Nama wajib diisi.
                </p>
              )}
            </div>
            <Button
              type="submit"
              disabled={!canSave || isSaving}
              className="h-11 w-full sm:h-9 sm:w-auto"
            >
              {isSaving && <Loader2 className="animate-spin" aria-hidden="true" />}
              {isSaving
                ? "Menyimpan dan mengimpor"
                : source
                  ? "Simpan dan sinkronkan"
                  : "Simpan dan impor"}
            </Button>
          </div>
        )}
      </div>

      <div className="min-w-0 lg:sticky lg:top-20">
        <SourcePreview
          preview={preview.data}
          error={preview.error}
          isReady={config !== null}
          isUpdating={preview.isUpdating}
        />
      </div>
    </form>
  );
}
