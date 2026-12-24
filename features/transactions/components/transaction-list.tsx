import { Pencil, Trash2 } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/format";
import { TYPE_CONFIG } from "../constants";
import type { Account, Transaction } from "../types";

interface TransactionListProps {
  transactions: Transaction[];
  accounts: Account[];
  onEdit: (transaction: Transaction) => void;
  onDelete: (transaction: Transaction) => void;
}

export function TransactionList({
  transactions,
  accounts,
  onEdit,
  onDelete,
}: TransactionListProps) {
  return (
    <div className="divide-y divide-border/60">
      {transactions.map(transaction => {
        const config = TYPE_CONFIG[transaction.type];
        const Icon = config.icon;

        const accountName =
          transaction.account?.name ??
          accounts.find(a => a.id === transaction.account_id)?.name ??
          "Akun";

        const isGmailSynced =
          transaction.source === "email" ||
          transaction.note?.toLowerCase().includes("gmail") ||
          transaction.note?.toLowerCase().includes("synced");

        return (
          <article
            key={transaction.id}
            className="flex flex-col gap-3 px-4 py-4 transition hover:bg-muted/40 sm:flex-row sm:items-center sm:justify-between sm:px-5"
          >
            <div className="flex min-w-0 items-start gap-3">
              <div
                className={`mt-0.5 rounded-xl bg-muted/80 p-2.5 sm:p-3 ${config.color}`}
              >
                <Icon size={20} />
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="truncate font-semibold text-foreground">
                    {transaction.merchant || transaction.category?.name || config.label}
                  </p>
                  {isGmailSynced && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-blue-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-blue-600 dark:text-[#88C0D0] dark:bg-[#88C0D0]/15 shrink-0 border border-blue-500/20 dark:border-[#88C0D0]/30">
                      Gmail Sync
                    </span>
                  )}
                </div>

                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                  <span>{formatDate(transaction.transaction_date)}</span>
                  <span>·</span>
                  <span>{transaction.category?.name ?? config.label}</span>
                  <span>·</span>
                  <span>{accountName}</span>
                </div>

                {transaction.note && !isGmailSynced && (
                  <p className="mt-1 break-words text-xs text-muted-foreground/80">
                    {transaction.note}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 sm:justify-end">
              <p
                className={`whitespace-nowrap font-mono font-bold text-base sm:text-lg ${config.color}`}
              >
                {transaction.type === "income"
                  ? "+"
                  : transaction.type === "expense"
                    ? "−"
                    : ""}
                {formatCurrency(transaction.amount)}
              </p>

              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => onEdit(transaction)}
                  aria-label="Edit transaksi"
                  title="Edit transaksi"
                  className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground transition cursor-pointer"
                >
                  <Pencil size={17} />
                </button>
                <button
                  onClick={() => onDelete(transaction)}
                  aria-label="Hapus transaksi"
                  title="Hapus transaksi"
                  className="rounded-lg p-2 text-muted-foreground hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-[#BF616A] transition cursor-pointer"
                >
                  <Trash2 size={17} />
                </button>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
