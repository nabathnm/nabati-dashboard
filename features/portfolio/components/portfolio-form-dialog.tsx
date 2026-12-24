"use client";

import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { usePortfolioItem, useSavePortfolioItem } from "../hooks/use-portfolio";
import type { PortfolioDialogState } from "../hooks/use-portfolio-dialog";
import { PORTFOLIO_RESOURCES } from "../resources";
import { PortfolioForm } from "./portfolio-form";

interface PortfolioFormDialogProps extends PortfolioDialogState {
  onClose: () => void;
  onDelete: (target: { id: number; name: string }) => void;
}

export function PortfolioFormDialog({
  kind,
  id,
  onClose,
  onDelete,
}: PortfolioFormDialogProps) {
  const { label, fields } = PORTFOLIO_RESOURCES[kind];
  const detail = usePortfolioItem(kind, id);
  const save = useSavePortfolioItem(kind);

  const item = detail.data;
  const itemName = item && ("name" in item ? item.name : item.title);

  return (
    <Dialog
      open
      // Klik di luar tidak menutup dialog supaya isian tidak hilang tanpa sengaja.
      disablePointerDismissal
      onOpenChange={open => {
        if (!open && !save.isPending) onClose();
      }}
    >
      <DialogContent className="max-h-[calc(100dvh-2rem)] max-w-2xl text-card-foreground">
        <DialogHeader className="border-b border-border bg-card text-card-foreground shadow-none">
          <DialogTitle>{id ? `Edit ${label}` : `Tambah ${label}`}</DialogTitle>
        </DialogHeader>

        {id && detail.isPending ? (
          <p
            role="status"
            className="flex items-center justify-center gap-2 p-12 text-sm text-muted-foreground"
          >
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            Memuat {label.toLowerCase()}
          </p>
        ) : id && detail.isError ? (
          <div role="alert" className="space-y-4 p-6 text-sm">
            <p>{detail.error.message}</p>
            <Button
              variant="outline"
              className="h-11 sm:h-9"
              onClick={() => detail.refetch()}
            >
              Coba lagi
            </Button>
          </div>
        ) : (
          <PortfolioForm
            fields={fields}
            item={item}
            isPending={save.isPending}
            error={save.error?.message}
            onCancel={onClose}
            onDelete={
              item && (() => onDelete({ id: item.id, name: itemName || "Tanpa nama" }))
            }
            onSubmit={payload =>
              save.mutate(
                { id, payload },
                {
                  onSuccess: () => {
                    toast.success(`${label} berhasil disimpan`);
                    onClose();
                  },
                }
              )
            }
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
