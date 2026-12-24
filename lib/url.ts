/** Hanya meloloskan http(s), sehingga URL "javascript:" dari API tidak bisa diklik. */
export function getSafeHttpUrl(rawUrl: string | null | undefined): string | null {
  const url = rawUrl?.trim();
  return url && /^https?:\/\//i.test(url) ? url : null;
}
