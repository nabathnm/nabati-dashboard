import type { ExperienceType, PortfolioKind, ToolCategory } from "./types";

export const TOOL_CATEGORY_LABELS: Record<ToolCategory, string> = {
  frontend: "Frontend",
  backend: "Backend",
  mobile: "Mobile",
  database: "Database",
  cloud: "Cloud",
  infrastructure: "Infrastructure",
};

export const EXPERIENCE_TYPE_LABELS: Record<ExperienceType, string> = {
  internship: "Internship",
  organization: "Organisasi",
  freelance: "Freelance",
  "full-time": "Full time",
  "part-time": "Part time",
};

const PROJECT_CATEGORIES = [
  "Web Development",
  "Mobile Development",
  "Game Development",
  "IoT",
  "Artificial Intelligence",
  "UI/UX",
  "Other",
];

interface FieldOption {
  value: string;
  label: string;
}

export interface FieldDefinition {
  name: string;
  label: string;
  /** "lines" disimpan sebagai string[], satu baris per item. */
  type: "text" | "url" | "textarea" | "lines" | "svg" | "select" | "switch";
  required?: boolean;
  placeholder?: string;
  hint?: string;
  options?: FieldOption[];
  /** Tampil setengah lebar mulai breakpoint sm. */
  half?: boolean;
}

export interface ResourceDefinition {
  label: string;
  endpoint: string;
  /** Nama properti saat API membungkus daftar dalam objek. */
  collectionKey: string;
  fields: FieldDefinition[];
}

const toOptions = (labels: Record<string, string>): FieldOption[] =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));

export const PORTFOLIO_RESOURCES: Record<PortfolioKind, ResourceDefinition> = {
  project: {
    label: "Project",
    endpoint: "/api/projects",
    collectionKey: "projects",
    fields: [
      { name: "name", label: "Nama project", type: "text", required: true, half: true },
      {
        name: "category",
        label: "Kategori",
        type: "select",
        half: true,
        options: PROJECT_CATEGORIES.map(value => ({ value, label: value })),
      },
      { name: "description", label: "Deskripsi", type: "textarea" },
      {
        name: "features",
        label: "Fitur utama",
        type: "lines",
        hint: "Satu fitur per baris.",
        half: true,
      },
      {
        name: "tech_stacks",
        label: "Teknologi",
        type: "lines",
        hint: "Satu teknologi per baris.",
        half: true,
      },
      {
        name: "github_url",
        label: "URL GitHub",
        type: "url",
        placeholder: "https://github.com/username/project",
        half: true,
      },
      {
        name: "project_url",
        label: "URL demo",
        type: "url",
        placeholder: "https://example.com",
        half: true,
      },
      {
        name: "image_url",
        label: "URL gambar",
        type: "url",
        placeholder: "https://example.com/project.png",
        hint: "Gambar harus dapat diakses publik.",
      },
    ],
  },
  experience: {
    label: "Pengalaman",
    endpoint: "/api/experiences",
    collectionKey: "experiences",
    fields: [
      { name: "title", label: "Posisi", type: "text", required: true, half: true },
      {
        name: "company",
        label: "Perusahaan atau organisasi",
        type: "text",
        required: true,
        half: true,
      },
      {
        name: "type",
        label: "Jenis",
        type: "select",
        required: true,
        half: true,
        options: toOptions(EXPERIENCE_TYPE_LABELS),
      },
      {
        name: "year",
        label: "Periode",
        type: "text",
        placeholder: "2025 - 2026",
        half: true,
      },
      { name: "location", label: "Lokasi", type: "text", half: true },
      {
        name: "image_url",
        label: "URL logo",
        type: "url",
        placeholder: "https://example.com/logo.png",
        half: true,
      },
      { name: "is_current", label: "Masih berlangsung", type: "switch" },
      { name: "description", label: "Deskripsi", type: "textarea" },
      { name: "task", label: "Tugas dan tanggung jawab", type: "textarea" },
    ],
  },
  tool: {
    label: "Tool",
    endpoint: "/api/tools",
    collectionKey: "tools",
    fields: [
      { name: "name", label: "Nama tool", type: "text", required: true, half: true },
      {
        name: "category",
        label: "Kategori",
        type: "select",
        required: true,
        half: true,
        options: toOptions(TOOL_CATEGORY_LABELS),
      },
      {
        name: "svg",
        label: "Kode ikon SVG",
        type: "svg",
        placeholder: '<svg viewBox="0 0 24 24">...</svg>',
      },
    ],
  },
};

export function isPortfolioKind(value: string | null): value is PortfolioKind {
  return value !== null && Object.hasOwn(PORTFOLIO_RESOURCES, value);
}
