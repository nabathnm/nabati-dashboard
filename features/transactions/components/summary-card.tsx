import type { ElementType } from "react";
import { formatCurrency } from "@/lib/format";

export function SummaryCard({
  title,
  amount,
  icon: Icon,
  tone,
}: {
  title: string;
  amount: number;
  icon: ElementType;
  tone: "green" | "red" | "blue";
}) {
  const toneStyles = {
    green: {
      icon: "bg-emerald-500/10 text-emerald-700 dark:bg-[#3B4B43] dark:text-[#A3BE8C]",
      amount: "text-emerald-700 dark:text-[#A3BE8C]",
    },
    red: {
      icon: "bg-rose-500/10 text-rose-700 dark:bg-[#503B42] dark:text-[#BF616A]",
      amount: "text-rose-700 dark:text-[#BF616A]",
    },
    blue: {
      icon: "bg-blue-500/10 text-blue-700 dark:bg-[#354954] dark:text-[#88C0D0]",
      amount: "text-foreground",
    },
  };

  return (
    <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-xs">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-muted-foreground">{title}</p>
        <div className={`rounded-xl p-2 ${toneStyles[tone].icon}`}>
          <Icon size={19} />
        </div>
      </div>

      <p
        className={`mt-4 break-words text-xl font-bold font-mono sm:text-2xl ${toneStyles[tone].amount}`}
      >
        {formatCurrency(amount)}
      </p>
    </div>
  );
}
