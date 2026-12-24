"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { FilePlus, Plus, Wallet2 } from "lucide-react";
import { AgendaTasksCard } from "@/features/dashboard/components/agenda-tasks-card";
import { DashboardGreetingHero } from "@/features/dashboard/components/dashboard-greeting-hero";
import { FinanceOverviewCard } from "@/features/dashboard/components/finance-overview-card";
import { GoogleStatusCard } from "@/features/dashboard/components/google-status-card";
import { PortfolioOverviewCard } from "@/features/dashboard/components/portfolio-overview-card";
import { RecentNotesCard } from "@/features/dashboard/components/recent-notes-card";
import PinnedTasks from "@/features/tasks/components/pinned-tasks";
import TaskModal from "@/features/tasks/components/task-modal";
import TaskSummary from "@/features/tasks/components/task-summary";
import { getUserProfile } from "@/features/auth/user-profile";
import { supabase } from "@/lib/supabase";

export function DashboardView() {
  const [displayName, setDisplayName] = useState("Pengguna");
  const [taskModalOpen, setTaskModalOpen] = useState(false);

  useEffect(() => {
    let active = true;

    supabase.auth
      .getUser()
      .then(({ data }) => {
        if (active && data.user) setDisplayName(getUserProfile(data.user).displayName);
      })
      .catch(() => {
        // Sapaan tetap memakai nama bawaan jika profil gagal dimuat.
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      {/* Kotak Sapaan & Timer Sesi Kerja (Nord Theme) */}
      <DashboardGreetingHero displayName={displayName} />

      {/* Aksi Cepat */}
      <div className="flex flex-wrap items-center gap-2">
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
      </div>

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

          <GoogleStatusCard />
        </div>
      </div>

      <TaskModal open={taskModalOpen} onOpenChange={setTaskModalOpen} />
    </div>
  );
}
