"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  CheckCircle2,
  FilePlus,
  Mail,
  Plus,
  SlidersHorizontal,
  Wallet2,
} from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { AgendaTasksCard } from "@/components/dashboard/AgendaTasksCard";
import { FinanceOverviewCard } from "@/components/dashboard/FinanceOverviewCard";
import { PortfolioOverviewCard } from "@/components/dashboard/PortfolioOverviewCard";
import { RecentNotesCard } from "@/components/dashboard/RecentNotesCard";
import PinnedTasks from "@/components/tasks/PinnedTasks";
import TaskModal from "@/components/tasks/TaskModal";
import TaskSummary from "@/components/tasks/TaskSummary";
import { supabase } from "@/lib/supabase";

interface GoogleConnectionSummary {
  loading: boolean;
  connected: boolean;
  email: string | null;
}

export default function Dashboard() {
  const [displayName, setDisplayName] = useState("Pengguna");
  const [todayLabel, setTodayLabel] = useState("");
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [googleState, setGoogleState] = useState<GoogleConnectionSummary>({
    loading: true,
    connected: false,
    email: null,
  });

  useEffect(() => {
    let active = true;

    const timer = window.setTimeout(() => {
      if (!active) return;
      setTodayLabel(
        new Intl.DateTimeFormat("id-ID", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        }).format(new Date())
      );
    }, 0);

    async function loadDashboardIdentity() {
      try {
        const [{ data: userData }, { data: sessionData }] = await Promise.all([
          supabase.auth.getUser(),
          supabase.auth.getSession(),
        ]);

        if (!active) return;

        const user = userData?.user;
        if (user) {
          const meta = user.user_metadata ?? {};
          const email = user.email ?? "";
          const nameFromMeta =
            (typeof meta.full_name === "string" && meta.full_name.trim()) ||
            (typeof meta.name === "string" && meta.name.trim()) ||
            (email ? email.split("@")[0] : "");
          if (nameFromMeta) {
            setDisplayName(nameFromMeta);
          }

          const googleIdentity = user.identities?.find(
            identity => identity.provider === "google"
          );
          const hasProviderToken = Boolean(sessionData?.session?.provider_token);

          try {
            const res = await fetch("/api/gmail/status", { cache: "no-store" });
            if (!active) return;
            if (res.ok) {
              const apiData = await res.json();
              setGoogleState({
                loading: false,
                connected: Boolean(apiData.connected || hasProviderToken),
                email:
                  apiData.email ||
                  (googleIdentity?.identity_data?.email as string) ||
                  user.email ||
                  null,
              });
              return;
            }
          } catch {
            // Fallback ke sesi Supabase Google jika endpoint Gmail tidak tersedia
          }

          setGoogleState({
            loading: false,
            connected: hasProviderToken || Boolean(googleIdentity),
            email:
              (googleIdentity?.identity_data?.email as string) ||
              user.email ||
              null,
          });
        } else {
          setGoogleState({ loading: false, connected: false, email: null });
        }
      } catch {
        if (!active) return;
        setGoogleState({ loading: false, connected: false, email: null });
      }
    }

    void loadDashboardIdentity();

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <div className="space-y-6">
      {/* Header & Aksi Cepat */}
      <PageHeader
        title={`Halo, ${displayName}`}
        description={
          todayLabel
            ? `${todayLabel}. Ringkasan tugas, keuangan, catatan, dan portofolio Anda.`
            : "Ringkasan tugas, keuangan, catatan, dan portofolio Anda."
        }
      >
        <button
          type="button"
          onClick={() => setTaskModalOpen(true)}
          className="inline-flex min-h-[44px] md:min-h-[38px] items-center gap-1.5 rounded-full bg-foreground px-4 py-2 text-xs font-semibold text-background transition-opacity hover:opacity-90 dark:bg-primary dark:text-primary-foreground cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Plus className="size-3.5" aria-hidden="true" />
          <span>Tugas Baru</span>
        </button>

        <Link
          href="/notes?new=1"
          className="inline-flex min-h-[44px] md:min-h-[38px] items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
        >
          <FilePlus className="size-3.5 text-primary" aria-hidden="true" />
          <span>Catatan Baru</span>
        </Link>

        <Link
          href="/transactions?new=1"
          className="inline-flex min-h-[44px] md:min-h-[38px] items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Wallet2
            className="size-3.5 text-emerald-700 dark:text-[#A3BE8C]"
            aria-hidden="true"
          />
          <span>Catat Transaksi</span>
        </Link>
      </PageHeader>

      {/* Ringkasan Statistik Tugas (5 KPI Cards + Progress Chart Lingkaran) */}
      <TaskSummary />

      {/* Konten Utama Asimetris (8 / 4 Kolom) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Kolom Kiri: Agenda Tugas, Keuangan, dan Portofolio */}
        <div className="min-w-0 space-y-6 lg:col-span-8">
          <AgendaTasksCard onOpenNewTask={() => setTaskModalOpen(true)} />
          <FinanceOverviewCard />
          <PortfolioOverviewCard />
        </div>

        {/* Kolom Kanan: Tugas Disematkan, Catatan Terbaru, dan Status Layanan */}
        <div className="min-w-0 space-y-6 lg:col-span-4">
          <PinnedTasks />
          <RecentNotesCard />

          {/* Status Koneksi Google & Akses Cepat Pengaturan */}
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
                  <p className="font-semibold text-foreground">
                    Google Calendar &amp; Gmail
                  </p>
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
                  href="/email"
                  className="inline-flex min-h-[44px] md:min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Mail className="size-3.5 text-muted-foreground" aria-hidden="true" />
                  <span>Sinkron Email</span>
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
        </div>
      </div>

      <TaskModal open={taskModalOpen} onOpenChange={setTaskModalOpen} />
    </div>
  );
}
