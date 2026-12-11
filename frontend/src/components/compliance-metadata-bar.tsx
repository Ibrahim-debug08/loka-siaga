import type { HazardMeta } from "@loka/shared";
import { ExternalLink, TriangleAlert } from "lucide-react";
import { formatDateTimeWib } from "@/lib/format";

/**
 * Wajib tampil di setiap panel/kartu informasi bencana.
 * Sumber, waktu terbit, waktu cache, dan disclaimer selalu terlihat.
 * Versi ringkas: satu baris metadata + satu baris disclaimer.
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
      aria-label="Metadata kepatuhan data"
      className={`border ${meta.is_stale ? "border-hazard-4 bg-[#fcf3f3]" : "border-line bg-surface"} ${
        compact ? "px-2.5 py-1.5" : "px-3 py-2"
      }`}
      data-testid="compliance-metadata"
    >
      <dl className="flex flex-wrap items-baseline gap-x-3 gap-y-1 font-mono text-[10px] leading-tight">
        <div className="flex min-w-0 items-baseline gap-1">
          <dt className="uppercase tracking-[0.1em] text-ash">Sumber</dt>
          <dd className="min-w-0 font-semibold text-ink">
            {meta.source}
            <a
              href="https://magma.esdm.go.id"
              target="_blank"
              rel="noreferrer noopener"
              className="ml-1 inline-flex align-middle text-ash hover:text-ink"
              aria-label="Buka situs MAGMA (tab baru)"
            >
              <ExternalLink size={10} aria-hidden />
            </a>
          </dd>
        </div>
        <div className="flex items-baseline gap-1">
          <dt className="uppercase tracking-[0.1em] text-ash">Terbit</dt>
          <dd className="mono-num text-ink">{formatDateTimeWib(meta.published_at)}</dd>
        </div>
        <div className="flex items-baseline gap-1">
          <dt className="uppercase tracking-[0.1em] text-ash">Cache</dt>
          <dd className="mono-num text-ink">{formatDateTimeWib(meta.cached_at)}</dd>
        </div>
        {meta.is_stale ? (
          <span className="inline-flex items-center gap-1 border border-hazard-4 px-1 py-px font-semibold uppercase tracking-[0.06em] text-hazard-4">
            <TriangleAlert size={10} aria-hidden /> Kedaluwarsa
          </span>
        ) : null}
        {meta.data_mode === "demonstrasi" ? (
          <span className="inline-flex border border-[#b45309] px-1 py-px font-semibold uppercase tracking-[0.06em] text-[#7c3a06]">
            Demonstrasi
          </span>
        ) : null}
      </dl>
      <p className="mt-1 border-t border-line/70 pt-1 text-[10px] leading-snug text-ash">
        {meta.disclaimer}
        {meta.data_mode === "demonstrasi" ? " Data pada demo ini bukan status terkini." : ""}
      </p>
    </section>
  );
}
