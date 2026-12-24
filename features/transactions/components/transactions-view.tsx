"use client";

import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  LoaderCircle,
  Plus,
  RefreshCw,
  Search,
  Wallet,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { APP_EVENTS } from "@/hooks/use-quick-create";
import { cn } from "@/lib/utils";
import { TYPE_CONFIG } from "../constants";
import {
  getEmptyFormValues,
  toFormValues,
  type TransactionFormValues,
} from "../form-values";
import { useGmailSync } from "../hooks/use-gmail-sync";
import {
  useAccounts,
  useCategories,
  useCreateTransaction,
  useDeleteTransaction,
  useTransactions,
  useTransactionSummary,
  useUpdateTransaction,
} from "../hooks/use-transactions";
import type {
  CreateTransactionInput,
  Transaction,
  TransactionType,
  UpdateTransactionInput,
} from "../types";
import { SummaryCard } from "./summary-card";
import { TransactionFormDialog } from "./transaction-form-dialog";
import { TransactionList } from "./transaction-list";

const PAGE_SIZE = 10;

function getCurrentMonthRange() {
  const now = new Date();

  return {
    start_date: new Date(now.getFullYear(), now.getMonth(), 1).toLocaleDateString(
      "en-CA"
    ),
    end_date: new Date(now.getFullYear(), now.getMonth() + 1, 0).toLocaleDateString(
      "en-CA"
    ),
  };
}

export function TransactionsView() {
  const { data: accounts = [] } = useAccounts();
  const { data: categories = [] } = useCategories();

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | TransactionType>("all");
  const [page, setPage] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Transaction | null>(null);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const params = new URLSearchParams(window.location.search);
    if (params.get("new") === "1") {
      timer = setTimeout(() => {
        window.history.replaceState({}, "", window.location.pathname);
        setEditingTransaction(null);
        setActionError("");
        setModalOpen(true);
      }, 0);
    }

    const onOpenCreate = () => {
      setEditingTransaction(null);
      setActionError("");
      setModalOpen(true);
    };

    window.addEventListener(APP_EVENTS.createTransaction, onOpenCreate);
    return () => {
      if (timer) clearTimeout(timer);
      window.removeEventListener(APP_EVENTS.createTransaction, onOpenCreate);
    };
  }, []);

  const dateRange = useMemo(() => getCurrentMonthRange(), []);

  const filters = useMemo(
    () => ({
      ...(typeFilter !== "all" ? { type: typeFilter } : {}),
      ...(search.trim() ? { search: search.trim() } : {}),
      limit: PAGE_SIZE,
      offset: page * PAGE_SIZE,
      order: "desc" as const,
    }),
    [typeFilter, search, page]
  );

  const {
    data: transactions = [],
    isPending: transactionsPending,
    isError: transactionsError,
    refetch,
  } = useTransactions(filters);

  const { data: summary } = useTransactionSummary(dateRange);

  const createMutation = useCreateTransaction();
  const updateMutation = useUpdateTransaction();
  const deleteMutation = useDeleteTransaction();

  const mutationPending = createMutation.isPending || updateMutation.isPending;

  const { isSyncing, syncStatusMessage, dismissSyncStatus, syncGmail } = useGmailSync({
    accounts,
    categories,
    onError: setActionError,
  });

  async function handleSubmit(values: TransactionFormValues) {
    setActionError("");

    let noteText = values.note.trim() || null;
    let merchantText = values.merchant.trim() || null;

    if (values.type === "transfer" && values.destination_account_id) {
      const destAcc = accounts.find(a => a.id === values.destination_account_id);
      const destLabel = destAcc ? destAcc.name : "Akun Tujuan";
      merchantText = merchantText || `Transfer ke ${destLabel}`;
      noteText = noteText
        ? `${noteText} (Tujuan: ${destLabel})`
        : `Transfer ke ${destLabel}`;
    }

    const common: CreateTransactionInput = {
      account_id: values.account_id || null,
      category_id: values.type === "transfer" ? null : values.category_id || null,
      type: values.type,
      amount: Math.round(Number(values.amount)),
      merchant: merchantText,
      note: noteText,
      transaction_date: values.transaction_date,
    };

    try {
      if (editingTransaction) {
        await updateMutation.mutateAsync({
          id: editingTransaction.id,
          input: common as UpdateTransactionInput,
        });
        toast.success("Transaksi berhasil diperbarui!");
      } else {
        await createMutation.mutateAsync(common);
        toast.success("Transaksi berhasil ditambahkan!");
      }

      setModalOpen(false);
      setEditingTransaction(null);
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Transaksi gagal disimpan.";
      setActionError(msg);
      toast.error(msg);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;

    setActionError("");

    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      toast.success("Transaksi berhasil dihapus!");
      setDeleteTarget(null);
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Transaksi gagal dihapus.";
      setActionError(msg);
      toast.error(msg);
    }
  }

  function openCreateModal() {
    setEditingTransaction(null);
    setModalOpen(true);
    setActionError("");
  }

  function openEditModal(transaction: Transaction) {
    setEditingTransaction(transaction);
    setModalOpen(true);
    setActionError("");
  }

  function changeTypeFilter(value: "all" | TransactionType) {
    setTypeFilter(value);
    setPage(0);
  }

  return (
    <div className="space-y-7">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-semibold text-primary">Keuangan pribadi</p>
          <h1 className="mt-1 text-2xl font-bold text-foreground sm:text-3xl">
            Transaksi
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Pantau pemasukan, pengeluaran, dan sinkronkan otomatis dari notifikasi email
            perbankan Gmail.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={syncGmail}
            disabled={isSyncing}
            className="flex items-center justify-center gap-2 rounded-xl border border-border bg-card hover:bg-muted px-4 py-2.5 text-sm font-semibold text-foreground transition disabled:opacity-50 cursor-pointer shadow-xs"
            title="Pindai email perbankan (BRI, QRIS, e-wallet) dari Gmail"
          >
            <RefreshCw
              className={cn("size-4 text-primary", isSyncing && "animate-spin")}
            />
            <span>{isSyncing ? "Menyinkronkan Gmail..." : "Sync Gmail"}</span>
          </button>

          <button
            onClick={openCreateModal}
            className="flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground transition hover:bg-primary/90 cursor-pointer shadow-xs active:scale-[0.98]"
          >
            <Plus size={18} />
            Tambah Transaksi
          </button>
        </div>
      </header>

      {syncStatusMessage && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3.5 text-sm text-emerald-800 dark:text-emerald-300 transition-all">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="size-4 shrink-0 text-emerald-600 dark:text-[#A3BE8C]" />
            <span>{syncStatusMessage}</span>
          </div>
          <button
            onClick={dismissSyncStatus}
            aria-label="Tutup pesan"
            className="cursor-pointer text-emerald-800/70 hover:text-emerald-900 dark:text-emerald-300 dark:hover:text-emerald-100"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {actionError && !modalOpen && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-sm text-rose-800 dark:text-rose-300">
          <span>{actionError}</span>
          <button
            onClick={() => setActionError("")}
            aria-label="Tutup pesan error"
            className="cursor-pointer text-rose-800/70 hover:text-rose-900 dark:text-rose-300 dark:hover:text-rose-100"
          >
            <X size={17} />
          </button>
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <SummaryCard
          title="Total Pemasukan Bulan Ini"
          amount={summary?.totalIncome ?? 0}
          icon={ArrowDownLeft}
          tone="green"
        />
        <SummaryCard
          title="Total Pengeluaran Bulan Ini"
          amount={summary?.totalExpense ?? 0}
          icon={ArrowUpRight}
          tone="red"
        />
        <SummaryCard
          title="Selisih / Sisa Saldo"
          amount={summary?.balance ?? 0}
          icon={Wallet}
          tone="blue"
        />
      </section>

      <section className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-xs">
        <div className="flex flex-col gap-4 border-b border-border/70 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex flex-1 items-center gap-3">
            <div className="relative w-full max-w-sm">
              <Search
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
              <input
                value={search}
                onChange={event => {
                  setSearch(event.target.value);
                  setPage(0);
                }}
                placeholder="Cari merchant atau catatan..."
                className="w-full rounded-xl border border-border bg-background py-2.5 pl-10 pr-4 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-primary focus:ring-1 focus:ring-ring transition"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              [
                ["all", "Semua"],
                ["income", "Pemasukan"],
                ["expense", "Pengeluaran"],
                ["transfer", "Transfer"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                onClick={() => changeTypeFilter(value)}
                className={cn(
                  "rounded-lg px-3 py-2 text-sm transition cursor-pointer font-medium",
                  typeFilter === value
                    ? "bg-primary font-bold text-primary-foreground shadow-xs"
                    : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {transactionsPending ? (
          <div className="flex items-center justify-center gap-2 p-12 text-sm text-muted-foreground">
            <LoaderCircle size={18} className="animate-spin" />
            Memuat transaksi...
          </div>
        ) : transactionsError ? (
          <div className="flex flex-col items-center gap-3 p-12 text-center">
            <CircleAlert size={30} className="text-rose-500" />
            <p className="text-sm text-muted-foreground">Gagal memuat transaksi.</p>
            <button
              onClick={() => refetch()}
              className="rounded-lg bg-muted px-4 py-2 text-sm font-semibold text-foreground hover:bg-muted/80 cursor-pointer"
            >
              Coba lagi
            </button>
          </div>
        ) : transactions.length === 0 ? (
          <div className="flex flex-col items-center gap-3 p-12 text-center">
            <div className="rounded-2xl bg-primary/10 p-4 text-primary">
              <CalendarDays size={26} />
            </div>
            <h3 className="font-semibold text-foreground">Belum ada transaksi</h3>
            <p className="max-w-sm text-sm text-muted-foreground">
              Transaksi yang sesuai filter akan muncul di sini. Anda juga dapat
              menggunakan <strong className="text-foreground">Sync Gmail</strong> untuk
              menarik transaksi otomatis dari email perbankan.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 mt-2">
              <button
                onClick={syncGmail}
                disabled={isSyncing}
                className="flex items-center gap-2 rounded-xl border border-border bg-background px-4 py-2.5 text-sm font-semibold text-foreground hover:bg-muted transition cursor-pointer"
              >
                <RefreshCw
                  className={cn("size-4 text-primary", isSyncing && "animate-spin")}
                />
                <span>Sync dari Gmail</span>
              </button>

              <button
                onClick={openCreateModal}
                className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground cursor-pointer hover:bg-primary/90 transition shadow-xs"
              >
                <Plus size={16} />
                Tambah Transaksi
              </button>
            </div>
          </div>
        ) : (
          <>
            <TransactionList
              transactions={transactions}
              accounts={accounts}
              onEdit={openEditModal}
              onDelete={transaction => {
                deleteMutation.reset();
                setActionError("");
                setDeleteTarget(transaction);
              }}
            />

            <div className="flex items-center justify-between gap-3 border-t border-border/70 px-4 py-4 sm:px-5">
              <p className="text-xs text-muted-foreground">
                Halaman {page + 1}
                {transactions.length < PAGE_SIZE && " · Data terakhir"}
              </p>

              <div className="flex gap-2">
                <button
                  disabled={page === 0}
                  onClick={() => setPage(current => Math.max(0, current - 1))}
                  className="rounded-lg border border-border p-2 text-muted-foreground hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40 transition cursor-pointer"
                  aria-label="Halaman sebelumnya"
                >
                  <ChevronLeft size={18} />
                </button>

                <button
                  disabled={transactions.length < PAGE_SIZE}
                  onClick={() => setPage(current => current + 1)}
                  className="rounded-lg border border-border p-2 text-muted-foreground hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40 transition cursor-pointer"
                  aria-label="Halaman berikutnya"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      {modalOpen && (
        <TransactionFormDialog
          key={editingTransaction?.id ?? "new"}
          title={editingTransaction ? "Edit Transaksi" : "Tambah Transaksi"}
          initialValues={
            editingTransaction ? toFormValues(editingTransaction) : getEmptyFormValues()
          }
          accounts={accounts}
          categories={categories}
          isPending={mutationPending}
          serverError={actionError}
          onClose={() => {
            if (mutationPending) return;
            setModalOpen(false);
            setEditingTransaction(null);
            setActionError("");
          }}
          onSubmit={handleSubmit}
        />
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Hapus transaksi?"
        description={
          deleteTarget &&
          `Transaksi "${deleteTarget.merchant || TYPE_CONFIG[deleteTarget.type].label}" akan dihapus permanen.`
        }
        confirmLabel="Hapus"
        isPending={deleteMutation.isPending}
        error={deleteMutation.error?.message}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
