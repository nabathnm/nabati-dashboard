import { getSafeHttpUrl } from "@/lib/url";
import type { Project } from "../types";
import { ItemActions } from "./item-actions";

interface ProjectListProps {
  projects: Project[];
  onEdit: (id: number) => void;
  onDelete: (target: { id: number; name: string }) => void;
}

export function ProjectList({ projects, onEdit, onDelete }: ProjectListProps) {
  return (
    <ul className="divide-y divide-border rounded-xl border border-border bg-card">
      {projects.map(project => {
        const name = project.name || "Tanpa nama";
        const links = [
          { label: "GitHub", url: getSafeHttpUrl(project.github_url) },
          { label: "Demo", url: getSafeHttpUrl(project.project_url) },
        ].filter(link => link.url !== null);

        return (
          <li
            key={project.id}
            className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1 p-4 sm:px-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,3fr)_auto] lg:gap-x-8"
          >
            <div className="min-w-0">
              <h3 className="font-semibold break-words">{name}</h3>
              {project.category && (
                <p className="text-xs text-muted-foreground">{project.category}</p>
              )}
              {project.description && (
                <p className="mt-1.5 line-clamp-2 text-sm break-words text-foreground/85">
                  {project.description}
                </p>
              )}
            </div>

            <div className="col-span-2 row-start-2 flex min-w-0 flex-wrap items-center gap-x-4 text-sm lg:col-span-1 lg:col-start-2 lg:row-start-1 lg:flex-col lg:flex-nowrap lg:items-start">
              {project.tech_stacks && project.tech_stacks.length > 0 && (
                <p className="max-w-full break-words text-muted-foreground">
                  {project.tech_stacks.join(", ")}
                </p>
              )}
              {links.length > 0 && (
                <div className="flex gap-4">
                  {links.map(({ label, url }) => (
                    <a
                      key={label}
                      href={url ?? undefined}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${label} ${name} (tab baru)`}
                      className="inline-flex min-h-11 min-w-11 items-center rounded-sm font-medium underline decoration-foreground/40 underline-offset-4 hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary lg:min-h-8"
                    >
                      {label}
                    </a>
                  ))}
                </div>
              )}
            </div>

            <div className="col-start-2 row-start-1 lg:col-start-3">
              <ItemActions
                name={name}
                onEdit={() => onEdit(project.id)}
                onDelete={() => onDelete({ id: project.id, name })}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
