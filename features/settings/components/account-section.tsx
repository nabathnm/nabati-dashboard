import type { User } from "@supabase/supabase-js";

export function AccountSection({ user }: { user: User | null }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-border/60 bg-card/60">
      <div className="flex items-center gap-4 p-5 sm:p-6">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-full border border-border/60 bg-muted/60 text-base font-semibold text-foreground">
          {(user?.email || "U")[0].toUpperCase()}
        </div>
        <div className="min-w-0 flex-1 space-y-0.5">
          <p className="truncate text-sm font-semibold text-foreground">
            {user?.email || "Pengguna Dashboard"}
          </p>
          <p className="truncate font-mono text-[11px] text-muted-foreground">
            {user?.id || "Memuat ID akun..."}
          </p>
        </div>
      </div>

      <div className="border-t border-border/50 bg-muted/20 px-5 py-3.5 sm:px-6">
        <p className="text-xs text-muted-foreground">
          Keamanan dan kata sandi dikelola secara terpusat melalui Supabase
          Authentication.
        </p>
      </div>
    </section>
  );
}
