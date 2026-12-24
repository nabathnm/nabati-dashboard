"use client";

import type { ElementType } from "react";
import {
  Archive,
  ChevronDown,
  ChevronRight,
  Clock,
  FileText,
  Folder,
  Grid2X2,
  LayoutTemplate,
  List as ListIcon,
  Plus,
  Star,
  X,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { NOTE_CATEGORIES } from "../services/note-service";
import type { NoteCategory } from "../types";

export type DriveTab = "all" | "starred" | "recent" | "archived";
export type DriveSort = "updated" | "title";
export type DriveViewStyle = "grid" | "list";

const DRIVE_TABS: {
  id: DriveTab;
  label: string;
  icon: ElementType;
  activeClass: string;
}[] = [
  { id: "all", label: "Semua", icon: Folder, activeClass: "bg-blue-600 text-white" },
  {
    id: "starred",
    label: "Berbintang",
    icon: Star,
    activeClass: "bg-amber-500 text-white",
  },
  {
    id: "recent",
    label: "Terbaru",
    icon: Clock,
    activeClass: "bg-primary text-primary-foreground",
  },
  {
    id: "archived",
    label: "Arsip",
    icon: Archive,
    activeClass: "bg-muted-foreground text-background",
  },
];

interface DriveToolbarProps {
  activeTab: DriveTab;
  activeCategory: NoteCategory | "All";
  sortBy: DriveSort;
  viewStyle: DriveViewStyle;
  onTabChange: (tab: DriveTab) => void;
  onCategoryChange: (category: NoteCategory | "All") => void;
  onSortChange: (sort: DriveSort) => void;
  onViewStyleChange: (style: DriveViewStyle) => void;
  onCreate: (category?: NoteCategory) => void;
  onOpenTemplates: () => void;
}

export function DriveToolbar({
  activeTab,
  activeCategory,
  sortBy,
  viewStyle,
  onTabChange,
  onCategoryChange,
  onSortChange,
  onViewStyleChange,
  onCreate,
  onOpenTemplates,
}: DriveToolbarProps) {
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between pt-1 border-t border-border/40">
      <div className="flex items-center gap-3 flex-wrap">
        {/* Prominent Google Drive "+ Baru" Dropdown Button */}
        <DropdownMenu>
          <DropdownMenuTrigger className="flex h-10 items-center gap-2 rounded-full border border-border/80 bg-card hover:bg-muted/60 text-foreground px-4 text-xs font-semibold shadow-xs hover:shadow-md transition-all cursor-pointer focus-visible:outline-hidden">
            <Plus className="size-4 text-blue-600 dark:text-blue-400 stroke-[2.5]" />
            <span>Baru</span>
            <ChevronDown className="size-3.5 text-muted-foreground ml-0.5" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-56 text-xs font-mono">
            <DropdownMenuItem onClick={() => onCreate()}>
              <FileText className="mr-2.5 size-4 text-blue-600 dark:text-blue-400" />
              <span className="font-semibold text-foreground">Dokumen Google Docs</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onOpenTemplates()}>
              <LayoutTemplate className="mr-2.5 size-4 text-amber-500" />
              <span>Dari Galeri Template</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <div className="px-2 py-1 text-[10px] font-mono text-muted-foreground">
              Buat di Folder Tertentu:
            </div>
            {NOTE_CATEGORIES.map(cat => (
              <DropdownMenuItem key={cat} onClick={() => onCreate(cat)}>
                <Folder className="mr-2 size-3.5 text-muted-foreground" />
                <span>Folder {cat}</span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Drive Breadcrumbs */}
        <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground ml-1">
          <button
            onClick={() => {
              onCategoryChange("All");
              onTabChange("all");
            }}
            className={cn(
              "hover:text-foreground transition-colors cursor-pointer",
              activeCategory === "All" && activeTab === "all"
                ? "text-foreground font-bold"
                : "text-muted-foreground"
            )}
          >
            Drive Saya
          </button>
          {activeCategory !== "All" && (
            <>
              <ChevronRight className="size-3.5 text-muted-foreground/60" />
              <span className="text-foreground font-bold">{activeCategory}</span>
              <button
                type="button"
                onClick={() => onCategoryChange("All")}
                className="ml-1 rounded-full p-0.5 hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
                title="Tampilkan semua folder"
              >
                <X className="size-3" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Right Controls: Tabs + Sort + View Switcher */}
      <div className="flex flex-wrap items-center gap-2">
        {/* Navigation Tabs (Drive Saya, Berbintang, Terbaru, Arsip) */}
        <div className="flex items-center rounded-xl border border-border/70 bg-card p-0.5 shadow-2xs">
          {DRIVE_TABS.map(({ id, label, icon: Icon, activeClass }) => (
            <button
              key={id}
              type="button"
              aria-pressed={activeTab === id}
              onClick={() => {
                onTabChange(id);
                if (id === "all") onCategoryChange("All");
              }}
              className={cn(
                "flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-xs font-mono transition-all cursor-pointer",
                activeTab === id
                  ? cn(activeClass, "font-semibold shadow-2xs")
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className="size-3" aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* Sort Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger className="flex h-8 items-center gap-1.5 rounded-xl border border-border/70 bg-card px-3 text-xs font-mono text-muted-foreground shadow-2xs hover:text-foreground hover:bg-muted/60 transition-all focus-visible:outline-hidden">
            <span>Urutan: {sortBy === "updated" ? "Terakhir Diubah" : "Nama (A-Z)"}</span>
            <ChevronDown className="size-3" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-40 text-xs font-mono">
            <DropdownMenuItem onClick={() => onSortChange("updated")}>
              Terakhir Diubah
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onSortChange("title")}>
              Nama Dokumen (A-Z)
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* View Mode Toggle: Grid vs List (Table) */}
        <div className="flex items-center rounded-xl border border-border/70 bg-card p-0.5 shadow-2xs">
          <button
            type="button"
            onClick={() => onViewStyleChange("grid")}
            className={cn(
              "flex size-7 items-center justify-center rounded-lg transition-all cursor-pointer",
              viewStyle === "grid"
                ? "bg-primary text-primary-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            )}
            title="Tampilan Grid (Kotak)"
          >
            <Grid2X2 className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onViewStyleChange("list")}
            className={cn(
              "flex size-7 items-center justify-center rounded-lg transition-all cursor-pointer",
              viewStyle === "list"
                ? "bg-primary text-primary-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            )}
            title="Tampilan Daftar (Tabel)"
          >
            <ListIcon className="size-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
