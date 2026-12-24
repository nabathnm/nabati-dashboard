const rupiahFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

export function formatCurrency(amount: number): string {
  return rupiahFormatter.format(amount);
}

export function formatDate(value: string, options?: Intl.DateTimeFormatOptions): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(
    "id-ID",
    options ?? { day: "2-digit", month: "short", year: "numeric" }
  );
}

export function formatRelativeTime(
  value: string,
  fallbackOptions: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }
): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";

  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return "Baru saja";
  if (seconds < 3600) return `${Math.floor(seconds / 60)} mnt lalu`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} jam lalu`;

  const days = Math.floor(seconds / 86400);
  if (days === 1) return "Kemarin";
  if (days < 30) return `${days} hari lalu`;
  return date.toLocaleDateString("id-ID", fallbackOptions);
}
