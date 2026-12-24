"use client";

import { useState } from "react";
import { CircleAlert, LoaderCircle } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { TYPE_CONFIG } from "../constants";
import type { TransactionFormValues } from "../form-values";
import type { Account, TransactionCategory, TransactionType } from "../types";

const TYPE_ORDER: TransactionType[] = ["expense", "income", "transfer"];

export function TransactionFormDialog({
  title,
  initialValues,
  accounts,
  categories,
  isPending,
  serverError,
  onClose,
  onSubmit,
}: {
  title: string;
  initialValues: TransactionFormValues;
  serverError: string;
  accounts: Account[];
  categories: TransactionCategory[];
  isPending: boolean;
  onClose: () => void;
  onSubmit: (values: TransactionFormValues) => void;
}) {
  const [values, setValues] = useState<TransactionFormValues>(() => {
    // Default account ke akun pertama jika belum terpilih
    const defAccountId =
      initialValues.account_id || (accounts.length > 0 ? accounts[0].id : "");
    return {
      ...initialValues,
      account_id: defAccountId,
    };
  });
  const [formError, setFormError] = useState("");

  const availableCategories = categories.filter(
    category => category.type === values.type
  );

  function update<K extends keyof TransactionFormValues>(
    key: K,
    val: TransactionFormValues[K]
  ) {
    setValues(current => ({
      ...current,
      [key]: val,
      ...(key === "type" && val === "transfer" ? { category_id: "" } : {}),
    }));
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setFormError("");

    if (!values.account_id) {
      setFormError("Akun harus dipilih.");
      return;
    }

    if (values.type === "transfer" && !values.destination_account_id) {
      setFormError("Akun tujuan transfer harus dipilih.");
      return;
    }

    if (
      values.type === "transfer" &&
      values.account_id === values.destination_account_id
    ) {
      setFormError("Akun asal dan akun tujuan tidak boleh sama.");
      return;
    }

    const numericAmount = Math.round(Number(values.amount));
    if (!values.amount || Number.isNaN(numericAmount) || numericAmount <= 0) {
      setFormError("Nominal transaksi harus berupa angka lebih dari 0.");
      return;
    }

    onSubmit({
      ...values,
      amount: String(numericAmount),
    });
  }

  const inputClass =
    "w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-1 focus:ring-ring";
  const labelClass = "mb-2 block text-xs font-semibold text-foreground";

  const visibleError = formError || serverError;

  return (
    <Dialog
      open
      disablePointerDismissal
      onOpenChange={open => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-h-[calc(100dvh-2rem)] max-w-xl text-card-foreground">
        <DialogHeader className="border-b border-border bg-card text-card-foreground shadow-none">
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 overflow-y-auto p-6">
          {visibleError && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-800 dark:text-rose-200">
              <CircleAlert
                size={18}
                className="shrink-0 text-rose-600 dark:text-rose-400"
              />
              <span role="alert">{visibleError}</span>
            </div>
          )}

          <div>
            <p id="transaction-type-label" className={labelClass}>
              Jenis Transaksi
            </p>
            <div
              role="group"
              aria-labelledby="transaction-type-label"
              className="grid grid-cols-3 gap-2"
            >
              {TYPE_ORDER.map(type => {
                const { label, icon: Icon, color } = TYPE_CONFIG[type];
                return (
                  <button
                    type="button"
                    key={type}
                    aria-pressed={values.type === type}
                    onClick={() => update("type", type)}
                    className={cn(
                      "flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-semibold transition cursor-pointer",
                      values.type === type
                        ? "border-primary bg-primary/10 text-primary font-bold shadow-xs"
                        : "border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                  >
                    <Icon size={16} className={color} />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="transaction-amount" className={labelClass}>
              Nominal Transaksi (Rp)
            </label>
            <input
              id="transaction-amount"
              type="number"
              min="1"
              step="1"
              required
              placeholder="Contoh: 50000"
              value={values.amount}
              onChange={event => update("amount", event.target.value)}
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="transaction-account" className={labelClass}>
                {values.type === "transfer" ? "Dari Akun" : "Akun Pembayaran"}
              </label>
              <select
                id="transaction-account"
                required
                value={values.account_id}
                onChange={event => update("account_id", event.target.value)}
                className={inputClass}
              >
                <option value="">Pilih akun</option>
                {accounts.map(account => (
                  <option key={account.id} value={account.id}>
                    {account.name} ({account.type})
                  </option>
                ))}
              </select>
            </div>

            {values.type === "transfer" ? (
              <div>
                <label htmlFor="transaction-dest-account" className={labelClass}>
                  Akun Tujuan Transfer
                </label>
                <select
                  id="transaction-dest-account"
                  required
                  value={values.destination_account_id}
                  onChange={event => update("destination_account_id", event.target.value)}
                  className={inputClass}
                >
                  <option value="">Pilih akun tujuan</option>
                  {accounts
                    .filter(a => a.id !== values.account_id)
                    .map(account => (
                      <option key={account.id} value={account.id}>
                        {account.name} ({account.type})
                      </option>
                    ))}
                </select>
              </div>
            ) : (
              <div>
                <label htmlFor="transaction-category" className={labelClass}>
                  Kategori Transaksi
                </label>
                <select
                  id="transaction-category"
                  value={values.category_id}
                  onChange={event => update("category_id", event.target.value)}
                  className={inputClass}
                >
                  <option value="">Pilih kategori (opsional)</option>
                  {availableCategories.map(category => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div>
            <label htmlFor="transaction-merchant" className={labelClass}>
              {values.type === "income"
                ? "Sumber Pemasukan"
                : values.type === "transfer"
                  ? "Keterangan Transfer"
                  : "Merchant / Tempat"}
            </label>
            <input
              id="transaction-merchant"
              value={values.merchant}
              onChange={event => update("merchant", event.target.value)}
              placeholder={
                values.type === "income"
                  ? "Contoh: Gaji Kantor, Honor Freelance"
                  : values.type === "transfer"
                    ? "Contoh: Pindah Saldo Tabungan"
                    : "Contoh: Indomaret, Warung Makan, Kopi Kenangan"
              }
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="transaction-date" className={labelClass}>
              Tanggal Transaksi
            </label>
            <input
              id="transaction-date"
              type="date"
              required
              value={values.transaction_date}
              onChange={event => update("transaction_date", event.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="transaction-note" className={labelClass}>
              Catatan Tambahan (Opsional)
            </label>
            <textarea
              id="transaction-note"
              rows={2}
              value={values.note}
              onChange={event => update("note", event.target.value)}
              placeholder="Catatan kecil mengenai transaksi ini..."
              className={inputClass}
            />
          </div>

          <div className="flex justify-end gap-3 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-border px-5 py-2.5 text-sm font-semibold text-foreground hover:bg-muted cursor-pointer transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground hover:bg-primary/90 disabled:opacity-50 cursor-pointer shadow-xs active:scale-[0.98] transition-all"
            >
              {isPending && <LoaderCircle size={16} className="animate-spin" />}
              Simpan Transaksi
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
