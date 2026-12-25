"use client";

import { useEffect } from "react";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { notifyTasksChanged } from "@/features/tasks/services/task-service";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import * as service from "../services/task-source-service";
import type { SheetsSchedule, SourceConfig, SyncResult } from "../types";

const KEYS = {
  list: ["task-sources", "list"],
  connection: ["task-sources", "connection"],
  schedule: ["task-sources", "schedule"],
};
const AUTO_SYNC_MS = 15 * 60 * 1000;

export function useTaskSources() {
  return useQuery({ queryKey: KEYS.list, queryFn: service.listSources, retry: false });
}

export function useSheetsConnection(enabled = true) {
  return useQuery({
    queryKey: KEYS.connection,
    queryFn: service.getConnection,
    enabled,
    retry: false,
  });
}

export function useDisconnectSheets() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: service.disconnect,
    onSuccess: connection => queryClient.setQueryData(KEYS.connection, connection),
    onError: error => toast.error(error.message),
    // Memutuskan juga menghapus izin yang dipakai sinkron harian.
    onSettled: () => queryClient.invalidateQueries({ queryKey: KEYS.schedule }),
  });
}

export function useSchedule() {
  return useQuery({
    queryKey: KEYS.schedule,
    queryFn: service.getSchedule,
    retry: false,
  });
}

export function useScheduleActions() {
  const queryClient = useQueryClient();
  const options = {
    onSuccess: async (schedule: SheetsSchedule) => {
      // Jawaban lama yang masih di jalan tidak boleh menimpa keadaan terbaru.
      await queryClient.cancelQueries({ queryKey: KEYS.schedule });
      queryClient.setQueryData(KEYS.schedule, schedule);
    },
    onError: (error: Error) => toast.error(error.message),
  };
  return {
    enable: useMutation({ mutationFn: service.enableSchedule, ...options }),
    disable: useMutation({ mutationFn: service.disableSchedule, ...options }),
    renew: useMutation({ mutationFn: service.renewSchedule, ...options }),
  };
}

export function useInspectSpreadsheet(
  target: { spreadsheetId: string; sheetId: number | null } | null
) {
  return useQuery({
    queryKey: ["task-sources", "inspect", target],
    queryFn: () => service.inspectSpreadsheet(target!.spreadsheetId, target!.sheetId),
    enabled: target !== null,
    // Pencocokan kolom hanya dihitung sekali, jadi isi lama tidak boleh dipakai.
    staleTime: 0,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
  });
}

export function useSourcePreview(
  spreadsheetId: string,
  sheetId: number,
  config: SourceConfig | null
) {
  // JSON supaya pengaturan yang isinya sama tidak memicu permintaan baru.
  const current = JSON.stringify(config);
  const settled = useDebouncedValue(current, 500);
  const query = useQuery({
    queryKey: ["task-sources", "preview", spreadsheetId, sheetId, settled],
    queryFn: () =>
      service.previewSource({ spreadsheetId, sheetId, config: JSON.parse(settled) }),
    enabled: settled !== "null",
    placeholderData: keepPreviousData,
    staleTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
  });
  return { ...query, isUpdating: query.isFetching || settled !== current };
}

function refreshSources(queryClient: QueryClient) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: KEYS.list }),
    queryClient.invalidateQueries({ queryKey: KEYS.connection }),
  ]);
}

function describeSync({ inserted, updated, missing }: SyncResult): string {
  const parts = [
    inserted > 0 && `${inserted} tugas baru`,
    updated > 0 && `${updated} diperbarui`,
    missing > 0 && `${missing} tidak ada lagi di sheet`,
  ].filter(Boolean);
  return parts.length > 0
    ? `Sinkron selesai: ${parts.join(", ")}.`
    : "Tidak ada perubahan di sheet.";
}

export function useSourceActions() {
  const queryClient = useQueryClient();

  const sync = useMutation({
    mutationFn: ({ id, confirmMissing }: { id: string; confirmMissing?: boolean }) =>
      service.syncSource(id, confirmMissing),
    onSuccess: result => toast.success(describeSync(result)),
    onError: error => toast.error(error.message, { duration: 10000 }),
    onSettled: () => {
      // Sinkron yang terhenti di tengah jalan mungkin sudah menambah tugas.
      notifyTasksChanged();
      return refreshSources(queryClient);
    },
  });

  const update = useMutation({
    mutationFn: ({
      id,
      ...patch
    }: { id: string } & Parameters<typeof service.updateSource>[1]) =>
      service.updateSource(id, patch),
    onError: error => toast.error(error.message),
    onSettled: () => refreshSources(queryClient),
  });

  const remove = useMutation({
    mutationFn: ({ id, deleteTasks }: { id: string; deleteTasks: boolean }) =>
      service.deleteSource(id, deleteTasks),
    onSuccess: () => toast.success("Sumber dihapus."),
    onSettled: () => {
      notifyTasksChanged();
      return refreshSources(queryClient);
    },
  });

  return { sync, update, remove };
}

const lastAttempts = new Map<string, number>();

/** Menyinkronkan sumber yang sudah lama tidak diperbarui, tanpa mengganggu pengguna. */
export function useAutoSyncSources() {
  const queryClient = useQueryClient();
  const { data: sources } = useTaskSources();
  const { data: connection } = useSheetsConnection(
    Boolean(sources?.some(source => source.is_active))
  );
  const isConnected = connection?.connected ?? false;

  useEffect(() => {
    if (!sources || !isConnected) return;
    const now = Date.now();
    const due = sources.filter(source => {
      const syncedAt = source.last_synced_at ? Date.parse(source.last_synced_at) : 0;
      const last = Math.max(syncedAt, lastAttempts.get(source.id) ?? 0);
      const canSync = source.status === "ok" || source.status === "error";
      return source.is_active && canSync && now - last > AUTO_SYNC_MS;
    });
    if (due.length === 0) return;
    due.forEach(source => lastAttempts.set(source.id, now));

    void (async () => {
      for (const source of due) {
        // Kegagalan sudah tercatat di sumbernya dan terlihat di halaman Sumber Tugas.
        await service.syncSource(source.id).catch(() => null);
      }
      notifyTasksChanged();
      await refreshSources(queryClient);
    })();
  }, [sources, isConnected, queryClient]);
}
