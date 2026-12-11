import type { HazardMeta } from "@loka/shared";
import { formatDateTimeWib } from "@/lib/format";

/** Atribusi ringkas untuk kartu kecil; teks sumber dan disclaimer tetap wajib. */
export function HazardSourceLine({ meta }: { meta: HazardMeta }) {
  return (
    <div className="text-[10px] leading-snug text-ash">
      <p>
        Sumber: <span className="font-semibold text-ink">MAGMA Indonesia, PVMBG</span> · Diterbitkan{" "}
        <span className="mono-num">{formatDateTimeWib(meta.published_at)}</span> · Cache{" "}
        <span className="mono-num">{formatDateTimeWib(meta.cached_at)}</span>
        {meta.is_stale ? <span className="ml-1 font-semibold text-hazard-4">· KEDALUWARSA</span> : null}
      </p>
      <p>{meta.disclaimer}</p>
    </div>
  );
}
