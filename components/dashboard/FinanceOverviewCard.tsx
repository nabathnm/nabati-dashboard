"use client";

import Link from "next/link";
import { useMemo } from "react";
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  RefreshCw,
  Wallet2,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useTransactions, useTransactionSummary } from "@/hooks/use-transactions";
import { cn } from "@/lib/utils";
import type { TransactionType } from "@/types/transaction";

const RECENT_FILTERS = { limit: 5 } as const;

const TX_TYPE_META: Record<
  TransactionType,
  {
    label: string;
    sign: string;
    icon: typeof ArrowDownLeft;
    badgeClass: string;
    amountClass: string;
  }
> = {
  income: {
    label: "Pemasukan",
    sign: "+",
    icon: ArrowDownLeft,
    badgeClass:
      "bg-emerald-500/10 text-emerald-700 dark:bg-[#A3BE8C]/15 dark:text-[#A3BE8C]",
    amountClass: "text-emerald-700 dark:text-[#A3BE8C]",
  },
  expense: {
    label: "Pengeluaran",
    sign: "-",
    icon: ArrowUpRight,
    badgeClass:
      "bg-rose-500/10 text-rose-700 dark:bg-[#BF616A]/15 dark:text-[#BF616A]",
    amountClass: "text-rose-700 dark:text-[#BF616A]",
  },
  transfer: {
    label: "Transfer",
    sign: "",
    icon: ArrowLeftRight,
    badgeClass:
      "bg-sky-500/10 text-sky-700 dark:bg-[#88C0D0]/15 dark:text-[#88C0D0]",
    amountClass: "text-foreground",
  },
};

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatShortDate(dateValue: string): string {
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return dateValue;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
  }).format(parsed);
}

function getCurrentMonthFilters() {
  const now = new Date();
  return {
    start_date: new Date(now.getFullYear(), now.getMonth(), 1).toLocaleDateString("en-CA"),
    end_date: new Date(now.getFullYear(), now.getMonth() + 1, 0).toLocaleDateString(
      "en-CA"
    ),
  };
}

export function FinanceOverviewCard() {
  const monthFilters = useMemo(() => getCurrentMonthFilters(), []);

  const summaryQuery = useTransactionSummary(monthFilters);
  const recentQuery = useTransactions(RECENT_FILTERS);

  const isLoading = summaryQuery.isLoading || recentQuery.isLoading;
  const error = summaryQuery.error || recentQuery.error;
  const summary = summaryQuery.data;
  const transactions = recentQuery.data ?? [];

  const handleRetry = () => {
    void summaryQuery.refetch();
    void recentQuery.refetch();
  };

  return (
    <section className="rounded-2xl border border-border/80 bg-card shadow-xs overflow-hidden">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 bg-muted/35 px-5 py-3.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-700 dark:bg-[#A3BE8C]/15 dark:text-[#A3BE8C]">
            <Wallet2 className="size-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-foreground truncate">
              Ringkasan Keuangan Bulan Ini
            </h2>
            <p className="text-[11px] text-muted-foreground truncate">
              Rekap pemasukan, pengeluaran, dan transaksi terbaru
            </p>
          </div>
        </div>

        <Link
          href="/transactions"
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-muted focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span>Kelola Keuangan</span>
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="p-5 space-y-5">
        {isLoading ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Skeleton className="h-20 rounded-xl" />
              <Skeleton className="h-20 rounded-xl" />
              <Skeleton className="h-20 rounded-xl" />
            </div>
            <Skeleton className="h-36 rounded-xl" />
          </div>
        ) : error ? (
          <div
            role="alert"
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-700 dark:text-[#BF616A]"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-semibold">Gagal memuat ringkasan keuangan</p>
                <p className="mt-0.5 opacity-90">
                  {error instanceof Error ? error.message : "Terjadi kesalahan koneksi."}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-rose-500/30 bg-card px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-muted cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              <span>Coba Lagi</span>
            </button>
          </div>
        ) : (
          <>
            {/* Summary Strip: Focal Balance + Income/Expense breakdown */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-border/70 bg-muted/35 p-3.5">
                <span className="text-[11px] font-medium text-muted-foreground">
                  Arus Kas Bersih
                </span>
                <p
                  className={cn(
                    "mt-1 text-lg font-bold tracking-tight font-mono tabular-nums",
                    (summary?.balance ?? 0) >= 0
                      ? "text-foreground"
                      : "text-rose-700 dark:text-[#BF616A]"
                  )}
                >
                  {formatCurrency(summary?.balance ?? 0)}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {summary?.transactionCount ?? 0} transaksi bulan ini
                </p>
              </div>

              <div className="rounded-xl border border-border/70 bg-background/60 p-3.5">
                <span className="text-[11px] font-medium text-muted-foreground">
                  Total Pemasukan
                </span>
                <p className="mt-1 text-base font-bold tracking-tight font-mono tabular-nums text-emerald-700 dark:text-[#A3BE8C]">
                  {formatCurrency(summary?.totalIncome ?? 0)}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  Periode berjalan
                </p>
              </div>

              <div className="rounded-xl border border-border/70 bg-background/60 p-3.5">
                <span className="text-[11px] font-medium text-muted-foreground">
                  Total Pengeluaran
                </span>
                <p className="mt-1 text-base font-bold tracking-tight font-mono tabular-nums text-rose-700 dark:text-[#BF616A]">
                  {formatCurrency(summary?.totalExpense ?? 0)}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  Periode berjalan
                </p>
              </div>
            </div>

            {/* Recent Transactions List */}
            {transactions.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border py-7 px-4 text-center">
                <p className="text-xs font-semibold text-foreground">
                  Belum ada transaksi tercatat
                </p>
                <p className="text-[11px] text-muted-foreground max-w-xs">
                  Catat pemasukan atau pengeluaran pertama untuk memantau arus kas bulanan.
                </p>
                <Link
                  href="/transactions?new=1"
                  className="mt-1 inline-flex min-h-[40px] items-center rounded-lg border border-border bg-background px-3.5 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Catat Transaksi
                </Link>
              </div>
            ) : (
              <div>
                <div className="mb-2 flex items-center justify-between text-xs font-semibold text-muted-foreground">
                  <span>Transaksi Terbaru</span>
                  <span>Nominal</span>
                </div>
                <ul className="divide-y divide-border/60 rounded-xl border border-border/70 bg-background/40">
                  {transactions.map(tx => {
                    const meta = TX_TYPE_META[tx.type] ?? TX_TYPE_META.expense;
                    const Icon = meta.icon;
                    const title =
                      tx.merchant?.trim() ||
                      tx.note?.trim() ||
                      tx.category?.name ||
                      meta.label;

                    return (
                      <li
                        key={tx.id}
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-2.5">
                          <div
                            className={cn(
                              "flex size-7 shrink-0 items-center justify-center rounded-lg",
                              meta.badgeClass
                            )}
                          >
                            <Icon className="size-3.5" aria-hidden="true" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-semibold text-foreground">
                              {title}
                            </p>
                            <p className="truncate text-[11px] text-muted-foreground">
                              {tx.category?.name ? `${tx.category.name} · ` : ""}
                              {tx.account?.name ? `${tx.account.name} · ` : ""}
                              {formatShortDate(tx.transaction_date)}
                            </p>
                          </div>
                        </div>

                        <span
                          className={cn(
                            "shrink-0 font-mono text-xs font-bold tabular-nums",
                            meta.amountClass
                          )}
                        >
                          {meta.sign}
                          {formatCurrency(Number(tx.amount) || 0)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
