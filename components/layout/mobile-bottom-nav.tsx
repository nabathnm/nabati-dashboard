"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  FilePlus,
  LogOut,
  Menu,
  Plus,
  SlidersHorizontal,
  Wallet2,
} from "lucide-react";
import { isActivePath, MAIN_NAV, PORTFOLIO_NAV } from "@/config/navigation";
import { useQuickCreate } from "@/hooks/use-quick-create";
import { cn } from "@/lib/utils";
import { supabase } from "@/lib/supabase";
import TaskModal from "@/features/tasks/components/task-modal";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

export function MobileBottomNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { createNote, createTransaction } = useQuickCreate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);

  const handleLogout = async () => {
    setMenuOpen(false);
    await supabase.auth.signOut();
    router.push("/login");
  };

  const closeMenuThen = (action: () => void) => () => {
    setMenuOpen(false);
    action();
  };

  const isMenuRouteActive =
    isActivePath(pathname, PORTFOLIO_NAV.href) || isActivePath(pathname, "/settings");

  return (
    <>
      <nav
        aria-label="Navigasi Bawah Mobile"
        className="fixed bottom-0 inset-x-0 z-40 block md:hidden border-t border-border bg-card/95 backdrop-blur-lg shadow-lg pb-[max(env(safe-area-inset-bottom),0.35rem)]"
      >
        <div className="flex h-15 items-center justify-around px-1">
          {MAIN_NAV.map(item => {
            const isActive = isActivePath(pathname, item.href);
            const Icon = item.icon;

            return (
              <Link
                key={item.title}
                href={item.href}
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
                  onClick={closeMenuThen(createNote)}
                  className="flex min-h-[44px] flex-col items-center justify-center gap-1 rounded-2xl border border-border bg-card p-2.5 text-xs font-semibold text-foreground hover:bg-muted cursor-pointer"
                >
                  <FilePlus className="size-4 text-primary" aria-hidden="true" />
                  <span>Catatan</span>
                </button>
                <button
                  type="button"
                  onClick={closeMenuThen(createTransaction)}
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
                  href={PORTFOLIO_NAV.href}
                  onClick={() => setMenuOpen(false)}
                  className={cn(
                    "flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors cursor-pointer",
                    isActivePath(pathname, PORTFOLIO_NAV.href)
                      ? "bg-muted font-semibold text-foreground"
                      : "text-foreground/85 hover:bg-muted/60"
                  )}
                >
                  <PORTFOLIO_NAV.icon className="size-4 text-primary shrink-0" aria-hidden="true" />
                  <span>Kelola Portfolio</span>
                </Link>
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
