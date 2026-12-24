import { useRouter, useSearchParams } from "next/navigation";
import { isPortfolioKind } from "../resources";
import type { PortfolioKind } from "../types";

export interface PortfolioDialogState {
  kind: PortfolioKind;
  /** null berarti membuat item baru. */
  id: string | null;
}

/** State dialog disimpan di URL agar bisa dibuka dari navbar dan tombol kembali berfungsi. */
export function usePortfolioDialog() {
  const router = useRouter();
  const params = useSearchParams();

  const createKind = params.get("new");
  const editKind = params.get("edit");
  const editId = params.get("id");

  let dialog: PortfolioDialogState | null = null;
  if (isPortfolioKind(createKind)) dialog = { kind: createKind, id: null };
  else if (isPortfolioKind(editKind) && editId) dialog = { kind: editKind, id: editId };

  return {
    dialog,
    openCreate: (kind: PortfolioKind) =>
      router.push(`/portfolio?new=${kind}`, { scroll: false }),
    openEdit: (kind: PortfolioKind, id: number) =>
      router.push(`/portfolio?edit=${kind}&id=${id}`, { scroll: false }),
    close: () => router.replace("/portfolio", { scroll: false }),
  };
}
