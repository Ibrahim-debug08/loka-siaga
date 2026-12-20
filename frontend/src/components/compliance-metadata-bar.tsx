import type { HazardMeta } from "@loka/shared";
import { ExternalLink, Info, TriangleAlert } from "lucide-react";
import { formatDateTimeWib } from "@/lib/format";

/**
 * Wajib tampil di setiap panel/kartu informasi bencana.
 * Sumber, waktu terbit, waktu cache, dan disclaimer selalu terlihat dalam bahasa ramah warga.
 */
export function ComplianceMetadataBar({
  meta,
  compact = false,
}: {
  meta: HazardMeta;
  compact?: boolean;
}) {
  return (
    <section
      aria-label="Sumber dan keterangan data"
      className={`rounded-[12px] border ${
        meta.is_stale ? "border-hazard-4/45 bg-tone-danger" : "border-line bg-inset/70"
      } ${compact ? "px-3 py-2" : "px-4 py-3"}`}
      data-testid="compliance-metadata"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="inline-flex items-center gap-1 font-semibold text-ink">
            <Info size={13} className="text-brand" aria-hidden />
            {meta.source}
            <a
              href="https://magma.esdm.go.id"
              target="_blank"
              rel="noreferrer noopener"
              className="ml-0.5 inline-flex text-ash hover:text-brand"
              aria-label="Buka situs resmi MAGMA Indonesia (tab baru)"
            >
              <ExternalLink size={12} aria-hidden />
            </a>
          </span>
          <span className="text-ash">·</span>
          <span className="text-ash">
            Diperbarui <span className="mono-num font-medium text-ink">{formatDateTimeWib(meta.cached_at)}</span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {meta.is_stale ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-hazard-4/40 bg-surface px-2 py-0.5 text-[11px] font-semibold text-hazard-4">
              <TriangleAlert size={11} aria-hidden /> Data lama
            </span>
          ) : null}
          {meta.data_mode === "demonstrasi" ? (
            <span className="inline-flex rounded-full border border-hazard-2/40 bg-tone-warning px-2 py-0.5 text-[11px] font-semibold text-hazard-2">
              Mode simulasi / demo
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full border border-hazard-1/40 bg-tone-success px-2 py-0.5 text-[11px] font-semibold text-hazard-1">
              <span className="h-1.5 w-1.5 rounded-full bg-hazard-1" aria-hidden />
              Data Langsung (PVMBG &amp; BMKG)
            </span>
          )}
        </div>
      </div>

      <p className="mt-1.5 text-[11.5px] leading-snug text-ash">
        {meta.disclaimer}
        {meta.data_mode === "demonstrasi"
          ? " Data yang tampil saat ini adalah data contoh, bukan kondisi terkini."
          : " Gunungapi dari MAGMA Indonesia (PVMBG) dan gempabumi dari BMKG Open Data."}
      </p>
    </section>
  );
}
