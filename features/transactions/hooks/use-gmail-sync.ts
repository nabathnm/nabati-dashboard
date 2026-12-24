import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";
import { transactionService } from "../services/transaction-service";
import type { Account, TransactionCategory } from "../types";

const SYNCED_QUERY_KEYS = [
  "accounts",
  "transaction-categories",
  "transactions",
  "transaction-summary",
];

interface UseGmailSyncOptions {
  accounts: Account[];
  categories: TransactionCategory[];
  onError: (message: string) => void;
}

export function useGmailSync({ accounts, categories, onError }: UseGmailSyncOptions) {
  const queryClient = useQueryClient();
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatusMessage, setSyncStatusMessage] = useState<string | null>(null);

  async function syncGmail() {
    setIsSyncing(true);
    onError("");
    setSyncStatusMessage(null);

    try {
      const { data: sessionData, error: sessionErr } = await supabase.auth.getSession();
      const session = sessionData?.session;
      const token = session?.access_token;
      const user = session?.user;

      if (sessionErr || !token || !user) {
        throw new Error(
          "Anda harus login terlebih dahulu untuk menyinkronkan transaksi."
        );
      }

      const primaryAccountId = accounts.length > 0 ? accounts[0].id : undefined;

      const response = await fetch("/api/gmail/sync", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          userId: user.id,
          accountId: primaryAccountId,
          categories: categories.map(c => ({
            id: c.id,
            name: c.name,
            type: c.type,
          })),
        }),
      });

      const data = await response.json().catch(() => ({}));

      let totalInserted = data.syncedCount || 0;

      // Server bisa gagal menyimpan walau email berhasil diparse, jadi impor ulang dari client.
      if (
        totalInserted === 0 &&
        Array.isArray(data.parsedTransactions) &&
        data.parsedTransactions.length > 0
      ) {
        try {
          const clientResult = await transactionService.importFromGmailParsed(
            data.parsedTransactions
          );
          if (clientResult.importedCount > 0) {
            totalInserted = clientResult.importedCount;
          } else if (clientResult.errors && clientResult.errors.length > 0) {
            console.error("[useGmailSync] Client import errors:", clientResult.errors);
          }
        } catch (clientErr) {
          console.error("[useGmailSync] Client import fallback error:", clientErr);
        }
      }

      if (!response.ok || !data.success) {
        if (totalInserted === 0) {
          const errMsg =
            data.error ||
            (data.errors && data.errors[0]) ||
            "Gagal menyinkronkan transaksi dari Gmail.";
          throw new Error(errMsg);
        }
      }

      if (data.errors && data.errors.length > 0 && totalInserted === 0) {
        throw new Error(data.errors[0] || "Gagal menyimpan transaksi ke database.");
      }

      if (totalInserted > 0) {
        toast.success(
          `Berhasil menyinkronkan ${totalInserted} transaksi baru ke database Supabase!`
        );
        setSyncStatusMessage(
          `Berhasil menambahkan ${totalInserted} transaksi baru ke database Supabase (dari ${data.totalScanned || 0} email dipindai).`
        );
      } else if (data.totalScanned > 0) {
        toast.info(
          `Semua ${data.totalScanned} email transaksi yang dipindai sudah pernah diimpor ke database sebelumnya.`
        );
        setSyncStatusMessage(
          `Semua ${data.totalScanned} email transaksi yang dipindai sudah tersimpan di database Supabase (tidak ada transaksi baru).`
        );
      } else {
        toast.info("Tidak ditemukan email notifikasi transaksi baru di Gmail.");
        setSyncStatusMessage("Tidak ditemukan email transaksi di kotak masuk Gmail.");
      }

      await Promise.all(
        SYNCED_QUERY_KEYS.map(key => queryClient.invalidateQueries({ queryKey: [key] }))
      );
    } catch (error: unknown) {
      const msg =
        error instanceof Error
          ? error.message
          : "Gagal menyinkronkan transaksi dari Gmail.";
      toast.error(msg);
      onError(msg);
      setSyncStatusMessage(`Terjadi kesalahan: ${msg}`);
    } finally {
      setIsSyncing(false);
    }
  }

  return {
    isSyncing,
    syncStatusMessage,
    dismissSyncStatus: () => setSyncStatusMessage(null),
    syncGmail,
  };
}
