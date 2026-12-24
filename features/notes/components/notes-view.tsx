"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Note, NoteCategory, NoteTemplate } from "@/features/notes/types";
import {
  cleanupDuplicateNotes,
  createNote,
  deleteNote,
  duplicateNote,
  getNotes,
  NOTE_CATEGORIES,
  subscribeToNoteChanges,
  toggleArchiveNote,
  togglePinNote,
  updateNote,
} from "@/features/notes/services/note-service";
import { GoogleDocsEditor } from "@/features/notes/components/google-docs-editor";
import { DriveFolderCard } from "@/features/notes/components/drive-folder-card";
import { DriveDocumentCard } from "@/features/notes/components/drive-document-card";
import { DriveDocumentTable } from "@/features/notes/components/drive-document-table";
import {
  DriveToolbar,
  type DriveSort,
  type DriveTab,
  type DriveViewStyle,
} from "@/features/notes/components/drive-toolbar";
import { NoteTemplatesModal } from "@/features/notes/components/note-templates-modal";
import { Button } from "@/components/ui/button";
import { FileText, Plus, Search, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { APP_EVENTS } from "@/hooks/use-quick-create";

export function NotesView() {
  const [allNotes, setAllNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [referenceNow, setReferenceNow] = useState<number>(0);
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);

  // Layout mode: "drive" (Google Drive file explorer) or "docs" (Google Docs document editor)
  const [layoutMode, setLayoutMode] = useState<"drive" | "docs">("drive");

  // Drive view style: "grid" (thumbnails) or "list" (table)
  const [driveViewStyle, setDriveViewStyle] = useState<DriveViewStyle>("grid");

  // Drive Navigation Tabs: "all" (Drive Saya), "starred" (Berbintang), "recent" (Terbaru), "archived" (Arsip)
  const [activeTab, setActiveTab] = useState<DriveTab>("all");

  // Active folder / category filter
  const [activeCategory, setActiveCategory] = useState<NoteCategory | "All">("All");

  // Search query
  const [searchQuery, setSearchQuery] = useState("");

  // Sort by: "updated" or "title"
  const [sortBy, setSortBy] = useState<DriveSort>("updated");

  // Templates modal
  const [isTemplatesModalOpen, setIsTemplatesModalOpen] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const handledUrlActionRef = useRef(false);

  // Create Blank Google Doc
  const handleCreateNote = useCallback(
    async (categoryChoice?: NoteCategory) => {
      try {
        const targetCat =
          categoryChoice || (activeCategory !== "All" ? activeCategory : "Kuliah");
        const newNote = await createNote({
          title: "Dokumen Tanpa Judul",
          content: "",
          category: targetCat,
          icon: "📄",
        });
        setSelectedNote(newNote);
        setLayoutMode("docs");
        toast.success("Dokumen baru dibuat!");
      } catch {
        toast.error("Gagal membuat dokumen");
      }
    },
    [activeCategory]
  );

  // Keyboard shortcut: Cmd+F or Ctrl+F focuses search input
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "f") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Listen to quick-create and command-search events when already on /notes
  useEffect(() => {
    const onCreateNoteEvent = () => {
      void handleCreateNote();
    };
    const onOpenNoteEvent = (event: Event) => {
      const customEvent = event as CustomEvent<{ id?: string }>;
      const targetId = customEvent.detail?.id;
      if (!targetId) return;
      const found = allNotes.find(n => n.id === targetId);
      if (found) {
        setSelectedNote(found);
        setLayoutMode("docs");
      }
    };

    window.addEventListener(APP_EVENTS.createNote, onCreateNoteEvent);
    window.addEventListener(APP_EVENTS.openNote, onOpenNoteEvent);
    return () => {
      window.removeEventListener(APP_EVENTS.createNote, onCreateNoteEvent);
      window.removeEventListener(APP_EVENTS.openNote, onOpenNoteEvent);
    };
  }, [allNotes, handleCreateNote]);

  // Handle ?new=1 or ?noteId=... deep link from topbar
  useEffect(() => {
    if (loading || handledUrlActionRef.current) return;
    const params = new URLSearchParams(window.location.search);
    const shouldCreate = params.get("new") === "1";
    const noteIdParam = params.get("noteId");

    if (!shouldCreate && !noteIdParam) return;

    if (shouldCreate) {
      const timer = setTimeout(() => {
        handledUrlActionRef.current = true;
        window.history.replaceState({}, "", window.location.pathname);
        void handleCreateNote();
      }, 0);
      return () => clearTimeout(timer);
    }

    if (noteIdParam) {
      const found = allNotes.find(n => n.id === noteIdParam);
      if (found) {
        const timer = setTimeout(() => {
          handledUrlActionRef.current = true;
          window.history.replaceState({}, "", window.location.pathname);
          setSelectedNote(found);
          setLayoutMode("docs");
        }, 0);
        return () => clearTimeout(timer);
      }
    }
  }, [loading, allNotes, handleCreateNote]);

  const fetchNotes = useCallback(
    () => getNotes({ is_archived: activeTab === "archived" ? true : undefined }),
    [activeTab]
  );

  const applyNotes = useCallback((data: Note[]) => {
    setAllNotes(data);
    setReferenceNow(Date.now());
    setSelectedNote(prev => data.find(note => note.id === prev?.id) ?? data[0] ?? null);
  }, []);

  const handleLoadError = useCallback((err: unknown) => {
    console.error(err);
    toast.error("Gagal memuat catatan");
  }, []);

  const loadNotes = useCallback(
    () =>
      fetchNotes()
        .then(applyNotes)
        .catch(handleLoadError)
        .finally(() => setLoading(false)),
    [applyNotes, fetchNotes, handleLoadError]
  );

  useEffect(() => {
    let cancelled = false;

    fetchNotes()
      .then(data => {
        if (!cancelled) applyNotes(data);
      })
      .catch(err => {
        if (!cancelled) handleLoadError(err);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    const unsubscribe = subscribeToNoteChanges(() => {
      void loadNotes();
    });
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [applyNotes, fetchNotes, handleLoadError, loadNotes]);

  // Filtered and sorted notes
  const filteredNotes = useMemo(() => {
    let list = allNotes.filter(note => {
      // 1. Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const titleMatch = note.title.toLowerCase().includes(q);
        const contentMatch = note.content.toLowerCase().includes(q);
        const catMatch = note.category.toLowerCase().includes(q);
        if (!titleMatch && !contentMatch && !catMatch) return false;
      }

      // 2. Active Tab Filter
      if (activeTab === "starred" && !note.is_pinned) return false;
      if (activeTab === "archived" && !note.is_archived) return false;
      if (activeTab !== "archived" && note.is_archived) return false;
      if (activeTab === "recent" && referenceNow > 0) {
        const updatedTime = new Date(note.updated_at).getTime();
        const diffDays = (referenceNow - updatedTime) / (1000 * 60 * 60 * 24);
        if (diffDays > 7) return false;
      }

      // 3. Category / Folder Filter
      if (activeCategory !== "All" && note.category !== activeCategory) return false;

      return true;
    });

    // Sorting
    list = [...list].sort((a, b) => {
      if (sortBy === "title") {
        return a.title.localeCompare(b.title);
      }
      return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
    });

    return list;
  }, [allNotes, searchQuery, activeTab, activeCategory, sortBy, referenceNow]);

  // Category counts
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    NOTE_CATEGORIES.forEach(cat => {
      counts[cat] = allNotes.filter(n => n.category === cat && !n.is_archived).length;
    });
    return counts;
  }, [allNotes]);

  // Create Note from Template
  const handleSelectTemplate = async (template: NoteTemplate | null) => {
    try {
      if (!template) {
        handleCreateNote();
        return;
      }
      const newNote = await createNote({
        title: template.title,
        content: template.content,
        icon: "📄",
        category: template.category,
        cover_image: template.cover_image,
        tags: template.tags,
      });
      setSelectedNote(newNote);
      setLayoutMode("docs");
      toast.success(`Dokumen dari template "${template.title}" dibuat!`);
    } catch {
      toast.error("Gagal menerapkan template");
    }
  };

  // Update Note
  const handleUpdateNote = async (id: string, updates: Partial<Note>) => {
    try {
      const updated = await updateNote(id, updates);
      if (selectedNote?.id === id) {
        setSelectedNote(updated);
      }
    } catch {
      toast.error("Gagal memperbarui dokumen");
    }
  };

  // Delete Note
  const handleDeleteNote = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!confirm("Apakah Anda yakin ingin menghapus dokumen ini ke sampah?")) return;

    try {
      await deleteNote(id);
      if (selectedNote?.id === id) {
        const remaining = allNotes.filter(n => n.id !== id);
        setSelectedNote(remaining[0] || null);
        if (layoutMode === "docs") {
          setLayoutMode("drive");
        }
      }
      toast.success("Dokumen berhasil dihapus ke sampah");
    } catch {
      toast.error("Gagal menghapus dokumen");
    }
  };

  // Toggle Pin / Star
  const handleTogglePin = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      const updated = await togglePinNote(id);
      if (selectedNote?.id === id) setSelectedNote(updated);
      toast.success(
        updated.is_pinned
          ? "Dokumen ditambahkan ke Berbintang ⭐"
          : "Bintang dihapus dari dokumen"
      );
    } catch {
      toast.error("Gagal mengubah status bintang");
    }
  };

  // Duplicate Note
  const handleDuplicate = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      const dup = await duplicateNote(id);
      setSelectedNote(dup);
      setLayoutMode("docs");
      toast.success("Salinan dokumen berhasil dibuat!");
    } catch {
      toast.error("Gagal menyalin dokumen");
    }
  };

  // Toggle Archive
  const handleToggleArchive = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      const updated = await toggleArchiveNote(id);
      if (selectedNote?.id === id) setSelectedNote(null);
      toast.success(
        updated.is_archived
          ? "Dokumen dipindahkan ke arsip"
          : "Dokumen dikembalikan dari arsip"
      );
    } catch {
      toast.error("Gagal mengubah arsip");
    }
  };

  // Cleanup Duplicate Notes
  const [isCleaning, setIsCleaning] = useState(false);
  const handleCleanupDuplicates = async () => {
    setIsCleaning(true);
    try {
      const count = await cleanupDuplicateNotes();
      if (count > 0) {
        toast.success(`Berhasil membersihkan ${count} dokumen duplikat!`);
        await loadNotes();
      } else {
        toast.info("Tidak ada dokumen duplikat yang ditemukan.");
      }
    } catch {
      toast.error("Gagal membersihkan duplikat");
    } finally {
      setIsCleaning(false);
    }
  };

  // If currently in Google Docs Document Editor Mode:
  if (layoutMode === "docs" && selectedNote) {
    return (
      <div className="h-[calc(100dvh-11.5rem)] md:h-[calc(100dvh-7.5rem)] w-full rounded-2xl overflow-hidden border border-border/70 shadow-xs">
        <GoogleDocsEditor
          note={selectedNote}
          onUpdateNote={handleUpdateNote}
          onDeleteNote={handleDeleteNote}
          onTogglePin={handleTogglePin}
          onDuplicateNote={handleDuplicate}
          onBackToDrive={() => setLayoutMode("drive")}
        />
      </div>
    );
  }

  // Google Drive File Explorer Mode:
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {/* Drive Search Box */}
        <div className="relative w-full max-w-lg">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
          <input
            ref={searchInputRef}
            type="text"
            placeholder="Telusuri di Drive (nama dokumen atau isi)..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="h-11 w-full rounded-full border border-border/70 bg-card/85 pl-10 pr-20 text-xs text-foreground placeholder:text-muted-foreground shadow-xs focus:border-blue-500 focus:bg-card focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 transition-all font-sans"
          />
          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="text-muted-foreground hover:text-foreground p-0.5 cursor-pointer"
              >
                <X className="size-3.5" />
              </button>
            )}
            <kbd className="rounded-md border border-border/70 bg-muted px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground shadow-2xs">
              ⌘ F
            </kbd>
          </div>
        </div>

        {/* Top Status & Summary */}
        <div className="flex items-center gap-3">
          {allNotes.length > 10 && (
            <Button
              size="sm"
              variant="outline"
              disabled={isCleaning}
              onClick={handleCleanupDuplicates}
              className="h-8 gap-1.5 rounded-xl border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20 text-xs font-mono"
              title="Bersihkan dokumen duplikat yang sama"
            >
              <Sparkles className="size-3.5" />
              <span>{isCleaning ? "Membersihkan..." : "Bersihkan Duplikat"}</span>
            </Button>
          )}

          <div className="flex items-center gap-2 rounded-xl border border-border/60 bg-card/60 px-3 py-1.5 font-mono text-xs text-muted-foreground shadow-2xs">
            <span className="size-2 rounded-full bg-blue-500" />
            <span className="font-semibold text-foreground">{allNotes.length}</span>
            <span>dokumen tersimpan</span>
          </div>
        </div>
      </div>

      <DriveToolbar
        activeTab={activeTab}
        activeCategory={activeCategory}
        sortBy={sortBy}
        viewStyle={driveViewStyle}
        onTabChange={setActiveTab}
        onCategoryChange={setActiveCategory}
        onSortChange={setSortBy}
        onViewStyleChange={setDriveViewStyle}
        onCreate={handleCreateNote}
        onOpenTemplates={() => setIsTemplatesModalOpen(true)}
      />

      {activeTab === "all" && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold font-mono tracking-wider text-muted-foreground uppercase">
              Folder
            </h2>
            {activeCategory !== "All" && (
              <button
                type="button"
                onClick={() => setActiveCategory("All")}
                className="text-xs font-mono text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
              >
                Tampilkan Semua Folder
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
            {NOTE_CATEGORIES.map(cat => (
              <DriveFolderCard
                key={cat}
                category={cat}
                count={categoryCounts[cat] || 0}
                isActive={activeCategory === cat}
                onSelect={selected => {
                  if (activeCategory === selected) {
                    setActiveCategory("All");
                  } else {
                    setActiveCategory(selected);
                  }
                }}
                onCreateInFolder={selected => handleCreateNote(selected)}
              />
            ))}
          </div>
        </section>
      )}

      <section className="space-y-3 pt-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-xs font-bold font-mono tracking-wider text-muted-foreground uppercase">
              Dokumen ({filteredNotes.length})
            </h2>
          </div>
        </div>

        {/* Empty State */}
        {filteredNotes.length === 0 ? (
          <div className="flex min-h-[300px] flex-col items-center justify-center rounded-2xl border border-dashed border-border/80 bg-muted/20 p-8 text-center">
            <div className="flex size-14 items-center justify-center rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/60 text-blue-600 mb-3 shadow-xs">
              <FileText className="size-7" />
            </div>
            <h3 className="text-sm font-bold text-foreground">
              Belum ada dokumen di sini
            </h3>
            <p className="text-xs text-muted-foreground mt-1 max-w-sm">
              Mulai membuat dokumen Google Docs baru atau gunakan template yang tersedia.
            </p>
            <div className="mt-4 flex items-center gap-2">
              <Button
                size="sm"
                onClick={() => handleCreateNote()}
                className="h-8 gap-1.5 rounded-lg bg-blue-600 text-white hover:bg-blue-700 text-xs font-mono shadow-xs"
              >
                <Plus className="size-3.5" />
                <span>Buat Dokumen Baru</span>
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setIsTemplatesModalOpen(true)}
                className="h-8 gap-1.5 rounded-lg text-xs font-mono"
              >
                <Sparkles className="size-3.5 text-amber-500" />
                <span>Pilih Template</span>
              </Button>
            </div>
          </div>
        ) : driveViewStyle === "grid" ? (
          /* Grid View (Google Drive Document Cards with Preview) */
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {filteredNotes.map(note => (
              <DriveDocumentCard
                key={note.id}
                note={note}
                onSelect={selected => {
                  setSelectedNote(selected);
                  setLayoutMode("docs");
                }}
                onTogglePin={handleTogglePin}
                onDuplicate={handleDuplicate}
                onToggleArchive={handleToggleArchive}
                onDelete={handleDeleteNote}
              />
            ))}
          </div>
        ) : (
          /* List View (Google Drive Table) */
          <DriveDocumentTable
            notes={filteredNotes}
            onSelect={selected => {
              setSelectedNote(selected);
              setLayoutMode("docs");
            }}
            onTogglePin={handleTogglePin}
            onDuplicate={handleDuplicate}
            onToggleArchive={handleToggleArchive}
            onDelete={handleDeleteNote}
          />
        )}
      </section>

      {/* Templates Modal */}
      <NoteTemplatesModal
        open={isTemplatesModalOpen}
        onOpenChange={setIsTemplatesModalOpen}
        onSelectTemplate={handleSelectTemplate}
      />
    </div>
  );
}
