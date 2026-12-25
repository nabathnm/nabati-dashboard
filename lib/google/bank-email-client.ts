export interface BankEmail {
  id?: string;
  date: string;
  subject?: string;
  bodyText?: string;
}

/** Ambil email bank dari Apps Script. Rahasia dikirim di body agar tidak tercatat di log URL. */
export async function fetchBankEmails(url: string, secret: string): Promise<BankEmail[]> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ secret }),
    cache: "no-store",
  });
  // Apps Script membalas halaman HTML jika deployment mati atau tidak punya doPost.
  const result = response.ok ? await response.json().catch(() => null) : null;
  if (!result?.success || !Array.isArray(result.data)) {
    console.error("[gmail-sync] Apps Script menolak:", response.status, result?.error);
    throw new Error("Gagal mengambil email dari Google Apps Script.");
  }
  return result.data;
}
