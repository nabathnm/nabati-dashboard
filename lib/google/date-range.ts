/**
 * Rentang sinkronisasi: awal bulan lalu sampai akhir bulan depan. Ada buffer satu hari di
 * kedua sisi karena beda zona waktu dan timeMax di Google Calendar bersifat eksklusif.
 */
export function getThreeMonthRange(referenceDate: Date = new Date()) {
  const ref = Number.isNaN(referenceDate.getTime()) ? new Date() : referenceDate;
  return {
    timeMin: new Date(ref.getFullYear(), ref.getMonth() - 1, 0).toISOString(),
    timeMax: new Date(ref.getFullYear(), ref.getMonth() + 2, 2).toISOString(),
  };
}
