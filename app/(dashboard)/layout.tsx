import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import Navbar from "@/components/layout/navbar";
import AuthGuard from "@/features/auth/components/auth-guard";
import { cn } from "@/lib/utils";

/**
 * Single source of truth untuk lebar container & padding seluruh halaman dashboard + topbar.
 * Mengubah nilai di sini otomatis mengubah padding topbar dan seluruh halaman di bawahnya.
 */
const LAYOUT_CONTAINER = "mx-auto w-full max-w-[1600px] px-4 sm:px-6 lg:px-8";
const LAYOUT_VERTICAL_PADDING = "pt-5 pb-24 md:py-6";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard>
      <div className="flex min-h-svh w-full flex-col bg-background text-foreground">
        <Navbar containerClassName={LAYOUT_CONTAINER} />
        <main className={cn("flex-1", LAYOUT_CONTAINER, LAYOUT_VERTICAL_PADDING)}>
          {children}
        </main>
        <MobileBottomNav />
      </div>
    </AuthGuard>
  );
}
