export type ToolCategory =
  "frontend" | "backend" | "mobile" | "database" | "cloud" | "infrastructure";

export type ExperienceType =
  "internship" | "organization" | "freelance" | "full-time" | "part-time";

export interface Project {
  id: number;
  name: string | null;
  description: string | null;
  category: string | null;
  features: string[] | null;
  tech_stacks: string[] | null;
  github_url: string | null;
  project_url: string | null;
  image_url: string | null;
}

export interface Tool {
  id: number;
  name: string | null;
  category: ToolCategory | null;
  svg: string | null;
}

export interface Experience {
  id: number;
  title: string | null;
  company: string | null;
  description: string | null;
  task: string | null;
  year: string | null;
  is_current: boolean;
  location: string | null;
  type: ExperienceType | null;
  image_url: string | null;
}

export interface PortfolioItemMap {
  project: Project;
  experience: Experience;
  tool: Tool;
}

export type PortfolioKind = keyof PortfolioItemMap;

export type PortfolioPayload = Record<string, string | string[] | boolean | null>;
