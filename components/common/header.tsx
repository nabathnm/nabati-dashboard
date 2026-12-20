"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bell,
  Briefcase,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Cpu,
  FilePlus,
  Folder,
  Home,
  Layers,
  LogOut,
  Mail,
  Plus,
  Search,
  SlidersHorizontal,
  Sparkles,
  Wallet2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { supabase } from "@/lib/supabase";
import { getTasks, subscribeToTaskChanges } from "@/lib/services/task-service";
import type { Task } from "@/types/task";
import { ThemeToggle } from "@/components/common/theme-toggle";
import { TopbarCommandSearch } from "@/components/layout/topbar-command-search";
import TaskModal from "@/components/tasks/TaskModal";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuLinkItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface UserInfo {
  displayName: string;
  subtitle: string;
  avatarUrl: string | null;
}

const PORTFOLIO_ITEMS = [
  {
    title: "Projects",
    url: "/projects",
    icon: Layers,
  },
  {
    title: "Tools & Tech",
    url: "/tools",
    icon: Cpu,
  },
  {
    title: "Experiences",
    url: "/experiences",
    icon: Sparkles,
  },
] as const;

interface HeaderProps {
  containerClassName?: string;
}

export default function Header({
  containerClassName = "mx-auto w-full max-w-[1600px] px-4 sm:px-6 lg:px-8",
}: HeaderProps) {
  const pathname = usePathname();
  const router = useRouter();

  const [userInfo, setUserInfo] = useState<UserInfo>({
    displayName: "Pengguna",
    subtitle: "Workspace Pribadi",
    avatarUrl: null,
  });
  const [incompleteTasks, setIncompleteTasks] = useState<Task[]>([]);
  const [referenceNow, setReferenceNow] = useState<number>(0);
  const [searchOpen, setSearchOpen] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);

  // Load authenticated Supabase user profile
  useEffect(() => {
    let active = true;

    async function loadUser() {
      try {
        const { data } = await supabase.auth.getUser();
        if (!active || !data?.user) return;
        const user = data.user;
        const meta = user.user_metadata ?? {};
        const email = user.email ?? "";
        const emailPrefix = email ? email.split("@")[0] : "";
        const displayName =
          (typeof meta.full_name === "string" && meta.full_name.trim()) ||
          (typeof meta.name === "string" && meta.name.trim()) ||
          emailPrefix ||
          "Pengguna";
        const avatarUrl =
          (typeof meta.avatar_url === "string" && meta.avatar_url) ||
          (typeof meta.picture === "string" && meta.picture) ||
          null;

        setUserInfo({
          displayName,
          subtitle: email || "Workspace Pribadi",
          avatarUrl,
        });
      } catch {
        // Abaikan jika gagal memuat profil
      }
    }

    void loadUser();

    return () => {
      active = false;
    };
  }, []);

  const fetchPendingTasks = useCallback(async () => {
    try {
      const tasks = await getTasks({ is_completed: false });
      setIncompleteTasks(tasks);
      setReferenceNow(Date.now());
    } catch {
      // Abaikan jika user belum login atau jaringan terputus
    }
  }, []);

  // Load real pending tasks for notification bell & deadline indicator
  useEffect(() => {
    let cancelled = false;

    getTasks({ is_completed: false })
      .then(tasks => {
        if (cancelled) return;
        setIncompleteTasks(tasks);
        setReferenceNow(Date.now());
      })
      .catch(() => {
        // Abaikan jika user belum login atau jaringan terputus
      });

    const unsubscribe = subscribeToTaskChanges(() => {
      void fetchPendingTasks();
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [fetchPendingTasks]);

  // Global keyboard shortcut Cmd+K / Ctrl+K
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(prev => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const { overdueTasks, urgentTasks } = useMemo(() => {
    if (!referenceNow) {
      return { overdueTasks: [] as Task[], urgentTasks: [] as Task[] };
    }
    const threeDaysMs = 3 * 24 * 60 * 60 * 1000;

    const overdue: Task[] = [];
    const urgent: Task[] = [];

    for (const task of incompleteTasks) {
      if (!task.due_date) continue;
      const dueTime = new Date(task.due_date).getTime();
      if (Number.isNaN(dueTime)) continue;

      if (dueTime < referenceNow) {
        overdue.push(task);
        urgent.push(task);
      } else if (dueTime <= referenceNow + threeDaysMs) {
        urgent.push(task);
      }
    }

    return { overdueTasks: overdue, urgentTasks: urgent };
  }, [incompleteTasks, referenceNow]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  const handleCreateNoteAction = () => {
    if (pathname.startsWith("/notes")) {
      window.dispatchEvent(new CustomEvent("nabatu:create-note"));
    } else {
      router.push("/notes?new=1");
    }
  };

  const handleCreateTransactionAction = () => {
    if (pathname.startsWith("/transactions")) {
      window.dispatchEvent(new CustomEvent("nabatu:create-transaction"));
    } else {
      router.push("/transactions?new=1");
    }
  };

  const isPortfolioActive =
    pathname === "/portfolio" ||
    pathname.startsWith("/projects") ||
    pathname.startsWith("/tools") ||
    pathname.startsWith("/experiences");

  const activePortfolioLabel = pathname.startsWith("/projects")
    ? "Projects"
    : pathname.startsWith("/tools")
      ? "Tools & Tech"
      : pathname.startsWith("/experiences")
        ? "Experiences"
        : "Portfolio";

  const navItems = [
    {
      label: "Beranda",
      url: "/dashboard",
      icon: Home,
      isActive: pathname === "/dashboard",
      badgeCount: 0,
    },
    {
      label: "Catatan",
      url: "/notes",
      icon: Folder,
      isActive: pathname.startsWith("/notes"),
      badgeCount: 0,
    },
    {
      label: "Tugas",
      url: "/tasks",
      icon: Calendar,
      isActive: pathname.startsWith("/tasks"),
      badgeCount: overdueTasks.length,
    },
    {
      label: "Keuangan",
      url: "/transactions",
      icon: Wallet2,
      isActive: pathname.startsWith("/transactions"),
      badgeCount: 0,
    },
  ];

  const userInitial = userInfo.displayName.charAt(0).toUpperCase() || "U";

  return (
    <TooltipProvider delay={150}>
      <header className="sticky top-0 z-30 w-full border-b border-border bg-card/95 backdrop-blur-md">
        <div
          className={cn(
            "flex h-14 sm:h-16 items-center justify-between gap-2",
            containerClassName
          )}
        >
          {/* ================================================================ */}
          {/* KIRI: BRAND / WORKSPACE SELECTOR PILL                            */}
          {/* ================================================================ */}
          <DropdownMenu modal={false}>
            <span className="text-xs sm:text-sm font-bold tracking-tight truncate max-w-[120px] sm:max-w-[160px]">
              GrowthMew
            </span>

            <DropdownMenuContent align="start" className="w-56 rounded-xl p-1.5">
              <DropdownMenuLabel className="px-2 py-1.5 text-[11px] uppercase tracking-wider text-muted-foreground">
                Workspace
              </DropdownMenuLabel>
              <DropdownMenuLinkItem
                render={<Link href="/dashboard" />}
                className="cursor-pointer py-2 rounded-lg"
              >
                <Home className="mr-2 size-4 text-muted-foreground" />
                <span>Beranda</span>
              </DropdownMenuLinkItem>
              <DropdownMenuLinkItem
                render={<Link href="/notes" />}
                className="cursor-pointer py-2 rounded-lg"
              >
                <Folder className="mr-2 size-4 text-muted-foreground" />
                <span>Catatan</span>
              </DropdownMenuLinkItem>
              <DropdownMenuLinkItem
                render={<Link href="/tasks" />}
                className="cursor-pointer py-2 rounded-lg"
              >
                <Calendar className="mr-2 size-4 text-muted-foreground" />
                <span>Tugas & Jadwal</span>
              </DropdownMenuLinkItem>
              <DropdownMenuLinkItem
                render={<Link href="/transactions" />}
                className="cursor-pointer py-2 rounded-lg"
              >
                <Wallet2 className="mr-2 size-4 text-muted-foreground" />
                <span>Keuangan</span>
              </DropdownMenuLinkItem>

              <DropdownMenuSeparator />

              <DropdownMenuLabel className="px-2 py-1.5 text-[11px] uppercase tracking-wider text-muted-foreground">
                Portfolio
              </DropdownMenuLabel>
              <DropdownMenuLinkItem
                render={<Link href="/portfolio" />}
                className="cursor-pointer py-2 rounded-lg"
              >
                <Briefcase className="mr-2 size-4 text-muted-foreground" />
                <span>Semua Portfolio</span>
              </DropdownMenuLinkItem>
              {PORTFOLIO_ITEMS.map(item => {
                const Icon = item.icon;
                return (
                  <DropdownMenuLinkItem
                    key={item.url}
                    render={<Link href={item.url} />}
                    className="cursor-pointer py-2 rounded-lg"
                  >
                    <Icon className="mr-2 size-4 text-muted-foreground" />
                    <span>{item.title}</span>
                  </DropdownMenuLinkItem>
                );
              })}

              <DropdownMenuSeparator />

              <DropdownMenuLinkItem
                render={<Link href="/settings" />}
                className="cursor-pointer py-2 rounded-lg"
              >
                <SlidersHorizontal className="mr-2 size-4 text-muted-foreground" />
                <span>Pengaturan</span>
              </DropdownMenuLinkItem>
              <DropdownMenuLinkItem
                render={<Link href="/email" />}
                className="cursor-pointer py-2 rounded-lg"
              >
                <Mail className="mr-2 size-4 text-muted-foreground" />
                <span>Integrasi Email</span>
              </DropdownMenuLinkItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* ================================================================ */}
          {/* TENGAH: FLOATING PILL NAVIGATION CONTAINER (DESKTOP / TABLET)     */}
          {/* ================================================================ */}
          <nav
            aria-label="Navigasi Utama"
            className="hidden md:flex items-center gap-1 rounded-full border border-border/70 bg-muted/75 p-1"
          >
            {navItems.map(item => {
              const Icon = item.icon;

              if (item.isActive) {
                return (
                  <Link
                    key={item.url}
                    href={item.url}
                    aria-current="page"
                    className="inline-flex h-9 items-center gap-2 rounded-full bg-foreground text-background dark:bg-primary dark:text-primary-foreground px-3.5 lg:px-4 text-xs font-semibold shadow-xs transition-all whitespace-nowrap"
                  >
                    <Icon className="size-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                    {item.badgeCount > 0 && (
                      <span className="inline-flex min-w-[18px] h-[18px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white leading-none">
                        {item.badgeCount > 99 ? "99+" : item.badgeCount}
                      </span>
                    )}
                  </Link>
                );
              }

              return (
                <Tooltip key={item.url}>
                  <TooltipTrigger
                    render={
                      <Link
                        href={item.url}
                        aria-label={item.label}
                        className="relative inline-flex size-9 items-center justify-center rounded-full text-muted-foreground hover:text-foreground hover:bg-background/80 transition-colors cursor-pointer"
                      >
                        <Icon className="size-4" aria-hidden="true" />
                        {item.badgeCount > 0 && (
                          <span className="absolute -top-0.5 -right-0.5 flex min-w-[17px] h-[17px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white leading-none border-2 border-card">
                            {item.badgeCount > 99 ? "99+" : item.badgeCount}
                          </span>
                        )}
                      </Link>
                    }
                  />
                  <TooltipContent side="bottom" sideOffset={8}>
                    {item.label}
                  </TooltipContent>
                </Tooltip>
              );
            })}

            {/* Item ke-5: Portfolio Direct Link + Submenu Dropdown (Projects, Tools, Experiences) */}
            <div
              className={cn(
                "inline-flex items-center rounded-full transition-all",
                isPortfolioActive &&
                  "h-9 bg-foreground text-background dark:bg-primary dark:text-primary-foreground shadow-xs"
              )}
            >
              {isPortfolioActive ? (
                <Link
                  href="/portfolio"
                  aria-current={pathname === "/portfolio" ? "page" : undefined}
                  className="inline-flex h-full items-center gap-2 rounded-l-full pl-3.5 lg:pl-4 pr-1.5 text-xs font-semibold whitespace-nowrap transition-opacity hover:opacity-90 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Briefcase className="size-4 shrink-0" aria-hidden="true" />
                  <span>{activePortfolioLabel}</span>
                </Link>
              ) : (
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Link
                        href="/portfolio"
                        aria-label="Portfolio"
                        className="inline-flex size-9 items-center justify-center rounded-full text-muted-foreground hover:text-foreground hover:bg-background/80 transition-colors cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <Briefcase className="size-4 shrink-0" aria-hidden="true" />
                      </Link>
                    }
                  />
                  <TooltipContent side="bottom" sideOffset={8}>
                    Portfolio
                  </TooltipContent>
                </Tooltip>
              )}

              <DropdownMenu modal={false}>
                <DropdownMenuTrigger
                  aria-label="Menu Portfolio"
                  title="Submenu Portfolio"
                  className={cn(
                    "inline-flex items-center justify-center transition-all cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                    isPortfolioActive
                      ? "h-full rounded-r-full pl-1 pr-2.5 text-current opacity-85 hover:opacity-100"
                      : "h-9 w-6 rounded-full text-muted-foreground hover:text-foreground hover:bg-background/80"
                  )}
                >
                  <ChevronDown className="size-3.5 shrink-0" aria-hidden="true" />
                </DropdownMenuTrigger>

                <DropdownMenuContent
                  align="center"
                  sideOffset={8}
                  className="w-52 rounded-xl p-1.5"
                >
                  <DropdownMenuLabel className="px-2 py-1 text-[11px] uppercase tracking-wider text-muted-foreground">
                    Portfolio
                  </DropdownMenuLabel>
                  <DropdownMenuLinkItem
                    render={<Link href="/portfolio" />}
                    className={cn(
                      "cursor-pointer py-2 rounded-lg",
                      pathname === "/portfolio" &&
                        "bg-accent font-semibold text-accent-foreground"
                    )}
                  >
                    <Briefcase className="mr-2 size-4 text-muted-foreground" />
                    <span>Semua Portfolio</span>
                  </DropdownMenuLinkItem>
                  <DropdownMenuSeparator />
                  {PORTFOLIO_ITEMS.map(item => {
                    const Icon = item.icon;
                    const activeSub = pathname.startsWith(item.url);
                    return (
                      <DropdownMenuLinkItem
                        key={item.url}
                        render={<Link href={item.url} />}
                        className={cn(
                          "cursor-pointer py-2 rounded-lg",
                          activeSub && "bg-accent font-semibold text-accent-foreground"
                        )}
                      >
                        <Icon className="mr-2 size-4 text-muted-foreground" />
                        <span>{item.title}</span>
                      </DropdownMenuLinkItem>
                    );
                  })}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </nav>

          {/* ================================================================ */}
          {/* KANAN: + BUAT, CARI (⌘K), NOTIFIKASI, TEMA, DAN PROFIL          */}
          {/* ================================================================ */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* + Buat Quick Create Dropdown (Desktop/Tablet) */}
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger
                className="hidden sm:inline-flex h-10 items-center gap-1.5 rounded-full bg-foreground text-background dark:bg-primary dark:text-primary-foreground hover:opacity-90 px-3.5 lg:px-4 text-xs font-semibold transition-all cursor-pointer shadow-2xs shrink-0 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                aria-label="Buat item baru"
              >
                <Plus className="size-4 shrink-0" aria-hidden="true" />
                <span>Buat</span>
              </DropdownMenuTrigger>

              <DropdownMenuContent
                align="end"
                sideOffset={8}
                className="w-56 rounded-xl p-1.5"
              >
                <DropdownMenuLabel className="px-2 py-1 text-[11px] uppercase tracking-wider text-muted-foreground">
                  Buat Cepat
                </DropdownMenuLabel>
                <DropdownMenuItem
                  onClick={() => setTaskModalOpen(true)}
                  className="cursor-pointer py-2 rounded-lg"
                >
                  <Calendar className="mr-2 size-4 text-primary" />
                  <span>Tugas Baru</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={handleCreateNoteAction}
                  className="cursor-pointer py-2 rounded-lg"
                >
                  <FilePlus className="mr-2 size-4 text-blue-600 dark:text-blue-400" />
                  <span>Catatan Baru</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={handleCreateTransactionAction}
                  className="cursor-pointer py-2 rounded-lg"
                >
                  <Wallet2 className="mr-2 size-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Catat Transaksi</span>
                </DropdownMenuItem>

                <DropdownMenuSeparator />

                <DropdownMenuLabel className="px-2 py-1 text-[11px] uppercase tracking-wider text-muted-foreground">
                  Portfolio
                </DropdownMenuLabel>
                <DropdownMenuLinkItem
                  render={<Link href="/projects/create" />}
                  className="cursor-pointer py-2 rounded-lg"
                >
                  <Layers className="mr-2 size-4 text-muted-foreground" />
                  <span>Project Baru</span>
                </DropdownMenuLinkItem>
                <DropdownMenuLinkItem
                  render={<Link href="/tools/create" />}
                  className="cursor-pointer py-2 rounded-lg"
                >
                  <Cpu className="mr-2 size-4 text-muted-foreground" />
                  <span>Tool Baru</span>
                </DropdownMenuLinkItem>
                <DropdownMenuLinkItem
                  render={<Link href="/experiences/create" />}
                  className="cursor-pointer py-2 rounded-lg"
                >
                  <Sparkles className="mr-2 size-4 text-muted-foreground" />
                  <span>Experience Baru</span>
                </DropdownMenuLinkItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Search Pill Button (⌘K) */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Cari tugas, catatan, halaman"
              className="inline-flex size-9 sm:size-10 lg:h-10 lg:w-44 xl:w-60 items-center justify-center lg:justify-between gap-2.5 rounded-full border border-border bg-background/80 hover:bg-muted/60 lg:px-3.5 text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer shrink-0 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="flex items-center gap-2 min-w-0">
                <Search className="size-4 shrink-0" aria-hidden="true" />
                <span className="hidden lg:inline truncate">
                  Cari tugas, project, halaman...
                </span>
              </span>
            </button>

            {/* Notification Bell (Tenggat Tugas Real) */}
            <Popover>
              <PopoverTrigger
                aria-label="Notifikasi tenggat tugas"
                className="relative inline-flex size-9 sm:size-10 items-center justify-center rounded-full text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer shrink-0 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Bell className="size-4.5" aria-hidden="true" />
                {urgentTasks.length > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 flex min-w-[18px] h-[18px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white leading-none border-2 border-card">
                    {urgentTasks.length > 99 ? "99+" : urgentTasks.length}
                  </span>
                )}
              </PopoverTrigger>

              <PopoverContent
                align="end"
                sideOffset={8}
                className="w-80 rounded-2xl border border-border/80 bg-popover p-0 shadow-lg"
              >
                <div className="flex items-center justify-between border-b border-border/70 px-4 py-3">
                  <span className="text-xs font-bold text-foreground">
                    Pengingat Tenggat
                  </span>
                  <span className="text-[11px] font-medium text-muted-foreground">
                    {urgentTasks.length > 0
                      ? `${urgentTasks.length} perlu perhatian`
                      : "Semua terkendali"}
                  </span>
                </div>

                <div className="max-h-72 overflow-y-auto divide-y divide-border/50">
                  {urgentTasks.length === 0 ? (
                    <div className="flex flex-col items-center justify-center gap-1.5 px-4 py-8 text-center">
                      <CheckCircle2
                        className="size-7 text-emerald-600 dark:text-[#A3BE8C]"
                        aria-hidden="true"
                      />
                      <p className="text-xs font-medium text-foreground">
                        Tidak ada tenggat mendesak
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        Tugas terlambat atau jatuh tempo dalam 3 hari akan muncul di sini.
                      </p>
                    </div>
                  ) : (
                    urgentTasks.slice(0, 6).map(task => {
                      const dueTime = task.due_date
                        ? new Date(task.due_date).getTime()
                        : 0;
                      const isOverdue =
                        referenceNow > 0 && dueTime > 0 && dueTime < referenceNow;
                      return (
                        <Link
                          key={task.id}
                          href="/tasks"
                          className="flex items-start justify-between gap-3 px-4 py-3 hover:bg-muted/50 transition-colors"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-foreground">
                              {task.title}
                            </p>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                              {task.category}
                            </p>
                          </div>
                          <span
                            className={cn(
                              "shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold",
                              isOverdue
                                ? "bg-rose-500/10 text-rose-600 dark:text-[#BF616A]"
                                : "bg-amber-500/10 text-amber-700 dark:text-[#EBCB8B]"
                            )}
                          >
                            {isOverdue
                              ? "Terlambat"
                              : task.due_date
                                ? new Date(task.due_date).toLocaleDateString("id-ID", {
                                    day: "numeric",
                                    month: "short",
                                  })
                                : "Segera"}
                          </span>
                        </Link>
                      );
                    })
                  )}
                </div>

                <div className="border-t border-border/70 p-2">
                  <Link
                    href="/tasks"
                    className="flex w-full items-center justify-center rounded-xl py-2 text-xs font-semibold text-primary hover:bg-muted transition-colors"
                  >
                    Buka Halaman Tugas
                  </Link>
                </div>
              </PopoverContent>
            </Popover>

            {/* Theme Toggle (Light / Dark) */}
            <ThemeToggle className="size-9 sm:size-10 rounded-full" />

            {/* User Profile Trigger */}
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger
                className="inline-flex items-center gap-2.5 rounded-full p-1 xl:pr-3 hover:bg-muted/70 transition-colors cursor-pointer shrink-0 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                aria-label="Menu akun pengguna"
              >
                <div className="flex size-8 sm:size-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-primary/15 text-xs font-bold text-primary">
                  {userInfo.avatarUrl ? (
                    // Avatar OAuth eksternal dapat berasal dari domain yang tidak terdaftar di next.config
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={userInfo.avatarUrl}
                      alt={userInfo.displayName}
                      width={36}
                      height={36}
                      className="size-full object-cover"
                    />
                  ) : (
                    <span>{userInitial}</span>
                  )}
                </div>

                <div className="hidden xl:flex flex-col items-start text-left min-w-0 max-w-[140px]">
                  <span className="w-full truncate text-xs font-bold text-foreground leading-tight">
                    {userInfo.displayName}
                  </span>
                  <span className="w-full truncate text-[11px] text-muted-foreground leading-tight">
                    {userInfo.subtitle}
                  </span>
                </div>
              </DropdownMenuTrigger>

              <DropdownMenuContent
                align="end"
                sideOffset={8}
                className="w-60 rounded-xl p-1.5"
              >
                <div className="px-2.5 py-2 border-b border-border/70 mb-1">
                  <p className="truncate text-xs font-bold text-foreground">
                    {userInfo.displayName}
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {userInfo.subtitle}
                  </p>
                </div>

                <DropdownMenuLinkItem
                  render={<Link href="/settings" />}
                  className="cursor-pointer py-2 rounded-lg"
                >
                  <SlidersHorizontal className="mr-2 size-4 text-muted-foreground" />
                  <span>Pengaturan</span>
                </DropdownMenuLinkItem>
                <DropdownMenuLinkItem
                  render={<Link href="/email" />}
                  className="cursor-pointer py-2 rounded-lg"
                >
                  <Mail className="mr-2 size-4 text-muted-foreground" />
                  <span>Integrasi Email</span>
                </DropdownMenuLinkItem>

                <DropdownMenuSeparator />

                <DropdownMenuItem
                  onClick={handleLogout}
                  variant="destructive"
                  className="cursor-pointer py-2 rounded-lg"
                >
                  <LogOut className="mr-2 size-4" />
                  <span>Keluar</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Modals Global yang dipicu dari Topbar */}
        <TopbarCommandSearch
          open={searchOpen}
          onOpenChange={setSearchOpen}
          onOpenNewTask={() => setTaskModalOpen(true)}
        />
        <TaskModal
          open={taskModalOpen}
          onOpenChange={setTaskModalOpen}
          onSuccess={() => {
            void fetchPendingTasks();
          }}
        />
      </header>
    </TooltipProvider>
  );
}
