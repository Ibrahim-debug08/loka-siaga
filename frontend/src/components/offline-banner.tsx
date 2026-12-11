"use client";

import { useEffect, useState } from "react";
import { HazardResponseSchema, type HazardMeta } from "@loka/shared";
import { TriangleAlert, WifiOff } from "lucide-react";
import { formatDateTimeWib } from "@/lib/format";
import { useOnlineStatus } from "@/lib/use-home";
import { readJson, STORAGE_KEYS } from "@/lib/storage";

/**
 * Banner jujur untuk offline atau cache kedaluwarsa.
 * Selalu menampilkan waktu pembaruan terakhir, tidak pernah menyamarkan data lama.
 */
export function OfflineBanner() {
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
  if (online && !stale) return null;

  const time = meta ? formatDateTimeWib(meta.cached_at) : null;

  return (
    <div role="status" aria-live="polite" className="border-b border-ink bg-ink text-canvas">
      <div className="mx-auto flex max-w-[1500px] items-start gap-2.5 px-4 py-2">
        {online ? <TriangleAlert size={16} className="mt-0.5 shrink-0" aria-hidden /> : <WifiOff size={16} className="mt-0.5 shrink-0" aria-hidden />}
        <p className="text-[12px] leading-snug">
          <span className="mr-2 border border-canvas/60 px-1 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide">
            {online ? "Data tertunda" : "Mode offline"}
          </span>
          {online
            ? "Server tidak dapat menyegarkan data. "
            : "Koneksi internet tidak tersedia. Peta dasar tidak dapat dimuat. "}
          {time ? (
            <>Data terakhir diperbarui <span className="mono-num font-semibold">{time}</span>. </>
          ) : (
            <>Belum ada snapshot data tersimpan. </>
          )}
          <span className="font-semibold">Jangan anggap data ini sebagai kondisi terkini.</span>
        </p>
      </div>
    </div>
  );
}
