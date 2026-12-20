"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  Briefcase,
  Calendar,
  CheckSquare,
  Cpu,
  FilePlus,
  FileText,
  Home,
  Layers,
  Loader2,
  Mail,
  Moon,
  Plus,
  Search,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Wallet2,
  X,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { getTasks } from "@/lib/services/task-service";
import { getNotes } from "@/lib/services/note-service";
import type { Task } from "@/types/task";
import type { Note } from "@/types/note";
import { cn } from "@/lib/utils";

interface TopbarCommandSearchProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOpenNewTask: () => void;
}

interface SearchItem {
  id: string;
  group: "Halaman" | "Tugas Aktif" | "Catatan" | "Aksi Cepat";
  title: string;
  subtitle?: string;
  icon: React.ElementType;
  keywords?: string;
  action: () => void;
}

export function TopbarCommandSearch({
  open,
  onOpenChange,
  onOpenNewTask,
}: TopbarCommandSearchProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();

  const [query, setQuery] = useState("");
  const [tasks, setTasks] = useState<Task[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const inputRef = useRef<HTMLInputElement>(null);

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (!nextOpen) {
        setQuery("");
        setSelectedIndex(0);
      }
      onOpenChange(nextOpen);
    },
    [onOpenChange]
  );

  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    const focusTimer = setTimeout(() => {
      inputRef.current?.focus();
    }, 50);

    const loadTimer = setTimeout(() => {
      if (!cancelled) setLoading(true);
    }, 0);

    Promise.allSettled([getTasks({ is_completed: false }), getNotes()])
      .then(([tasksResult, notesResult]) => {
        if (cancelled) return;
        if (tasksResult.status === "fulfilled") {
          setTasks(tasksResult.value);
        }
        if (notesResult.status === "fulfilled") {
          setNotes(notesResult.value);
        }
      })
      .finally(() => {
        clearTimeout(loadTimer);
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
      clearTimeout(focusTimer);
      clearTimeout(loadTimer);
    };
  }, [open]);

  const items = useMemo<SearchItem[]>(() => {
    const navigateTo = (url: string) => {
      handleOpenChange(false);
      router.push(url);
    };

    const pageItems: SearchItem[] = [
      {
        id: "page-dashboard",
        group: "Halaman",
        title: "Beranda (Dashboard)",
        subtitle: "Ringkasan utama workspace",
        icon: Home,
        keywords: "dashboard beranda home utama",
        action: () => navigateTo("/dashboard"),
      },
      {
        id: "page-tasks",
        group: "Halaman",
        title: "Tugas & Jadwal",
        subtitle: "Daftar tugas, kalender, dan Google Calendar",
        icon: Calendar,
        keywords: "tasks tugas agenda jadwal calendar",
        action: () => navigateTo("/tasks"),
      },
      {
        id: "page-notes",
        group: "Halaman",
        title: "Catatan & Dokumen",
        subtitle: "Google Drive explorer dan editor dokumen",
        icon: FileText,
        keywords: "notes catatan dokumen drive docs",
        action: () => navigateTo("/notes"),
      },
      {
        id: "page-transactions",
        group: "Halaman",
        title: "Keuangan & Transaksi",
        subtitle: "Pemasukan, pengeluaran, dan sinkronisasi Gmail",
        icon: Wallet2,
        keywords: "transactions transaksi keuangan uang",
        action: () => navigateTo("/transactions"),
      },
      {
        id: "page-portfolio",
        group: "Halaman",
        title: "Portfolio (Semua)",
        subtitle: "Pusat pengelolaan projects, tools, dan experiences",
        icon: Briefcase,
        keywords: "portfolio ringkasan hub projects tools experiences",
        action: () => navigateTo("/portfolio"),
      },
      {
        id: "page-projects",
        group: "Halaman",
        title: "Projects (Portfolio)",
        subtitle: "Daftar project dan detail tautan",
        icon: Layers,
        keywords: "projects proyek portfolio",
        action: () => navigateTo("/projects"),
      },
      {
        id: "page-tools",
        group: "Halaman",
        title: "Tools & Tech (Portfolio)",
        subtitle: "Daftar teknologi dan ikon SVG",
        icon: Cpu,
        keywords: "tools tech stack teknologi portfolio",
        action: () => navigateTo("/tools"),
      },
      {
        id: "page-experiences",
        group: "Halaman",
        title: "Experiences (Portfolio)",
        subtitle: "Riwayat pengalaman kerja dan organisasi",
        icon: Briefcase,
        keywords: "experiences pengalaman kerja magang portfolio",
        action: () => navigateTo("/experiences"),
      },
      {
        id: "page-settings",
        group: "Halaman",
        title: "Pengaturan",
        subtitle: "Integrasi Google, tema, dan akun",
        icon: SlidersHorizontal,
        keywords: "settings pengaturan tema akun google",
        action: () => navigateTo("/settings"),
      },
      {
        id: "page-email",
        group: "Halaman",
        title: "Integrasi Email",
        subtitle: "Koneksi Gmail untuk sinkronisasi transaksi",
        icon: Mail,
        keywords: "email gmail integrasi",
        action: () => navigateTo("/email"),
      },
    ];

    const quickActionItems: SearchItem[] = [
      {
        id: "action-new-task",
        group: "Aksi Cepat",
        title: "Buat Tugas Baru",
        subtitle: "Tambah tugas atau jadwal tenggat baru",
        icon: Plus,
        keywords: "buat tambah tugas baru create task",
        action: () => {
          handleOpenChange(false);
          onOpenNewTask();
        },
      },
      {
        id: "action-new-note",
        group: "Aksi Cepat",
        title: "Buat Catatan / Dokumen Baru",
        subtitle: "Buka halaman editor dokumen kosong",
        icon: FilePlus,
        keywords: "buat tambah catatan dokumen baru create note",
        action: () => {
          handleOpenChange(false);
          if (pathname.startsWith("/notes")) {
            window.dispatchEvent(new CustomEvent("nabatu:create-note"));
          } else {
            router.push("/notes?new=1");
          }
        },
      },
      {
        id: "action-toggle-theme",
        group: "Aksi Cepat",
        title: resolvedTheme === "dark" ? "Aktifkan Mode Terang" : "Aktifkan Mode Gelap",
        subtitle: "Ganti tampilan warna Light Mode / Dark Mode",
        icon: resolvedTheme === "dark" ? Sun : Moon,
        keywords: "theme tema light dark mode gelap terang",
        action: () => {
          setTheme(resolvedTheme === "dark" ? "light" : "dark");
          handleOpenChange(false);
        },
      },
    ];

    const normalizedQuery = query.trim().toLowerCase();

    const filteredPages = pageItems.filter((item) => {
      if (!normalizedQuery) return true;
      const haystack = `${item.title} ${item.subtitle || ""} ${item.keywords || ""}`.toLowerCase();
      return haystack.includes(normalizedQuery);
    });

    const filteredActions = quickActionItems.filter((item) => {
      if (!normalizedQuery) return true;
      const haystack = `${item.title} ${item.subtitle || ""} ${item.keywords || ""}`.toLowerCase();
      return haystack.includes(normalizedQuery);
    });

    const filteredTasks: SearchItem[] = tasks
      .filter((task) => {
        if (!normalizedQuery) return false;
        return (
          task.title.toLowerCase().includes(normalizedQuery) ||
          task.category.toLowerCase().includes(normalizedQuery) ||
          (task.description?.toLowerCase().includes(normalizedQuery) ?? false)
        );
      })
      .slice(0, 5)
      .map((task) => ({
        id: `task-${task.id}`,
        group: "Tugas Aktif",
        title: task.title,
        subtitle: `${task.category}${task.due_date ? ` (${new Date(task.due_date).toLocaleDateString("id-ID", { day: "numeric", month: "short" })})` : ""}`,
        icon: CheckSquare,
        action: () => navigateTo("/tasks"),
      }));

    const filteredNotes: SearchItem[] = notes
      .filter((note) => {
        if (!normalizedQuery) return false;
        return (
          note.title.toLowerCase().includes(normalizedQuery) ||
          note.category.toLowerCase().includes(normalizedQuery) ||
          note.content.toLowerCase().includes(normalizedQuery)
        );
      })
      .slice(0, 5)
      .map((note) => ({
        id: `note-${note.id}`,
        group: "Catatan",
        title: note.title || "Dokumen Tanpa Judul",
        subtitle: `Folder ${note.category}`,
        icon: Sparkles,
        action: () => {
          handleOpenChange(false);
          if (pathname.startsWith("/notes")) {
            window.dispatchEvent(new CustomEvent("nabatu:open-note", { detail: { id: note.id } }));
          } else {
            router.push(`/notes?noteId=${encodeURIComponent(note.id)}`);
          }
        },
      }));

    return [...filteredActions, ...filteredTasks, ...filteredNotes, ...filteredPages];
  }, [
    handleOpenChange,
    notes,
    onOpenNewTask,
    pathname,
    query,
    resolvedTheme,
    router,
    setTheme,
    tasks,
  ]);

  const safeSelectedIndex =
    items.length === 0 ? 0 : Math.min(selectedIndex, items.length - 1);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (items.length > 0 ? (prev + 1) % items.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => (items.length > 0 ? (prev - 1 + items.length) % items.length : 0));
    } else if (e.key === "Enter" && items[safeSelectedIndex]) {
      e.preventDefault();
      items[safeSelectedIndex].action();
    }
  };

  const groups = useMemo(() => {
    const map = new Map<SearchItem["group"], SearchItem[]>();
    for (const item of items) {
      const existing = map.get(item.group) ?? [];
      existing.push(item);
      map.set(item.group, existing);
    }
    return Array.from(map.entries());
  }, [items]);

  let flatCursor = -1;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="max-w-xl p-0 gap-0 border border-border/80 bg-popover text-popover-foreground shadow-2xl"
      >
        <DialogTitle className="sr-only">Pencarian Cepat Nabatu</DialogTitle>

        {/* Search Input Header */}
        <div className="flex items-center gap-3 border-b border-border px-4 py-3.5">
          <Search className="size-4.5 shrink-0 text-muted-foreground" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Cari tugas, catatan, project, atau halaman..."
            className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none"
            aria-label="Kata kunci pencarian"
          />
          {loading && <Loader2 className="size-4 animate-spin text-muted-foreground shrink-0" />}
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSelectedIndex(0);
              }}
              className="rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
              aria-label="Hapus kata kunci"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          )}
          <kbd className="hidden sm:inline-flex rounded-md border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground">
            ESC
          </kbd>
        </div>

        {/* Search Results Body */}
        <div className="max-h-[380px] overflow-y-auto p-2 space-y-3">
          {items.length === 0 ? (
            <div className="py-10 text-center space-y-1">
              <p className="text-sm font-medium text-foreground">
                Tidak ada hasil untuk &quot;{query}&quot;
              </p>
              <p className="text-xs text-muted-foreground">
                Coba kata kunci lain seperti tugas, catatan, proyek, atau pengaturan.
              </p>
            </div>
          ) : (
            groups.map(([groupName, groupItems]) => (
              <div key={groupName} className="space-y-1">
                <p className="px-2.5 pt-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {groupName}
                </p>
                <div className="space-y-0.5">
                  {groupItems.map((item) => {
                    flatCursor += 1;
                    const idx = flatCursor;
                    const Icon = item.icon;
                    const isFocused = idx === safeSelectedIndex;

                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={item.action}
                        onMouseEnter={() => setSelectedIndex(idx)}
                        className={cn(
                          "flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors cursor-pointer",
                          isFocused
                            ? "bg-muted text-foreground"
                            : "text-foreground/85 hover:bg-muted/60"
                        )}
                      >
                        <span
                          className={cn(
                            "flex size-8 shrink-0 items-center justify-center rounded-lg border border-border/70",
                            isFocused
                              ? "bg-background text-primary"
                              : "bg-background/60 text-muted-foreground"
                          )}
                        >
                          <Icon className="size-4" aria-hidden="true" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-xs sm:text-sm font-medium text-foreground">
                            {item.title}
                          </span>
                          {item.subtitle && (
                            <span className="block truncate text-[11px] text-muted-foreground">
                              {item.subtitle}
                            </span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Keyboard Hint Footer */}
        <div className="flex items-center justify-between border-t border-border/70 bg-muted/30 px-4 py-2 text-[11px] text-muted-foreground">
          <span>Gunakan panah atas/bawah dan Enter untuk memilih</span>
          <span className="hidden sm:inline font-mono">⌘K</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
