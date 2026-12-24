import type { Transaction, TransactionType } from "./types";

export type TransactionFormValues = {
  type: TransactionType;
  account_id: string;
  destination_account_id: string;
  category_id: string;
  amount: string;
  merchant: string;
  note: string;
  transaction_date: string;
};

export function getEmptyFormValues(): TransactionFormValues {
  return {
    type: "expense",
    account_id: "",
    destination_account_id: "",
    category_id: "",
    amount: "",
    merchant: "",
    note: "",
    transaction_date: new Date().toLocaleDateString("en-CA"),
  };
}

export function toFormValues(transaction: Transaction): TransactionFormValues {
  return {
    type: transaction.type,
    account_id: transaction.account_id ?? "",
    destination_account_id: "",
    category_id: transaction.category_id ?? "",
    amount: String(transaction.amount),
    merchant: transaction.merchant ?? "",
    note: transaction.note ?? "",
    transaction_date: transaction.transaction_date.slice(0, 10),
  };
}
