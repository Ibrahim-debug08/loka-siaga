import type { PoskoMeta } from "@loka/shared";
import { formatDateTimeWib } from "@/lib/format";

export function PoskoMetaLine({ meta }: { meta: PoskoMeta }) {
  return (
    <p className="text-[10px] leading-snug text-ash">
      Sumber: <span className="font-semibold text-ink">{meta.source}</span> · Cache{" "}
      <span className="mono-num">{formatDateTimeWib(meta.cached_at)}</span>
      <br />
      {meta.disclaimer}
    </p>
  );
}
