import { usePathname, useRouter } from "next/navigation";
import { useCallback } from "react";

export const APP_EVENTS = {
  createNote: "nabatu:create-note",
  openNote: "nabatu:open-note",
  createTransaction: "nabatu:create-transaction",
} as const;

/** Jika halaman tujuan sudah terbuka, kirim event agar state halaman tidak dimuat ulang. */
export function useQuickCreate() {
  const pathname = usePathname();
  const router = useRouter();

  const createNote = useCallback(() => {
    if (pathname.startsWith("/notes")) {
      window.dispatchEvent(new CustomEvent(APP_EVENTS.createNote));
    } else {
      router.push("/notes?new=1");
    }
  }, [pathname, router]);

  const openNote = useCallback(
    (id: string) => {
      if (pathname.startsWith("/notes")) {
        window.dispatchEvent(new CustomEvent(APP_EVENTS.openNote, { detail: { id } }));
      } else {
        router.push(`/notes?noteId=${encodeURIComponent(id)}`);
      }
    },
    [pathname, router]
  );

  const createTransaction = useCallback(() => {
    if (pathname.startsWith("/transactions")) {
      window.dispatchEvent(new CustomEvent(APP_EVENTS.createTransaction));
    } else {
      router.push("/transactions?new=1");
    }
  }, [pathname, router]);

  return { createNote, openNote, createTransaction };
}
