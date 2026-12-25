"use client";

import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import {
  useDisconnectSheets,
  useScheduleActions,
  useSheetsConnection,
} from "../hooks/use-task-sources";
import { getConnectUrl } from "../sheet-url";

/** Menampilkan hasil login Google yang dibawa di URL, lalu membersihkannya. */
function useConnectResult(pathname: string) {
  const router = useRouter();
  const params = useSearchParams();
  const error = params.get("google_error");
  const connected = params.get("sheets") === "connected";
  const { mutate: renewSchedule } = useScheduleActions().renew;

  useEffect(() => {
    if (!error && !connected) return;
    if (error) toast.error(error, { id: "sheets-connect", duration: 10000 });
    else {
      toast.success("Google Sheets terhubung.", { id: "sheets-connect" });
      renewSchedule();
    }
    router.replace(pathname);
  }, [error, connected, pathname, router, renewSchedule]);
}

export function SheetsConnection() {
  const pathname = usePathname();
  useConnectResult(pathname);
  const { data, isPending, error, refetch } = useSheetsConnection();
  const disconnect = useDisconnectSheets();

  if (isPending) return <Skeleton className="h-20 w-full rounded-xl" />;

  if (error) {
    return (
      <section
        role="alert"
        className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <p className="text-sm text-foreground">{error.message}</p>
        <Button variant="outline" className="h-11 sm:h-9" onClick={() => refetch()}>
          Coba lagi
        </Button>
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <h2 className="text-sm font-semibold text-foreground">
          {data.connected ? "Google Sheets terhubung" : "Google Sheets belum terhubung"}
        </h2>
        <p className="mt-0.5 text-sm wrap-anywhere text-muted-foreground">
          {data.connected
            ? `${data.email ?? "Akun Google"}, hanya bisa membaca. Berlaku di browser ini.`
            : "Nabatu hanya meminta izin membaca spreadsheet dan tidak mengubah isinya."}
        </p>
      </div>
      {data.connected ? (
        <Button
          variant="outline"
          className="h-11 sm:h-9"
          disabled={disconnect.isPending}
          onClick={() => disconnect.mutate()}
        >
          Putuskan
        </Button>
      ) : (
        <a href={getConnectUrl(pathname)} className={cn(buttonVariants(), "h-11 sm:h-9")}>
          Hubungkan Google
        </a>
      )}
    </section>
  );
}
