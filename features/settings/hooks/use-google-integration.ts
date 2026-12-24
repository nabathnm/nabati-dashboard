import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  pullTasksFromGoogleCalendar,
  syncAllTasksToGoogleCalendar,
} from "@/features/tasks/services/task-service";
import { supabase } from "@/lib/supabase";
import {
  findGoogleIdentity,
  getGoogleConnection,
  type GoogleConnection,
} from "../services/google-connection-service";

const INITIAL_STATUS: GoogleConnection = {
  user: null,
  statusAvailable: false,
  connected: false,
  email: null,
  lastSyncedAt: null,
  calendarSyncEnabled: true,
};

function getRedirectError(searchParams: URLSearchParams): string {
  const reason = searchParams.get("google_error");
  if (reason) return `Koneksi Google gagal: ${reason}`;
  if (searchParams.get("google") === "error" || searchParams.get("gmail") === "error") {
    return "Gagal menghubungkan akun Google. Silakan periksa izin dan coba lagi.";
  }
  return "";
}

export function useGoogleIntegration() {
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<GoogleConnection>(INITIAL_STATUS);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [syncingCalendar, setSyncingCalendar] = useState(false);
  const [error, setError] = useState("");

  const refreshStatus = useCallback(async () => {
    setLoading(true);
    try {
      setStatus(await getGoogleConnection());
    } catch {
      setError("Status koneksi Google tidak dapat dimuat. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let ignore = false;

    getGoogleConnection()
      .then(connection => {
        if (!ignore) setStatus(connection);
      })
      .catch(() => {
        if (!ignore) {
          setError("Status koneksi Google tidak dapat dimuat. Silakan coba lagi.");
        }
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    if ((searchParams.get("google") || searchParams.get("gmail")) === "connected") {
      toast.success("Akun Google (Gmail & Calendar) berhasil terhubung!");
      window.history.replaceState({}, "", window.location.pathname);
    }

    const googleError = searchParams.get("google_error");
    if (googleError) {
      toast.error(`Koneksi Google gagal: ${googleError}`);
      window.history.replaceState({}, "", window.location.pathname);
    }

    return () => {
      ignore = true;
    };
  }, [searchParams]);

  function handleConnectGoogle() {
    setConnecting(true);
    setError("");

    try {
      const url = new URL("/api/gmail/connect?returnTo=/settings", window.location.origin)
        .href;
      window.location.assign(url);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal memulai koneksi Google.";
      setError(msg);
      toast.error(msg);
      setConnecting(false);
    }
  }

  async function handleDisconnectGoogle() {
    setDisconnecting(true);
    setError("");

    try {
      const response = await fetch("/api/gmail/disconnect", { method: "POST" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const { data } = await supabase.auth.getUser();
      const identity = findGoogleIdentity(data?.user);
      if (identity) await supabase.auth.unlinkIdentity(identity);

      toast.success("Integrasi Google berhasil diputuskan.");
      await refreshStatus();
    } catch {
      setError("Koneksi gagal diputus. Silakan coba kembali.");
      toast.error("Koneksi gagal diputus.");
    } finally {
      setDisconnecting(false);
    }
  }

  async function handleSyncTasksToCalendar() {
    setSyncingCalendar(true);
    try {
      const summary = await syncAllTasksToGoogleCalendar();
      const now = new Date().toISOString();
      setStatus(prev => ({
        ...prev,
        lastSyncedAt: now,
      }));

      if (summary.errors.length > 0) {
        toast.error(
          `Sebagian gagal disinkronkan (${summary.failed}/${summary.total}): ${summary.errors[0]}`
        );
      }

      if (summary.total === 0) {
        toast.info(
          "Tidak ada tugas dengan tenggat waktu untuk dikirim ke Google Calendar."
        );
      } else if (summary.synced > 0) {
        toast.success(
          `Berhasil mengirim ${summary.synced} dari ${summary.total} tugas ke Google Calendar.`
        );
      }
    } catch (err: unknown) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Gagal menyinkronkan tugas ke Google Calendar."
      );
    } finally {
      setSyncingCalendar(false);
    }
  }

  async function handlePullFromGoogleCalendar() {
    setSyncingCalendar(true);
    try {
      const summary = await pullTasksFromGoogleCalendar();
      const now = new Date().toISOString();
      setStatus(prev => ({ ...prev, lastSyncedAt: now }));

      if (summary.errors && summary.errors.length > 0) {
        toast.error(`Peringatan: ${summary.errors.join(", ")}`);
      }

      if (summary.imported > 0 || summary.updated > 0 || summary.deleted > 0) {
        const parts: string[] = [];
        if (summary.imported > 0) parts.push(`${summary.imported} event baru diimpor`);
        if (summary.updated > 0) parts.push(`${summary.updated} diperbarui`);
        if (summary.deleted > 0) parts.push(`${summary.deleted} dihapus`);
        toast.success(
          `Berhasil menarik dari Google Calendar! ${parts.join(", ")}. Buka halaman Tugas untuk melihat hasilnya.`
        );
      } else {
        toast.info(
          summary.totalGoogleEvents > 0
            ? `Semua ${summary.totalGoogleEvents} event di Google Calendar sudah tersinkronkan dengan tugas Nabatu.`
            : `Tidak ada event ditemukan di Google Calendar pada rentang 3 bulan (bulan lalu, bulan ini, bulan depan). Pastikan event dibuat sebagai "Acara" (Event) di Google Calendar.`
        );
      }
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Gagal menarik event dari Google Calendar."
      );
    } finally {
      setSyncingCalendar(false);
    }
  }

  return {
    status,
    loading,
    connecting,
    disconnecting,
    syncingCalendar,
    error: error || getRedirectError(searchParams),
    refreshStatus,
    connect: handleConnectGoogle,
    disconnect: handleDisconnectGoogle,
    pushTasks: handleSyncTasksToCalendar,
    pullEvents: handlePullFromGoogleCalendar,
  };
}

export type GoogleIntegration = ReturnType<typeof useGoogleIntegration>;
