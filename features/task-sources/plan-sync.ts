import type { NormalizedRow } from "./normalize-rows";
import type { SourceData } from "./types";

export interface ExistingTask {
  id: string;
  external_id: string;
  title: string;
  description: string | null;
  due_date: string | null;
  progress: number;
  is_completed: boolean;
  source_data: SourceData | null;
  source_missing_at: string | null;
}

export type NewTask = Omit<ExistingTask, "id">;

export interface SyncPlan {
  inserts: NewTask[];
  updates: ExistingTask[];
  /** Tugas yang barisnya baru saja hilang dari sheet. */
  missing: ExistingTask[];
  /** true jika terlalu banyak baris hilang sekaligus untuk dianggap wajar. */
  suspicious: boolean;
}

const sameTitleAndDue = (a: SourceData, b: SourceData) =>
  `${a.title}\u0000${a.dueRaw}` === `${b.title}\u0000${b.dueRaw}`;

function completion(progress: number) {
  return { progress, is_completed: progress === 100 };
}

/** Field hanya ditimpa jika nilainya di sheet berubah, agar perubahan di dashboard aman. */
function mergeTask(task: ExistingTask, row: NormalizedRow): ExistingTask | null {
  const previous = task.source_data;
  const data = { ...row.data };

  // Tebakan tahun tidak boleh bergeser hanya karena waktu berjalan.
  if (row.yearGuessed && previous?.due && previous.dueRaw === data.dueRaw) {
    data.due = previous.due;
  }

  const next: ExistingTask = {
    ...task,
    external_id: row.externalId,
    source_data: data,
    source_missing_at: null,
  };
  if (data.title !== previous?.title) next.title = data.title;
  if (data.description !== previous?.description) next.description = data.description;
  if (data.due !== previous?.due) next.due_date = data.due;
  if (data.progress !== null && data.progress !== previous?.progress) {
    Object.assign(next, completion(data.progress));
  }

  const isSame =
    task.external_id === next.external_id &&
    !task.source_missing_at &&
    previous !== null &&
    (Object.keys(data) as (keyof SourceData)[]).every(key => data[key] === previous[key]);
  return isSame ? null : next;
}

export function planSync(
  rows: NormalizedRow[],
  existing: ExistingTask[],
  dismissedIds: string[],
  now: Date
): SyncPlan {
  const dismissed = new Set(dismissedIds);
  const unmatched = new Map(existing.map(task => [task.external_id, task]));
  const updates: ExistingTask[] = [];
  const newRows: NormalizedRow[] = [];

  const merge = (task: ExistingTask, row: NormalizedRow) => {
    unmatched.delete(task.external_id);
    const updated = mergeTask(task, row);
    if (updated) updates.push(updated);
  };

  for (const row of rows) {
    const task = unmatched.get(row.externalId);
    if (task) merge(task, row);
    else if (!dismissed.has(row.externalId)) newRows.push(row);
  }

  // ID berubah saat kolom ID atau kelompok diganti, jadi cocokkan lagi lewat isinya.
  const inserts: NewTask[] = [];
  for (const row of newRows) {
    const twins = [...unmatched.values()].filter(
      task => task.source_data && sameTitleAndDue(task.source_data, row.data)
    );
    if (twins.length === 1) {
      merge(twins[0], row);
      continue;
    }
    inserts.push({
      external_id: row.externalId,
      title: row.data.title,
      description: row.data.description,
      due_date: row.data.due,
      ...completion(row.data.progress ?? 0),
      source_data: row.data,
      source_missing_at: null,
    });
  }

  const present = existing.filter(task => !task.source_missing_at).length;
  const missing = [...unmatched.values()]
    .filter(task => !task.source_missing_at)
    .map(task => ({ ...task, source_missing_at: now.toISOString() }));

  return {
    inserts,
    updates,
    missing,
    suspicious: missing.length > 3 && missing.length > present / 2,
  };
}
