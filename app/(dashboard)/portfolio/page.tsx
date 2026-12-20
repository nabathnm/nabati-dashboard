"use client";

import Link from "next/link";
import { ArrowRight, Cpu, Layers, Plus, Sparkles } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";

const PORTFOLIO_SECTIONS = [
  {
    title: "Projects",
    description:
      "Kelola daftar proyek unggulan, ringkasan fitur utama, stack teknologi, serta tautan demo dan GitHub.",
    href: "/projects",
    createHref: "/projects/create",
    createLabel: "Tambah Project",
    icon: Layers,
    accentClassName:
      "bg-sky-500/10 text-sky-700 dark:bg-[#88C0D0]/15 dark:text-[#88C0D0]",
  },
  {
    title: "Tools & Tech",
    description:
      "Atur inventaris tools, bahasa pemrograman, framework, dan ikon SVG berdasarkan kategori.",
    href: "/tools",
    createHref: "/tools/create",
    createLabel: "Tambah Tool",
    icon: Cpu,
    accentClassName:
      "bg-emerald-500/10 text-emerald-700 dark:bg-[#A3BE8C]/15 dark:text-[#A3BE8C]",
  },
  {
    title: "Experiences",
    description:
      "Catat riwayat pengalaman kerja dan organisasi lengkap dengan peran, periode waktu, dan daftar tugas.",
    href: "/experiences",
    createHref: "/experiences/create",
    createLabel: "Tambah Experience",
    icon: Sparkles,
    accentClassName:
      "bg-amber-500/10 text-amber-700 dark:bg-[#EBCB8B]/15 dark:text-[#EBCB8B]",
  },
] as const;

export default function PortfolioPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Portfolio"
        description="Pusat pengelolaan project, tools & teknologi, serta pengalaman kerja dalam satu halaman."
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {PORTFOLIO_SECTIONS.map(section => {
          const Icon = section.icon;
          return (
            <section
              key={section.href}
              className="flex flex-col justify-between rounded-2xl border border-border bg-card p-5 shadow-xs transition-colors hover:border-primary/40"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div
                    className={`flex size-10 items-center justify-center rounded-xl ${section.accentClassName}`}
                  >
                    <Icon className="size-5" aria-hidden="true" />
                  </div>
                  <Link
                    href={section.createHref}
                    className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Plus className="size-3.5" aria-hidden="true" />
                    <span>{section.createLabel}</span>
                  </Link>
                </div>

                <div>
                  <h2 className="text-base font-bold text-card-foreground">
                    {section.title}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {section.description}
                  </p>
                </div>
              </div>

              <div className="mt-5 border-t border-border/60 pt-3">
                <Link
                  href={section.href}
                  className="inline-flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span>Kelola {section.title}</span>
                  <ArrowRight className="size-4 text-muted-foreground" aria-hidden="true" />
                </Link>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
