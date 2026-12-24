"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Folder,
  Pause,
  Play,
  Square,
  Trash2,
} from "lucide-react";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getNotes, subscribeToNoteChanges } from "@/features/notes/services/note-service";
import { getTasks, subscribeToTaskChanges } from "@/features/tasks/services/task-service";
import { usePortfolioList } from "@/features/portfolio/hooks/use-portfolio";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "nabatu_work_sessions_v1";

interface CompletedSession {
  id: string;
  label: string;
  startedAt: number;
  endedAt: number;
  durationMs: number;
  dateKey: string;
}

interface ActiveTimerState {
  status: "idle" | "running" | "paused";
  label: string;
  accumulatedMs: number;
  segmentStartedAt: number | null;
  sessionStartedAt: number | null;
}

interface StoredTimerData {
  active: ActiveTimerState;
  sessions: CompletedSession[];
}

const DEFAULT_ACTIVE: ActiveTimerState = {
  status: "idle",
  label: "Sesi kerja",
  accumulatedMs: 0,
  segmentStartedAt: null,
  sessionStartedAt: null,
};

const QUICK_ACTIVITY_LABELS = ["Belajar", "Ngoding", "Praktikum", "Rapat", "Desain"];

function getLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatDuration(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return [hrs, mins, secs].map(v => String(v).padStart(2, "0")).join(":");
}

function formatShortTime(timestamp: number): string {
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(timestamp));
}

function getGreetingByHour(hour: number): string {
  if (hour < 11) return "Selamat pagi";
  if (hour < 15) return "Selamat siang";
  if (hour < 18) return "Selamat sore";
  return "Selamat malam";
}

function loadStoredData(): StoredTimerData {
  if (typeof window === "undefined") {
    return { active: DEFAULT_ACTIVE, sessions: [] };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { active: DEFAULT_ACTIVE, sessions: [] };
    const parsed = JSON.parse(raw) as Partial<StoredTimerData>;
    return {
      active: {
        ...DEFAULT_ACTIVE,
        ...(parsed.active ?? {}),
      },
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
    };
  } catch {
    return { active: DEFAULT_ACTIVE, sessions: [] };
  }
}

function saveStoredData(data: StoredTimerData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Abaikan jika localStorage penuh atau tidak tersedia
  }
}

interface HeroCounts {
  todayAgenda: number;
  overdueTasks: number;
  activeNotes: number;
  loaded: boolean;
}

interface DashboardGreetingHeroProps {
  displayName: string;
}

export function DashboardGreetingHero({ displayName }: DashboardGreetingHeroProps) {
  const { data: projects } = usePortfolioList("project");
  const [nowMs, setNowMs] = useState<number>(0);
  const [timerData, setTimerData] = useState<StoredTimerData>({
    active: DEFAULT_ACTIVE,
    sessions: [],
  });
  const [hydrated, setHydrated] = useState(false);
  const [recapOpen, setRecapOpen] = useState(false);
  const [counts, setCounts] = useState<HeroCounts>({
    todayAgenda: 0,
    overdueTasks: 0,
    activeNotes: 0,
    loaded: false,
  });

  const refreshCounts = useCallback(async () => {
    const now = new Date();
    const todayKey = getLocalDateKey(now);
    const nowTime = now.getTime();

    const [tasksRes, notesRes] = await Promise.allSettled([
      getTasks({ is_completed: false }),
      getNotes({ is_archived: false }),
    ]);

    let todayAgenda = 0;
    let overdueTasks = 0;
    if (tasksRes.status === "fulfilled") {
      for (const task of tasksRes.value) {
        if (!task.due_date) continue;
        const dueDate = new Date(task.due_date);
        if (Number.isNaN(dueDate.getTime())) continue;
        if (getLocalDateKey(dueDate) === todayKey) todayAgenda += 1;
        if (dueDate.getTime() < nowTime) overdueTasks += 1;
      }
    }

    const activeNotes = notesRes.status === "fulfilled" ? notesRes.value.length : 0;

    setCounts({
      todayAgenda,
      overdueTasks,
      activeNotes,
      loaded: true,
    });
  }, []);

  // Hydrate timer state and clock
  useEffect(() => {
    const initTimer = window.setTimeout(() => {
      setTimerData(loadStoredData());
      setNowMs(Date.now());
      setHydrated(true);
    }, 0);

    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);

    return () => {
      window.clearTimeout(initTimer);
      window.clearInterval(interval);
    };
  }, []);

  // Load summary counts and subscribe to live updates
  useEffect(() => {
    const kick = window.setTimeout(() => {
      void refreshCounts();
    }, 0);
    const unsubTasks = subscribeToTaskChanges(() => void refreshCounts());
    const unsubNotes = subscribeToNoteChanges(() => void refreshCounts());

    return () => {
      window.clearTimeout(kick);
      unsubTasks();
      unsubNotes();
    };
  }, [refreshCounts]);

  const updateTimerData = useCallback(
    (updater: (prev: StoredTimerData) => StoredTimerData) => {
      setTimerData(prev => {
        const next = updater(prev);
        saveStoredData(next);
        return next;
      });
    },
    []
  );

  const active = timerData.active;
  const elapsedMs =
    active.status === "running" && active.segmentStartedAt && nowMs > 0
      ? active.accumulatedMs + Math.max(0, nowMs - active.segmentStartedAt)
      : active.accumulatedMs;

  const todayKey = nowMs > 0 ? getLocalDateKey(new Date(nowMs)) : "";
  const todaySessions = useMemo(
    () =>
      todayKey
        ? timerData.sessions.filter(session => session.dateKey === todayKey)
        : [],
    [timerData.sessions, todayKey]
  );

  const todayTotalMs = useMemo(() => {
    const finished = todaySessions.reduce((sum, s) => sum + s.durationMs, 0);
    return finished + elapsedMs;
  }, [todaySessions, elapsedMs]);

  const handleStartOrResume = () => {
    const ts = Date.now();
    setNowMs(ts);
    updateTimerData(prev => ({
      ...prev,
      active: {
        ...prev.active,
        status: "running",
        segmentStartedAt: ts,
        sessionStartedAt: prev.active.sessionStartedAt ?? ts,
      },
    }));
  };

  const handlePause = () => {
    const ts = Date.now();
    setNowMs(ts);
    updateTimerData(prev => {
      const seg = prev.active.segmentStartedAt
        ? Math.max(0, ts - prev.active.segmentStartedAt)
        : 0;
      return {
        ...prev,
        active: {
          ...prev.active,
          status: "paused",
          accumulatedMs: prev.active.accumulatedMs + seg,
          segmentStartedAt: null,
        },
      };
    });
  };

  const handleFinish = () => {
    const ts = Date.now();
    setNowMs(ts);
    updateTimerData(prev => {
      const seg =
        prev.active.status === "running" && prev.active.segmentStartedAt
          ? Math.max(0, ts - prev.active.segmentStartedAt)
          : 0;
      const total = prev.active.accumulatedMs + seg;
      const dateKey = getLocalDateKey(new Date(ts));
      const nextSessions =
        total >= 1000
          ? [
              {
                id: `${ts}-${Math.random().toString(36).slice(2, 7)}`,
                label: prev.active.label.trim() || "Sesi kerja",
                startedAt: prev.active.sessionStartedAt ?? ts - total,
                endedAt: ts,
                durationMs: total,
                dateKey,
              },
              ...prev.sessions,
            ].slice(0, 50)
          : prev.sessions;

      return {
        active: {
          ...DEFAULT_ACTIVE,
          label: prev.active.label,
        },
        sessions: nextSessions,
      };
    });
  };

  const handleLabelChange = (label: string) => {
    updateTimerData(prev => ({
      ...prev,
      active: {
        ...prev.active,
        label,
      },
    }));
  };

  const handleDeleteSession = (id: string) => {
    updateTimerData(prev => ({
      ...prev,
      sessions: prev.sessions.filter(session => session.id !== id),
    }));
  };

  const firstName = displayName.trim().split(/\s+/)[0] || "Pengguna";
  const currentDate = nowMs > 0 ? new Date(nowMs) : null;
  const greeting = currentDate ? getGreetingByHour(currentDate.getHours()) : "Halo";
  const dateLabel = currentDate
    ? new Intl.DateTimeFormat("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
      }).format(currentDate)
    : "";
  const timeLabel = currentDate
    ? new Intl.DateTimeFormat("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
      }).format(currentDate)
    : "";

  const subtitle = !counts.loaded
    ? "Memuat ringkasan aktivitas hari ini."
    : counts.overdueTasks > 0
      ? `Ada ${counts.overdueTasks} tugas tertunda. Fokus selesaikan prioritas utama dulu.`
      : counts.todayAgenda > 0
        ? `Ada ${counts.todayAgenda} agenda hari ini. Atur fokusmu dengan tenang.`
        : "Tidak ada tugas tertunda. Hari yang tenang untuk merencanakan.";

  const statusText =
    active.status === "running"
      ? `Berjalan: ${active.label.trim() || "Sesi kerja"}`
      : active.status === "paused"
        ? `Dijeda · total hari ini ${formatDuration(todayTotalMs)}`
        : todaySessions.length > 0
          ? `Total hari ini ${formatDuration(todayTotalMs)} (${todaySessions.length} sesi)`
          : "Belum mulai hari ini";

  return (
    <>
      <section
        aria-label="Sapaan dan pelacak sesi kerja"
        className="relative overflow-hidden rounded-3xl border border-[#3B4252] bg-[#2E3440] text-[#ECEFF4] shadow-md dark:border-[#434C5E] dark:bg-[#242933]"
      >
        {/* Subtle Nord Frost grid overlay mirroring reference hero texture */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #88C0D0 1px, transparent 1px), linear-gradient(to bottom, #88C0D0 1px, transparent 1px)",
            backgroundSize: "32px 32px",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-[#88C0D0]/10 blur-3xl"
        />

        <div className="relative z-10 grid grid-cols-1 gap-6 p-6 sm:p-8 lg:grid-cols-[1fr_340px] lg:items-center">
          {/* Kiri: Tanggal, Sapaan, Ringkasan, dan Chip Statistik */}
          <div className="min-w-0 space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#4C566A]/70 bg-[#3B4252]/80 px-3 py-1 text-xs font-medium text-[#D8DEE9] dark:bg-[#2E3440]/90">
              <Calendar className="size-3.5 text-[#88C0D0]" aria-hidden="true" />
              <span>{dateLabel || "Memuat tanggal..."}</span>
              {timeLabel && (
                <>
                  <span className="text-[#4C566A]" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-mono tabular-nums text-[#ECEFF4]">{timeLabel}</span>
                </>
              )}
            </div>

            <div className="space-y-1.5">
              <h1 className="text-2xl font-bold tracking-tight text-[#ECEFF4] sm:text-4xl">
                {greeting}, {firstName}
              </h1>
              <p className="text-sm text-[#D8DEE9]/85 sm:text-[15px]">{subtitle}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Link
                href="/portfolio#projects"
                className="inline-flex min-h-[38px] items-center gap-2 rounded-full border border-[#4C566A]/70 bg-[#3B4252]/80 px-3.5 py-1.5 text-xs font-medium text-[#E5E9F0] transition-colors hover:border-[#88C0D0]/60 hover:bg-[#434C5E] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#88C0D0] dark:bg-[#2E3440]/90 dark:hover:bg-[#3B4252]"
              >
                <Folder className="size-3.5 text-[#88C0D0]" aria-hidden="true" />
                <span>
                  {projects
                    ? `${projects.length} project`
                    : "Kelola project"}
                </span>
              </Link>

              <Link
                href="/tasks"
                className="inline-flex min-h-[38px] items-center gap-2 rounded-full border border-[#4C566A]/70 bg-[#3B4252]/80 px-3.5 py-1.5 text-xs font-medium text-[#E5E9F0] transition-colors hover:border-[#88C0D0]/60 hover:bg-[#434C5E] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#88C0D0] dark:bg-[#2E3440]/90 dark:hover:bg-[#3B4252]"
              >
                <Clock className="size-3.5 text-[#81A1C1]" aria-hidden="true" />
                <span>{counts.todayAgenda} agenda hari ini</span>
              </Link>

              <Link
                href="/tasks"
                className="inline-flex min-h-[38px] items-center gap-2 rounded-full border border-[#4C566A]/70 bg-[#3B4252]/80 px-3.5 py-1.5 text-xs font-medium text-[#E5E9F0] transition-colors hover:border-[#88C0D0]/60 hover:bg-[#434C5E] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#88C0D0] dark:bg-[#2E3440]/90 dark:hover:bg-[#3B4252]"
              >
                <CheckCircle2
                  className={cn(
                    "size-3.5",
                    counts.overdueTasks > 0 ? "text-[#BF616A]" : "text-[#A3BE8C]"
                  )}
                  aria-hidden="true"
                />
                <span>{counts.overdueTasks} tugas tertunda</span>
              </Link>

              <Link
                href="/notes"
                className="inline-flex min-h-[38px] items-center gap-2 rounded-full border border-[#4C566A]/70 bg-[#3B4252]/80 px-3.5 py-1.5 text-xs font-medium text-[#E5E9F0] transition-colors hover:border-[#88C0D0]/60 hover:bg-[#434C5E] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#88C0D0] dark:bg-[#2E3440]/90 dark:hover:bg-[#3B4252]"
              >
                <FileText className="size-3.5 text-[#EBCB8B]" aria-hidden="true" />
                <span>{counts.activeNotes} catatan aktif</span>
              </Link>
            </div>
          </div>

          {/* Kanan: Panel Timer Sesi Kerja */}
          <div className="rounded-2xl border border-[#4C566A]/70 bg-[#3B4252]/75 p-5 shadow-xs dark:bg-[#2E3440]/90">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  aria-hidden="true"
                  className={cn(
                    "size-2 shrink-0 rounded-full",
                    active.status === "running"
                      ? "bg-[#A3BE8C] animate-pulse"
                      : active.status === "paused"
                        ? "bg-[#EBCB8B]"
                        : "bg-[#88C0D0]/60"
                  )}
                />
                <span className="truncate text-xs font-semibold text-[#E5E9F0]">
                  Work Session
                </span>
              </div>
              <span className="shrink-0 rounded-full border border-[#4C566A]/80 bg-[#2E3440]/70 px-2.5 py-0.5 text-[11px] font-medium text-[#D8DEE9] dark:bg-[#3B4252]/80">
                Jam fleksibel
              </span>
            </div>

            <div className="mt-3">
              <p
                className="font-mono text-3xl font-bold tracking-tight tabular-nums text-[#ECEFF4] sm:text-4xl"
                aria-live="off"
              >
                {hydrated ? formatDuration(elapsedMs) : "00:00:00"}
              </p>
              <p className="mt-1 truncate text-xs text-[#D8DEE9]/80">{statusText}</p>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              {active.status === "running" ? (
                <button
                  type="button"
                  onClick={handlePause}
                  className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#88C0D0] px-4 py-2 text-xs font-bold text-[#2E3440] transition-colors hover:bg-[#8FBCBB] cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#ECEFF4]"
                >
                  <Pause className="size-3.5 fill-current" aria-hidden="true" />
                  <span>Jeda</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleStartOrResume}
                  className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#ECEFF4] px-4 py-2 text-xs font-bold text-[#2E3440] transition-colors hover:bg-[#D8DEE9] cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#88C0D0]"
                >
                  <Play className="size-3.5 fill-current" aria-hidden="true" />
                  <span>
                    {active.status === "paused" ? "Lanjutkan" : "Mulai sesi kerja"}
                  </span>
                </button>
              )}

              {active.status !== "idle" && (
                <button
                  type="button"
                  onClick={handleFinish}
                  aria-label="Selesaikan dan simpan sesi"
                  title="Selesaikan & simpan sesi"
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#4C566A] bg-[#2E3440]/80 px-3 py-2 text-xs font-semibold text-[#ECEFF4] transition-colors hover:border-[#BF616A]/70 hover:text-[#BF616A] cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#88C0D0]"
                >
                  <Square className="size-3 fill-current" aria-hidden="true" />
                  <span>Selesai</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setRecapOpen(true)}
                className="inline-flex min-h-[42px] items-center justify-center rounded-xl px-3 py-2 text-xs font-semibold text-[#D8DEE9] transition-colors hover:bg-[#434C5E]/70 hover:text-[#ECEFF4] cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#88C0D0]"
              >
                Rekap
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Dialog Rekap & Pengaturan Nama Kegiatan Timer */}
      <Dialog open={recapOpen} onOpenChange={setRecapOpen}>
        <DialogContent className="sm:max-w-lg rounded-2xl border border-border bg-card">
          <DialogHeader className="bg-card text-foreground border-b border-border/60 shadow-none">
            <DialogTitle className="text-lg font-bold text-foreground">
              Rekap Sesi Hari Ini
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Atur nama kegiatan aktif dan tinjau durasi sesi yang tercatat di perangkat
              ini.
            </DialogDescription>
          </DialogHeader>

          <DialogBody className="space-y-5 bg-card p-6">
            <div className="space-y-2">
              <label
                htmlFor="work-session-label"
                className="text-xs font-semibold text-foreground"
              >
                Nama kegiatan saat ini
              </label>
              <input
                id="work-session-label"
                type="text"
                value={active.label}
                onChange={e => handleLabelChange(e.target.value)}
                placeholder="Contoh: Ngoding dashboard, Belajar Basis Data..."
                className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
              />
              <div className="flex flex-wrap gap-1.5 pt-1">
                {QUICK_ACTIVITY_LABELS.map(preset => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleLabelChange(preset)}
                    className={cn(
                      "rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                      active.label === preset
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-muted/50 text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/35 px-4 py-3">
              <span className="text-xs font-medium text-muted-foreground">
                Total durasi hari ini
              </span>
              <span className="font-mono text-base font-bold tabular-nums text-foreground">
                {formatDuration(todayTotalMs)}
              </span>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-muted-foreground">
                Riwayat Sesi ({todaySessions.length})
              </h3>
              {todaySessions.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border py-6 text-center text-xs text-muted-foreground">
                  Belum ada sesi selesai hari ini. Tekan Mulai sesi kerja lalu Selesai
                  untuk menyimpan catatan waktu.
                </p>
              ) : (
                <ul className="max-h-60 divide-y divide-border/60 overflow-y-auto rounded-xl border border-border/70 bg-background/50">
                  {todaySessions.map(session => (
                    <li
                      key={session.id}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-foreground">
                          {session.label}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {formatShortTime(session.startedAt)} -{" "}
                          {formatShortTime(session.endedAt)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono font-semibold tabular-nums text-foreground">
                          {formatDuration(session.durationMs)}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteSession(session.id)}
                          aria-label={`Hapus sesi ${session.label}`}
                          className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive cursor-pointer"
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </DialogBody>
        </DialogContent>
      </Dialog>
    </>
  );
}
