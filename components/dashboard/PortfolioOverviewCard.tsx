"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Briefcase,
  Cpu,
  ExternalLink,
  GitBranch,
  Layers,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

interface PortfolioProject {
  id: number | string;
  name: string | null;
  description: string | null;
  category: string | null;
  github_url: string | null;
  project_url: string | null;
  tech_stacks?: string[];
}

interface PortfolioTool {
  id: number | string;
  name: string | null;
  category: string | null;
}

interface PortfolioExperience {
  id: number | string;
  title: string | null;
  company: string | null;
  year: string | null;
  is_current: boolean;
  type: string | null;
}

interface PortfolioState {
  projects: PortfolioProject[];
  tools: PortfolioTool[];
  experiences: PortfolioExperience[];
  projectsLoaded: boolean;
  toolsLoaded: boolean;
  experiencesLoaded: boolean;
  errorCount: number;
}

function getSafeHttpUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : null;
}

function getAuthHeaders(): HeadersInit {
  if (typeof window === "undefined") return {};
  const token = window.localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function fetchPortfolioSnapshot(): Promise<PortfolioState> {
  const headers = getAuthHeaders();

  const [projectsRes, toolsRes, experiencesRes] = await Promise.allSettled([
    fetch("/api/projects", { headers }),
    fetch("/api/tools", { headers }),
    fetch("/api/experiences", { headers }),
  ]);

  let errorCount = 0;
  let projects: PortfolioProject[] = [];
  let tools: PortfolioTool[] = [];
  let experiences: PortfolioExperience[] = [];
  let projectsLoaded = false;
  let toolsLoaded = false;
  let experiencesLoaded = false;

  if (projectsRes.status === "fulfilled" && projectsRes.value.ok) {
    const data = await projectsRes.value.json();
    projects = Array.isArray(data) ? data : data.projects || [];
    projectsLoaded = true;
  } else {
    errorCount += 1;
  }

  if (toolsRes.status === "fulfilled" && toolsRes.value.ok) {
    const data = await toolsRes.value.json();
    tools = Array.isArray(data) ? data : data.tools || [];
    toolsLoaded = true;
  } else {
    errorCount += 1;
  }

  if (experiencesRes.status === "fulfilled" && experiencesRes.value.ok) {
    const data = await experiencesRes.value.json();
    experiences = Array.isArray(data) ? data : data.experiences ?? [];
    experiencesLoaded = true;
  } else {
    errorCount += 1;
  }

  return {
    projects,
    tools,
    experiences,
    projectsLoaded,
    toolsLoaded,
    experiencesLoaded,
    errorCount,
  };
}

export function PortfolioOverviewCard() {
  const [state, setState] = useState<PortfolioState>({
    projects: [],
    tools: [],
    experiences: [],
    projectsLoaded: false,
    toolsLoaded: false,
    experiencesLoaded: false,
    errorCount: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    fetchPortfolioSnapshot()
      .then(result => {
        if (!active) return;
        setState(result);
      })
      .catch(() => {
        if (!active) return;
        setState(prev => ({ ...prev, errorCount: 3 }));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleRetry = useCallback(() => {
    setLoading(true);
    fetchPortfolioSnapshot()
      .then(result => setState(result))
      .catch(() => setState(prev => ({ ...prev, errorCount: 3 })))
      .finally(() => setLoading(false));
  }, []);

  const allFailed =
    !loading &&
    !state.projectsLoaded &&
    !state.toolsLoaded &&
    !state.experiencesLoaded;

  const latestProjects = state.projects.slice(0, 3);
  const highlightedTools = state.tools.slice(0, 8);
  const latestExperience =
    state.experiences.find(exp => exp.is_current) ?? state.experiences[0] ?? null;

  return (
    <section className="rounded-2xl border border-border/80 bg-card shadow-xs overflow-hidden">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 bg-muted/35 px-5 py-3.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-sky-500/10 text-sky-700 dark:bg-[#88C0D0]/15 dark:text-[#88C0D0]">
            <Briefcase className="size-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-foreground truncate">
              Ringkasan Portfolio
            </h2>
            <p className="text-[11px] text-muted-foreground truncate">
              Data Projects, Tools &amp; Tech, dan Experiences dari API portfolio
            </p>
          </div>
        </div>

        <Link
          href="/portfolio"
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-muted focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span>Buka Portfolio</span>
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="p-5 space-y-5">
        {loading ? (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <Skeleton className="h-18 rounded-xl" />
              <Skeleton className="h-18 rounded-xl" />
              <Skeleton className="h-18 rounded-xl" />
            </div>
            <Skeleton className="h-28 rounded-xl" />
          </div>
        ) : allFailed ? (
          <div
            role="alert"
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-amber-500/35 bg-amber-500/10 p-4 text-xs text-amber-900 dark:text-[#EBCB8B]"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-semibold">API Portfolio belum merespons</p>
                <p className="mt-0.5 opacity-90">
                  Pastikan layanan API portfolio berjalan atau token sesi tersedia, lalu
                  muat ulang.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleRetry}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-muted cursor-pointer focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
              >
                <RefreshCw className="size-3.5" aria-hidden="true" />
                <span>Coba Lagi</span>
              </button>
              <Link
                href="/portfolio"
                className="inline-flex min-h-[40px] items-center rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
              >
                Kelola
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* Navigation & Real Counts Strip */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Link
                href="/projects"
                className="group flex items-center justify-between rounded-xl border border-border/70 bg-background/60 p-3.5 transition-colors hover:border-primary/40 hover:bg-muted/40 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div>
                  <span className="text-[11px] font-medium text-muted-foreground">
                    Projects
                  </span>
                  <p className="mt-0.5 text-xl font-bold font-mono tabular-nums text-foreground">
                    {state.projectsLoaded ? state.projects.length : "N/A"}
                  </p>
                </div>
                <Layers
                  className="size-4 text-sky-700 dark:text-[#88C0D0] transition-transform group-hover:scale-105"
                  aria-hidden="true"
                />
              </Link>

              <Link
                href="/tools"
                className="group flex items-center justify-between rounded-xl border border-border/70 bg-background/60 p-3.5 transition-colors hover:border-primary/40 hover:bg-muted/40 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div>
                  <span className="text-[11px] font-medium text-muted-foreground">
                    Tools &amp; Tech
                  </span>
                  <p className="mt-0.5 text-xl font-bold font-mono tabular-nums text-foreground">
                    {state.toolsLoaded ? state.tools.length : "N/A"}
                  </p>
                </div>
                <Cpu
                  className="size-4 text-emerald-700 dark:text-[#A3BE8C] transition-transform group-hover:scale-105"
                  aria-hidden="true"
                />
              </Link>

              <Link
                href="/experiences"
                className="group flex items-center justify-between rounded-xl border border-border/70 bg-background/60 p-3.5 transition-colors hover:border-primary/40 hover:bg-muted/40 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div>
                  <span className="text-[11px] font-medium text-muted-foreground">
                    Experiences
                  </span>
                  <p className="mt-0.5 text-xl font-bold font-mono tabular-nums text-foreground">
                    {state.experiencesLoaded ? state.experiences.length : "N/A"}
                  </p>
                </div>
                <Sparkles
                  className="size-4 text-amber-700 dark:text-[#EBCB8B] transition-transform group-hover:scale-105"
                  aria-hidden="true"
                />
              </Link>
            </div>

            {/* Latest Projects */}
            {state.projectsLoaded && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-muted-foreground">
                    Project Terbaru
                  </h3>
                  <Link
                    href="/projects"
                    className="text-[11px] font-semibold text-primary hover:underline"
                  >
                    Semua Project
                  </Link>
                </div>

                {latestProjects.length === 0 ? (
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-border p-3.5 text-xs">
                    <span className="text-muted-foreground">
                      Belum ada project terdaftar.
                    </span>
                    <Link
                      href="/projects/create"
                      className="font-semibold text-primary hover:underline shrink-0"
                    >
                      Tambah Project
                    </Link>
                  </div>
                ) : (
                  <ul className="divide-y divide-border/60 rounded-xl border border-border/70 bg-background/40">
                    {latestProjects.map(project => {
                      const demoUrl = getSafeHttpUrl(project.project_url);
                      const githubUrl = getSafeHttpUrl(project.github_url);
                      const stacks = Array.isArray(project.tech_stacks)
                        ? project.tech_stacks.slice(0, 3)
                        : [];

                      return (
                        <li
                          key={project.id}
                          className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="truncate font-semibold text-foreground">
                                {project.name || "Project Tanpa Nama"}
                              </span>
                              {project.category && (
                                <Badge
                                  variant="secondary"
                                  className="shrink-0 px-1.5 py-0 text-[10px]"
                                >
                                  {project.category}
                                </Badge>
                              )}
                            </div>
                            {stacks.length > 0 && (
                              <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                                {stacks.join(" · ")}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {githubUrl && (
                              <a
                                href={githubUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`GitHub ${project.name || "project"}`}
                                className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                              >
                                <GitBranch className="size-3" aria-hidden="true" />
                                <span>Repo</span>
                              </a>
                            )}
                            {demoUrl && (
                              <a
                                href={demoUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`Demo ${project.name || "project"}`}
                                className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] font-medium text-primary transition-colors hover:bg-muted"
                              >
                                <ExternalLink className="size-3" aria-hidden="true" />
                                <span>Demo</span>
                              </a>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}

            {/* Latest Experience & Top Tools Strip */}
            {(latestExperience || highlightedTools.length > 0) && (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {latestExperience && (
                  <div className="rounded-xl border border-border/70 bg-background/40 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-muted-foreground">
                        Pengalaman Terkini
                      </span>
                      {latestExperience.is_current && (
                        <Badge variant="outline" className="text-[10px]">
                          Aktif
                        </Badge>
                      )}
                    </div>
                    <p className="mt-1.5 truncate text-xs font-bold text-foreground">
                      {latestExperience.title || "Peran Portfolio"}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                      {[latestExperience.company, latestExperience.year]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                )}

                {highlightedTools.length > 0 && (
                  <div className="rounded-xl border border-border/70 bg-background/40 p-3.5">
                    <span className="text-[11px] font-semibold text-muted-foreground">
                      Stack Tools ({state.tools.length})
                    </span>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {highlightedTools.map(tool => (
                        <span
                          key={tool.id}
                          className="rounded-md border border-border bg-muted/60 px-2 py-0.5 text-[11px] font-medium text-foreground"
                        >
                          {tool.name || "Tool"}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
