"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Briefcase,
  Calendar,
  Cpu,
  FilePlus,
  Folder,
  Home,
  Layers,
  LogOut,
  Mail,
  Menu,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Wallet2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { supabase } from "@/lib/supabase";
import TaskModal from "@/components/tasks/TaskModal";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

interface NavItem {
  title: string;
  url: string;
  icon: React.ElementType;
}

const NAV_ITEMS: NavItem[] = [
  {
    title: "Beranda",
    url: "/dashboard",
    icon: Home,
  },
  {
    title: "Catatan",
    url: "/notes",
    icon: Folder,
  },
  {
    title: "Tugas",
    url: "/tasks",
    icon: Calendar,
  },
  {
    title: "Keuangan",
    url: "/transactions",
    icon: Wallet2,
  },
];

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
];

export function MobileBottomNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);

  const handleLogout = async () => {
    setMenuOpen(false);
    await supabase.auth.signOut();
    router.push("/login");
  };

  const handleCreateNote = () => {
    setMenuOpen(false);
    if (pathname.startsWith("/notes")) {
      window.dispatchEvent(new CustomEvent("nabatu:create-note"));
    } else {
      router.push("/notes?new=1");
    }
  };

  const handleCreateTransaction = () => {
    setMenuOpen(false);
    if (pathname.startsWith("/transactions")) {
      window.dispatchEvent(new CustomEvent("nabatu:create-transaction"));
    } else {
      router.push("/transactions?new=1");
    }
  };

  const isMenuRouteActive =
    pathname === "/portfolio" ||
    pathname.startsWith("/projects") ||
    pathname.startsWith("/tools") ||
    pathname.startsWith("/experiences") ||
    pathname.startsWith("/settings") ||
    pathname.startsWith("/email");

  return (
    <>
      <nav
        aria-label="Navigasi Bawah Mobile"
        className="fixed bottom-0 inset-x-0 z-40 block md:hidden border-t border-border bg-card/95 backdrop-blur-lg shadow-lg pb-[max(env(safe-area-inset-bottom),0.35rem)]"
      >
        <div className="flex h-15 items-center justify-around px-1">
          {NAV_ITEMS.map((item) => {
            const isActive =
              pathname === item.url ||
              (item.url !== "/dashboard" && pathname.startsWith(item.url));
            const Icon = item.icon;

            return (
              <Link
                key={item.title}
                href={item.url}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex flex-1 flex-col items-center justify-center py-1 min-h-[48px] rounded-xl transition-all cursor-pointer relative",
                  isActive
                    ? "text-foreground dark:text-primary font-bold"
                    : "text-muted-foreground hover:text-foreground font-medium"
                )}
              >
                <div
                  className={cn(
                    "flex size-8 items-center justify-center rounded-full transition-colors",
                    isActive &&
                      "bg-foreground text-background dark:bg-primary dark:text-primary-foreground"
                  )}
                >
                  <Icon className="size-4" aria-hidden="true" />
                </div>
                <span className="text-[10px] tracking-tight mt-0.5 leading-none">
                  {item.title}
                </span>
              </Link>
            );
          })}

          {/* Tombol Menu untuk Akses Portfolio, Buat Cepat & Pengaturan */}
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-expanded={menuOpen}
            aria-label="Buka menu lainnya"
            className={cn(
              "flex flex-1 flex-col items-center justify-center py-1 min-h-[48px] rounded-xl transition-all cursor-pointer",
              menuOpen || isMenuRouteActive
                ? "text-foreground dark:text-primary font-bold"
                : "text-muted-foreground hover:text-foreground font-medium"
            )}
          >
            <div
              className={cn(
                "flex size-8 items-center justify-center rounded-full transition-colors",
                (menuOpen || isMenuRouteActive) &&
                  "bg-foreground text-background dark:bg-primary dark:text-primary-foreground"
              )}
            >
              <Menu className="size-4" aria-hidden="true" />
            </div>
            <span className="text-[10px] tracking-tight mt-0.5 leading-none">
              Menu
            </span>
          </button>
        </div>
      </nav>

      {/* Mobile Bottom Sheet untuk Fitur Sekunder & Quick Create */}
      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto rounded-t-3xl p-5 md:hidden">
          <SheetHeader className="p-0 pb-3 text-left">
            <SheetTitle className="text-base font-bold">Menu Nabatu</SheetTitle>
            <SheetDescription className="text-xs">
              Akses cepat buat item baru, portofolio, dan pengaturan akun.
            </SheetDescription>
          </SheetHeader>

          <div className="space-y-5 pt-2">
            {/* Buat Cepat */}
            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Buat Cepat
              </p>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    window.setTimeout(() => setTaskModalOpen(true), 0);
                  }}
                  className="flex min-h-[44px] flex-col items-center justify-center gap-1 rounded-2xl bg-foreground text-background dark:bg-primary dark:text-primary-foreground p-2.5 text-xs font-semibold cursor-pointer"
                >
                  <Plus className="size-4" aria-hidden="true" />
                  <span>Tugas</span>
                </button>
                <button
                  type="button"
                  onClick={handleCreateNote}
                  className="flex min-h-[44px] flex-col items-center justify-center gap-1 rounded-2xl border border-border bg-card p-2.5 text-xs font-semibold text-foreground hover:bg-muted cursor-pointer"
                >
                  <FilePlus className="size-4 text-primary" aria-hidden="true" />
                  <span>Catatan</span>
                </button>
                <button
                  type="button"
                  onClick={handleCreateTransaction}
                  className="flex min-h-[44px] flex-col items-center justify-center gap-1 rounded-2xl border border-border bg-card p-2.5 text-xs font-semibold text-foreground hover:bg-muted cursor-pointer"
                >
                  <Wallet2 className="size-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  <span>Transaksi</span>
                </button>
              </div>
            </div>

            {/* Portfolio */}
            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Portfolio
              </p>
              <div className="grid grid-cols-1 gap-1.5">
                <Link
                  href="/portfolio"
                  onClick={() => setMenuOpen(false)}
                  className={cn(
                    "flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors cursor-pointer",
                    pathname === "/portfolio"
                      ? "bg-muted font-semibold text-foreground"
                      : "text-foreground/85 hover:bg-muted/60"
                  )}
                >
                  <Briefcase className="size-4 text-primary shrink-0" aria-hidden="true" />
                  <span>Semua Portfolio</span>
                </Link>
                {PORTFOLIO_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = pathname.startsWith(item.url);
                  return (
                    <Link
                      key={item.url}
                      href={item.url}
                      onClick={() => setMenuOpen(false)}
                      className={cn(
                        "flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors cursor-pointer",
                        active
                          ? "bg-muted font-semibold text-foreground"
                          : "text-foreground/85 hover:bg-muted/60"
                      )}
                    >
                      <Icon className="size-4 text-primary shrink-0" aria-hidden="true" />
                      <span>{item.title}</span>
                    </Link>
                  );
                })}
              </div>
            </div>

            {/* Pengaturan & Akun */}
            <div className="space-y-2 border-t border-border/70 pt-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Akun & Sistem
              </p>
              <div className="grid grid-cols-1 gap-1.5">
                <Link
                  href="/settings"
                  onClick={() => setMenuOpen(false)}
                  className={cn(
                    "flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors cursor-pointer",
                    pathname.startsWith("/settings")
                      ? "bg-muted font-semibold text-foreground"
                      : "text-foreground/85 hover:bg-muted/60"
                  )}
                >
                  <SlidersHorizontal className="size-4 text-muted-foreground shrink-0" aria-hidden="true" />
                  <span>Pengaturan</span>
                </Link>
                <Link
                  href="/email"
                  onClick={() => setMenuOpen(false)}
                  className={cn(
                    "flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors cursor-pointer",
                    pathname.startsWith("/email")
                      ? "bg-muted font-semibold text-foreground"
                      : "text-foreground/85 hover:bg-muted/60"
                  )}
                >
                  <Mail className="size-4 text-muted-foreground shrink-0" aria-hidden="true" />
                  <span>Integrasi Email</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                >
                  <LogOut className="size-4 shrink-0" aria-hidden="true" />
                  <span>Keluar</span>
                </button>
              </div>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      <TaskModal open={taskModalOpen} onOpenChange={setTaskModalOpen} />
    </>
  );
}
