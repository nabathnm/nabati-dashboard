"use client";

import { useEffect, useRef, useState } from "react";
import { useIsFetching } from "@tanstack/react-query";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { PageHeader } from "@/components/common/page-header";
import { useDeletePortfolioItem } from "../hooks/use-portfolio";
import { usePortfolioDialog } from "../hooks/use-portfolio-dialog";
import { PORTFOLIO_RESOURCES } from "../resources";
import type { PortfolioKind } from "../types";
import { ExperienceList } from "./experience-list";
import { PortfolioFormDialog } from "./portfolio-form-dialog";
import { PortfolioSection } from "./portfolio-section";
import { ProjectList } from "./project-list";
import { ToolList } from "./tool-list";

interface DeleteTarget {
  kind: PortfolioKind;
  id: number;
  name: string;
}

function DeletePortfolioItem({
  target,
  onClose,
  onDeleted,
}: {
  target: DeleteTarget;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const remove = useDeletePortfolioItem(target.kind);
  const { label } = PORTFOLIO_RESOURCES[target.kind];

  return (
    <ConfirmDialog
      open
      title={`Hapus ${label.toLowerCase()}?`}
      description={`"${target.name}" akan dihapus permanen.`}
      confirmLabel="Hapus"
      isPending={remove.isPending}
      error={remove.error?.message}
      onClose={onClose}
      onConfirm={() =>
        remove.mutate(String(target.id), {
          onSuccess: () => {
            toast.success(`${label} berhasil dihapus`);
            onDeleted();
          },
        })
      }
    />
  );
}

/** Daftar yang selesai dimuat menggeser tinggi halaman, jadi posisi #hash dipulihkan sekali. */
function useRestoreHashScroll() {
  const isLoading = useIsFetching({ queryKey: ["portfolio"] }) > 0;
  const phase = useRef<"idle" | "loading" | "done">("idle");

  useEffect(() => {
    if (phase.current === "done") return;
    if (isLoading) {
      phase.current = "loading";
      return;
    }
    if (phase.current === "idle") return;
    phase.current = "done";
    const id = window.location.hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView();
  }, [isLoading]);
}

export function PortfolioView() {
  const { dialog, openCreate, openEdit, close } = usePortfolioDialog();
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  useRestoreHashScroll();

  return (
    <div className="space-y-8">
      <PageHeader
        title="Portfolio"
        description="Project, pengalaman, dan tools yang tampil di portofolio Anda."
      />

      <PortfolioSection
        id="projects"
        kind="project"
        title="Project"
        createLabel="Tambah project"
        emptyText="Belum ada project. Tambahkan project pertama beserta teknologi dan tautannya."
        onCreate={() => openCreate("project")}
      >
        {projects => (
          <ProjectList
            projects={projects}
            onEdit={id => openEdit("project", id)}
            onDelete={target => setDeleteTarget({ kind: "project", ...target })}
          />
        )}
      </PortfolioSection>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-10">
        <PortfolioSection
          id="experiences"
          kind="experience"
          title="Pengalaman"
          createLabel="Tambah pengalaman"
          emptyText="Belum ada pengalaman. Tambahkan magang, organisasi, atau pekerjaan Anda."
          onCreate={() => openCreate("experience")}
        >
          {experiences => (
            <ExperienceList
              experiences={experiences}
              onEdit={id => openEdit("experience", id)}
              onDelete={target => setDeleteTarget({ kind: "experience", ...target })}
            />
          )}
        </PortfolioSection>

        <PortfolioSection
          id="tools"
          kind="tool"
          title="Tools"
          createLabel="Tambah tool"
          emptyText="Belum ada tool. Tambahkan bahasa, framework, atau layanan yang Anda pakai."
          onCreate={() => openCreate("tool")}
        >
          {tools => <ToolList tools={tools} onEdit={id => openEdit("tool", id)} />}
        </PortfolioSection>
      </div>

      {dialog && (
        <PortfolioFormDialog
          key={`${dialog.kind}-${dialog.id ?? "new"}`}
          kind={dialog.kind}
          id={dialog.id}
          onClose={close}
          onDelete={target => setDeleteTarget({ kind: dialog.kind, ...target })}
        />
      )}

      {deleteTarget && (
        <DeletePortfolioItem
          target={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onDeleted={() => {
            setDeleteTarget(null);
            if (dialog) close();
          }}
        />
      )}
    </div>
  );
}
