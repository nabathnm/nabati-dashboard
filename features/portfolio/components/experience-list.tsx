import { getSafeHttpUrl } from "@/lib/url";
import { EXPERIENCE_TYPE_LABELS } from "../resources";
import type { Experience } from "../types";
import { ItemActions } from "./item-actions";

interface ExperienceListProps {
  experiences: Experience[];
  onEdit: (id: number) => void;
  onDelete: (target: { id: number; name: string }) => void;
}

export function ExperienceList({ experiences, onEdit, onDelete }: ExperienceListProps) {
  const ordered = [...experiences].sort(
    (a, b) => Number(b.is_current) - Number(a.is_current)
  );

  return (
    <ol className="space-y-6 border-l border-foreground/20 pl-5">
      {ordered.map(experience => {
        const name = experience.title || "Tanpa nama";
        const logoUrl = getSafeHttpUrl(experience.image_url);
        const details = [
          experience.type && EXPERIENCE_TYPE_LABELS[experience.type],
          experience.location,
        ].filter(Boolean);

        return (
          <li key={experience.id} className="relative flex items-start gap-3">
            {/* Titik terisi menandai pengalaman yang masih berlangsung. */}
            <span
              aria-hidden="true"
              className={`absolute top-1.5 -left-5 size-2.5 -translate-x-1/2 rounded-full border-2 border-primary ${
                experience.is_current ? "bg-primary" : "bg-background"
              }`}
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-muted-foreground tabular-nums">
                {[experience.year, experience.is_current && "Masih berlangsung"]
                  .filter(Boolean)
                  .join(", ") || "Periode belum diisi"}
              </p>
              <h3 className="mt-0.5 font-semibold break-words">{name}</h3>
              <p className="mt-0.5 flex items-center gap-2 text-sm">
                {logoUrl && (
                  // eslint-disable-next-line @next/next/no-img-element -- domain logo tidak terdaftar di next.config
                  <img
                    src={logoUrl}
                    alt=""
                    width={20}
                    height={20}
                    loading="lazy"
                    className="size-5 shrink-0 rounded object-cover"
                  />
                )}
                <span className="min-w-0 break-words">{experience.company}</span>
              </p>
              {details.length > 0 && (
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {details.join(", ")}
                </p>
              )}
              {experience.description && (
                <p className="mt-2 line-clamp-3 text-sm break-words text-foreground/85">
                  {experience.description}
                </p>
              )}
            </div>
            <ItemActions
              name={name}
              onEdit={() => onEdit(experience.id)}
              onDelete={() => onDelete({ id: experience.id, name })}
            />
          </li>
        );
      })}
    </ol>
  );
}
