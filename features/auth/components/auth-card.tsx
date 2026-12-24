import Link from "next/link";
import type { ReactNode } from "react";
import { Sparkles } from "lucide-react";
import { GoogleSignInButton } from "./google-sign-in-button";

interface AuthCardProps {
  title: string;
  description: string;
  /** Tujuan setelah login Google berhasil. */
  redirectNext?: string;
  footer: { text: string; linkLabel: string; href: string };
  children: ReactNode;
}

export function AuthCard({
  title,
  description,
  redirectNext = "/dashboard",
  footer,
  children,
}: AuthCardProps) {
  return (
    <div className="relative w-full max-w-md space-y-6 rounded-2xl border border-border/50 glass-card p-8 shadow-2xl sm:p-10">
      {/* Logo */}
      <div className="text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 text-white shadow-lg shadow-violet-500/25">
          <Sparkles className="h-7 w-7" />
        </div>
        <h1 className="mt-5 text-2xl font-bold tracking-tight">{title}</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">{description}</p>
      </div>

      {children}

      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t border-border/30" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-card px-2 text-muted-foreground">or</span>
        </div>
      </div>

      <GoogleSignInButton redirectNext={redirectNext} />

      <p className="text-center text-sm text-muted-foreground">
        {footer.text}{" "}
        <Link
          href={footer.href}
          className="font-medium text-primary hover:text-primary/80 transition"
        >
          {footer.linkLabel}
        </Link>
      </p>
    </div>
  );
}
