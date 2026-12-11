"use client";

import { useEffect, useState } from "react";
import type { HazardMeta } from "@loka/shared";
import { HazardResponseSchema } from "@loka/shared";
import { readJson, STORAGE_KEYS } from "@/lib/storage";
import { useOnlineStatus } from "@/lib/use-home";

function shortTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
    hour12: false,
  })
    .format(date)
    .replace(":", ".");
}

export function ConnectionStatus({ className = "" }: { className?: string }) {
  const online = useOnlineStatus();
  const [meta, setMeta] = useState<HazardMeta | null>(null);

  useEffect(() => {
    const raw = readJson<unknown>(STORAGE_KEYS.hazardSnapshot);
    if (raw) {
      const parsed = HazardResponseSchema.safeParse(raw);
      if (parsed.success) setMeta(parsed.data.meta);
    }
    const onMeta = (event: Event) => {
      const detail = (event as CustomEvent<HazardMeta>).detail;
      if (detail && typeof detail.cached_at === "string") setMeta(detail);
    };
    window.addEventListener("loka:meta", onMeta);
    return () => window.removeEventListener("loka:meta", onMeta);
  }, []);

  const stale = meta?.is_stale === true;
  const tone = !online ? "danger" : stale ? "warning" : "ok";
  const label = !online ? "Offline" : stale ? "Cache lama" : "Online";
  const dot = tone === "danger" ? "bg-hazard-4" : tone === "warning" ? "bg-hazard-2" : "bg-hazard-1";

  return (
    <span
      className={`inline-flex min-h-9 items-center gap-1.5 border border-line bg-surface px-2 font-mono text-[9px] font-semibold uppercase leading-none tracking-[0.08em] text-ash ${className}`}
      title={meta ? `Cache data terakhir ${shortTime(meta.cached_at)} WIB` : "Status koneksi dan cache data"}
    >
      <span className={`h-1.5 w-1.5 shrink-0 ${dot}`} aria-hidden />
      {label}
      {meta && online ? (
        <>
          <span className="text-line" aria-hidden>·</span>
          <span className="mono-num tracking-normal">{shortTime(meta.cached_at)}</span>
        </>
      ) : null}
    </span>
  );
}
