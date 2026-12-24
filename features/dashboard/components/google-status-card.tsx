"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CheckCircle2, Mail, SlidersHorizontal } from "lucide-react";
import {
  findGoogleIdentity,
  getGoogleConnection,
} from "@/features/settings/services/google-connection-service";

interface GoogleConnectionSummary {
  loading: boolean;
  connected: boolean;
  email: string | null;
}

export function GoogleStatusCard() {
  const [googleState, setGoogleState] = useState<GoogleConnectionSummary>({
    loading: true,
    connected: false,
    email: null,
  });

  useEffect(() => {
    let active = true;

    getGoogleConnection()
      .then(({ user, connected, email, statusAvailable }) => {
        if (!active) return;
        // Identitas Google di Supabase jadi cadangan saat endpoint status gagal.
        const linked = !statusAvailable && Boolean(findGoogleIdentity(user));
        setGoogleState({ loading: false, connected: connected || linked, email });
      })
      .catch(() => {
        if (active) setGoogleState({ loading: false, connected: false, email: null });
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <aside className="rounded-2xl border border-border/80 bg-card shadow-xs overflow-hidden">
      <div className="flex items-center justify-between border-b border-border/70 bg-muted/40 px-4 py-3">
        <div className="flex items-center gap-2 min-w-0">
          <Mail className="size-4 shrink-0 text-primary" aria-hidden="true" />
          <h3 className="text-sm font-bold text-foreground truncate">
            Integrasi Layanan
          </h3>
        </div>
        <Link
          href="/settings"
          className="text-xs font-semibold text-primary hover:underline shrink-0 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring rounded-md px-1"
        >
          Pengaturan
        </Link>
      </div>

      <div className="space-y-3 p-4 text-xs">
        <div className="flex items-start justify-between gap-3 rounded-xl border border-border/70 bg-background/50 p-3">
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-foreground">Google Calendar &amp; Gmail</p>
            <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
              {googleState.loading
                ? "Memeriksa status koneksi..."
                : googleState.connected
                  ? googleState.email || "Akun Google terhubung"
                  : "Belum terhubung ke akun Google"}
            </p>
          </div>
          {!googleState.loading && (
            <span
              className={
                googleState.connected
                  ? "inline-flex shrink-0 items-center gap-1 rounded-md bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-[#A3BE8C]/15 dark:text-[#A3BE8C]"
                  : "inline-flex shrink-0 items-center rounded-md bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground"
              }
            >
              {googleState.connected && (
                <CheckCircle2 className="size-3" aria-hidden="true" />
              )}
              <span>{googleState.connected ? "Terhubung" : "Nonaktif"}</span>
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Link
            href="/settings"
            className="inline-flex min-h-[44px] md:min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Mail className="size-3.5 text-muted-foreground" aria-hidden="true" />
            <span>Info Email</span>
          </Link>
          <Link
            href="/settings"
            className="inline-flex min-h-[44px] md:min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          >
            <SlidersHorizontal
              className="size-3.5 text-muted-foreground"
              aria-hidden="true"
            />
            <span>Atur Akun</span>
          </Link>
        </div>
      </div>
    </aside>
  );
}
