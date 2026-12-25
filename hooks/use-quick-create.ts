import { usePathname, useRouter } from "next/navigation";
import { useCallback } from "react";

export const APP_EVENTS = {
  createTransaction: "nabatu:create-transaction",
} as const;

/** Jika halaman tujuan sudah terbuka, kirim event agar state halaman tidak dimuat ulang. */
export function useQuickCreate() {
  const pathname = usePathname();
  const router = useRouter();

  const createNote = useCallback(() => router.push("/notes?new=1"), [router]);

  const createTransaction = useCallback(() => {
    if (pathname.startsWith("/transactions")) {
      window.dispatchEvent(new CustomEvent(APP_EVENTS.createTransaction));
    } else {
      router.push("/transactions?new=1");
    }
  }, [pathname, router]);

  return { createNote, createTransaction };
}
