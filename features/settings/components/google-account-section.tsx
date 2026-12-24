"use client";

import { useState } from "react";
import { CalendarCheck, Clock, Mail, RefreshCw, ShieldCheck, Unplug } from "lucide-react";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { GoogleIntegration } from "../hooks/use-google-integration";

export function GoogleAccountSection({ google }: { google: GoogleIntegration }) {
  const { status, loading, connecting, disconnecting, refreshStatus, connect } = google;
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <>
      <section className="overflow-hidden rounded-2xl border border-border/60 bg-card/60">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 sm:p-6">
          <div className="flex items-start gap-3.5">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full border border-border/60 bg-muted/50">
              <Mail className="size-4 text-foreground" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2.5">
                <h2 className="text-sm font-semibold tracking-tight text-foreground">
                  Akun Google
                </h2>
                {!loading && (
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium",
                      status.connected
                        ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                        : "bg-muted text-muted-foreground"
                    )}
                  >
                    <span
                      className={cn(
                        "size-1.5 rounded-full",
                        status.connected ? "bg-emerald-500" : "bg-muted-foreground/60"
                      )}
                    />
                    {status.connected ? "Terhubung" : "Belum terhubung"}
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                {loading
                  ? "Memeriksa status koneksi..."
                  : (status.email ??
                    "Hubungkan Gmail & Calendar untuk sinkronisasi otomatis.")}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-center">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => void refreshStatus()}
              disabled={loading}
              className="cursor-pointer text-muted-foreground"
              title="Periksa status koneksi terbaru"
            >
              <RefreshCw className={cn("size-3.5", loading && "animate-spin")} />
              <span>Cek Status</span>
            </Button>
            {status.connected ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => connect()}
                disabled={connecting}
                className="cursor-pointer"
              >
                Hubungkan Ulang
              </Button>
            ) : (
              <Button
                variant="default"
                size="sm"
                onClick={() => connect()}
                disabled={connecting}
                className="cursor-pointer"
              >
                {connecting ? "Menghubungkan..." : "Hubungkan Google"}
              </Button>
            )}
          </div>
        </div>

        {/* Manfaat Integrasi (Minimalist 2-col) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-border/50 border-t border-border/50 bg-muted/20">
          <div className="flex items-start gap-3 p-4 sm:px-6">
            <CalendarCheck className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <div className="space-y-0.5">
              <p className="text-xs font-medium text-foreground">
                Sinkronisasi Kalender Tugas
              </p>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                Tenggat kuliah, organisasi, dan praktikum otomatis masuk ke Google
                Calendar.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 p-4 sm:px-6">
            <Mail className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <div className="space-y-0.5">
              <p className="text-xs font-medium text-foreground">
                Pencatatan Transaksi Gmail
              </p>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                Membaca resi digital, e-wallet, dan mutasi bank untuk pencatatan otomatis.
              </p>
            </div>
          </div>
        </div>

        {/* Footer Status & Disconnect */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/50 px-5 py-3 sm:px-6 text-[11px] text-muted-foreground">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="size-3.5 text-emerald-500" />
              OAuth 2.0 Terenkripsi
            </span>
            {status.connected && status.lastSyncedAt && (
              <span className="inline-flex items-center gap-1.5">
                <Clock className="size-3.5" />
                Terakhir sinkron:{" "}
                {new Date(status.lastSyncedAt).toLocaleString("id-ID", {
                  day: "numeric",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            )}
          </div>

          {status.connected && (
            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              disabled={disconnecting}
              className="inline-flex items-center gap-1 font-medium text-destructive/80 hover:text-destructive transition-colors cursor-pointer disabled:opacity-50"
            >
              <Unplug className="size-3.5" />
              {disconnecting ? "Memutuskan..." : "Putuskan koneksi"}
            </button>
          )}
        </div>
      </section>

      <ConfirmDialog
        open={confirmOpen}
        title="Putuskan koneksi Google?"
        description="Gmail dan Google Calendar berhenti disinkronkan sampai Anda menghubungkannya lagi."
        confirmLabel="Putuskan"
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          void google.disconnect();
        }}
      />
    </>
  );
}
