import type { ElementType } from "react";
import {
  Briefcase,
  Building2,
  Calendar,
  Folder,
  FolderGit2,
  Home,
  Wallet2,
  Wrench,
} from "lucide-react";

export interface NavItem {
  title: string;
  href: string;
  icon: ElementType;
}

export const MAIN_NAV: NavItem[] = [
  { title: "Beranda", href: "/dashboard", icon: Home },
  { title: "Catatan", href: "/notes", icon: Folder },
  { title: "Tugas", href: "/tasks", icon: Calendar },
  { title: "Keuangan", href: "/transactions", icon: Wallet2 },
];

export const PORTFOLIO_NAV: NavItem = {
  title: "Portfolio",
  href: "/portfolio",
  icon: Briefcase,
};

export const PORTFOLIO_CREATE_NAV: NavItem[] = [
  { title: "Project Baru", href: "/portfolio?new=project", icon: FolderGit2 },
  { title: "Pengalaman Baru", href: "/portfolio?new=experience", icon: Building2 },
  { title: "Tool Baru", href: "/portfolio?new=tool", icon: Wrench },
];

export function isActivePath(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
