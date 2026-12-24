"use client";

import { useState, type ComponentType } from "react";
import { AlertCircle, Link2, Sun, User } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { cn } from "@/lib/utils";
import { useGoogleIntegration } from "../hooks/use-google-integration";
import { AccountSection } from "./account-section";
import { CalendarSyncSection } from "./calendar-sync-section";
import { GoogleAccountSection } from "./google-account-section";
import { ThemeSection } from "./theme-section";

type SettingsTab = "google" | "preferences" | "account";

const SETTINGS_TABS: {
  id: SettingsTab;
  label: string;
  icon: ComponentType<{ className?: string }>;
}[] = [
  { id: "google", label: "Integrasi Google", icon: Link2 },
  { id: "preferences", label: "Tampilan", icon: Sun },
  { id: "account", label: "Akun", icon: User },
];

export function SettingsView() {
  const google = useGoogleIntegration();
  const [activeTab, setActiveTab] = useState<SettingsTab>("google");

  return (
    <div className="mx-auto w-full max-w-4xl space-y-8 pb-12">
      <PageHeader
        title="Pengaturan"
        description="Kelola integrasi Google, preferensi tampilan, dan informasi akun Anda."
      />

      {/* Alert Error Minimalis */}
      {google.error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3.5 text-sm"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" />
          <div className="space-y-0.5">
            <p className="font-medium text-destructive">Terjadi Kendala</p>
            <p className="text-xs text-muted-foreground">{google.error}</p>
          </div>
        </div>
      )}

      {/* Segmented Pill Navigation (Selaras dengan Navbar) */}
      <div
        role="tablist"
        aria-label="Kategori Pengaturan"
        className="inline-flex flex-wrap items-center gap-1 rounded-full border border-border/60 bg-muted/60 p-1"
      >
        {SETTINGS_TABS.map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "inline-flex h-8 items-center gap-2 rounded-full px-4 text-xs font-medium transition-all duration-200 cursor-pointer",
                isActive
                  ? "bg-foreground text-background dark:bg-primary dark:text-primary-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground hover:bg-background/60"
              )}
            >
              <Icon className="size-3.5 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tetap terpasang agar pilihan sinkronisasi tidak hilang saat berpindah tab. */}
      <div className="space-y-6" hidden={activeTab !== "google"}>
        <GoogleAccountSection google={google} />
        <CalendarSyncSection google={google} />
      </div>
      {activeTab === "preferences" && <ThemeSection />}
      {activeTab === "account" && <AccountSection user={google.status.user} />}
    </div>
  );
}
