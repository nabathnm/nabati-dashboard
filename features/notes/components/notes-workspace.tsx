"use client";

import { useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { PanelLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useNoteTree } from "../hooks/use-notes";
import { NoteSidebar } from "./note-sidebar";

export function NotesWorkspace({ children }: { children: ReactNode }) {
  const activeId = usePathname().split("/")[2];
  const { tree } = useNoteTree();
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [toggled, setToggled] = useState<ReadonlyMap<string, boolean>>(new Map());

  // Induk halaman aktif terbuka otomatis, kecuali pengguna menutupnya.
  const expanded = new Set(
    activeId ? tree.ancestorsOf(activeId).map(note => note.id) : []
  );
  for (const [id, open] of toggled) {
    if (open) expanded.add(id);
    else expanded.delete(id);
  }

  const handleToggle = (id: string, open: boolean) =>
    setToggled(prev => new Map(prev).set(id, open));

  const sidebarProps = { activeId, expanded, onToggle: handleToggle };

  return (
    <div className="md:grid md:grid-cols-[15rem_minmax(0,1fr)] md:gap-6 lg:grid-cols-[17rem_minmax(0,1fr)]">
      <aside className="sticky top-20 hidden h-[calc(100dvh-6.5rem)] md:block">
        <NoteSidebar {...sidebarProps} />
      </aside>
      <div className="min-w-0">
        <Button
          variant="outline"
          onClick={() => setIsSheetOpen(true)}
          className="mb-3 h-11 bg-card md:hidden"
        >
          <PanelLeft aria-hidden="true" />
          Daftar halaman
        </Button>
        {children}
      </div>
      <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
        <SheetContent side="left" className="w-[88%] gap-0 md:hidden">
          <SheetHeader>
            <SheetTitle>Catatan</SheetTitle>
          </SheetHeader>
          <div className="min-h-0 flex-1 px-3 pb-3">
            <NoteSidebar {...sidebarProps} onNavigate={() => setIsSheetOpen(false)} />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
