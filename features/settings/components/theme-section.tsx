"use client";

import { Check, Laptop, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export function ThemeSection() {
  const { theme, setTheme } = useTheme();

  return (
    <section className="overflow-hidden rounded-2xl border border-border/60 bg-card/60">
      <div className="p-5 sm:p-6 space-y-1">
        <h2 className="text-sm font-semibold tracking-tight text-foreground">
          Tema Aplikasi
        </h2>
        <p className="text-xs text-muted-foreground">
          Pilih tampilan yang paling nyaman untuk ruang kerja Anda.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 border-t border-border/50 p-5 sm:p-6">
        {[
          {
            id: "light",
            label: "Terang",
            icon: Sun,
            desc: "Cerah dan kontras tinggi",
          },
          {
            id: "dark",
            label: "Gelap",
            icon: Moon,
            desc: "Tema Nord nyaman di mata",
          },
          {
            id: "system",
            label: "Sistem",
            icon: Laptop,
            desc: "Mengikuti pengaturan OS",
          },
        ].map(item => {
          const Icon = item.icon;
          const isCurrent = theme === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTheme(item.id);
                toast.success(`Tema diubah ke mode ${item.label}`);
              }}
              className={cn(
                "group flex flex-col items-start rounded-2xl border p-4 text-left transition-all duration-200 cursor-pointer",
                isCurrent
                  ? "border-foreground/80 bg-muted/50 dark:border-primary dark:bg-primary/5"
                  : "border-border/60 bg-transparent hover:border-border hover:bg-muted/30"
              )}
            >
              <div className="mb-3 flex w-full items-center justify-between">
                <div
                  className={cn(
                    "flex size-9 items-center justify-center rounded-full border transition-colors",
                    isCurrent
                      ? "border-foreground/20 bg-foreground text-background dark:bg-primary dark:text-primary-foreground"
                      : "border-border/60 bg-muted/40 text-muted-foreground group-hover:text-foreground"
                  )}
                >
                  <Icon className="size-4" />
                </div>
                {isCurrent && (
                  <span className="flex size-5 items-center justify-center rounded-full bg-foreground text-background dark:bg-primary dark:text-primary-foreground">
                    <Check className="size-3" />
                  </span>
                )}
              </div>
              <p className="text-sm font-medium text-foreground">{item.label}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{item.desc}</p>
            </button>
          );
        })}
      </div>
    </section>
  );
}
