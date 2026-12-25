"use client";

import { useState } from "react";
import { SmilePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { NoteIcon } from "./note-icon";

const ICONS = [
  ..."📄📝📋📚📖🎓💼🏢🛠️💻🧪📊📈💰🧾📅✅🎯💡🔖📌🗂️🔒🔑🏠🍳🏃🎵🎬✈️🌱❤️".matchAll(
    /\p{Extended_Pictographic}\uFE0F?/gu
  ),
].map(match => match[0]);

interface NoteIconPickerProps {
  icon: string | null;
  disabled: boolean;
  onChange: (icon: string | null) => void;
}

export function NoteIconPicker({ icon, disabled, onChange }: NoteIconPickerProps) {
  const [open, setOpen] = useState(false);
  const pick = (next: string | null) => {
    setOpen(false);
    onChange(next);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        disabled={disabled}
        aria-label={icon ? "Ganti ikon" : "Tambah ikon"}
        className="inline-flex min-h-11 min-w-11 items-center gap-2 rounded-lg text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none"
      >
        {icon ? (
          <NoteIcon icon={icon} className="size-11 text-4xl" />
        ) : (
          <>
            <SmilePlus className="size-4" aria-hidden="true" />
            Tambah ikon
          </>
        )}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72 gap-2 rounded-xl p-2">
        <div className="grid grid-cols-6">
          {ICONS.map(item => (
            <button
              key={item}
              type="button"
              aria-label={`Pakai ikon ${item}`}
              onClick={() => pick(item)}
              className="flex h-11 items-center justify-center rounded-lg text-xl hover:bg-muted focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              {item}
            </button>
          ))}
        </div>
        {icon && (
          <Button variant="ghost" onClick={() => pick(null)} className="h-11 sm:h-9">
            Hapus ikon
          </Button>
        )}
      </PopoverContent>
    </Popover>
  );
}
