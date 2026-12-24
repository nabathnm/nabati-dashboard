import type { ElementType } from "react";
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight } from "lucide-react";
import type { TransactionType } from "./types";

export const TYPE_CONFIG: Record<
  TransactionType,
  { label: string; icon: ElementType; color: string }
> = {
  income: {
    label: "Pemasukan",
    icon: ArrowDownLeft,
    color: "text-emerald-600 dark:text-[#A3BE8C]",
  },
  expense: {
    label: "Pengeluaran",
    icon: ArrowUpRight,
    color: "text-rose-600 dark:text-[#BF616A]",
  },
  transfer: {
    label: "Transfer",
    icon: ArrowLeftRight,
    color: "text-blue-600 dark:text-[#88C0D0]",
  },
};
