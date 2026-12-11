import type { HazardItem, HazardMeta } from "@loka/shared";
import { HAZARD_KIND_LABEL } from "@loka/shared";
import { MapPin, MoveUpRight } from "lucide-react";
import { FieldCard, FieldGrid } from "./field-card";
import { HazardStatusBadge } from "./hazard-status-badge";
import { HazardKindGlyph } from "./hazard-kind-glyph";
import { haversineKm, type LatLng } from "@/lib/geo";
import { formatCoord, formatDistance, formatMagnitude } from "@/lib/format";

export function HazardDetail({ item, home = null }: { item: HazardItem; meta?: HazardMeta; home?: LatLng | null }) {
  return (
    <article className="panel overflow-hidden">
      <header className="border-b border-line px-3 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-ash">
            <HazardKindGlyph kind={item.kind} size={13} /> {HAZARD_KIND_LABEL[item.kind]}
          </span>
          <HazardStatusBadge level={item.level} label={item.status_label} size="sm" />
        </div>
        <h2 className="mt-1.5 font-heading text-lg font-bold leading-tight">{item.name}</h2>
        <p className="mt-1 flex items-start gap-1 text-xs text-ash">
          <MapPin size={12} className="mt-0.5 shrink-0" aria-hidden />
          <span>
            {item.province}
            {"location" in item ? ` · ${item.location}` : ""}
          </span>
        </p>
      </header>

      <div className="px-3 py-2">
        <FieldGrid>
          {item.kind === "volcano" ? (
            <>
              <FieldCard label="Elevasi" value={`${item.elevation_m.toLocaleString("id-ID")} m`} mono />
              <FieldCard label="Tingkat aktivitas" value={`Level ${item.level ?? "—"} · ${item.status_label}`} />
              <FieldCard
                label="Radius rekomendasi sumber"
                value={item.safe_radius_km !== null ? `${item.safe_radius_km} km dari puncak` : "Tidak dicantumkan sumber"}
                mono={item.safe_radius_km !== null}
                hint="Angka dari data sumber, bukan perkiraan aplikasi."
              />
              <FieldCard label="Koordinat puncak" value={formatCoord(item.lat, item.lng)} mono />
            </>
          ) : null}

          {item.kind === "earthquake" ? (
            <>
              <FieldCard label="Magnitudo" value={formatMagnitude(item.magnitude)} mono />
              <FieldCard label="Kedalaman" value={`${item.depth_km.toLocaleString("id-ID")} km`} mono />
              <FieldCard label="Wilayah episenter" value={item.region} />
              <FieldCard label="Dirasakan" value={item.felt} />
              <FieldCard label="Potensi tsunami" value={item.tsunami_potential} />
              <FieldCard label="Koordinat" value={formatCoord(item.lat, item.lng)} mono />
            </>
          ) : null}

          {item.kind === "tsunami" ? (
            <>
              <FieldCard label="Wilayah pemantauan" value={item.region} />
              <FieldCard label="Status potensi" value={item.potential} />
              <FieldCard
                label="Tinggi gelombang tercatat"
                value={item.wave_height_m !== null ? `${item.wave_height_m.toLocaleString("id-ID")} m` : "Tidak tercatat"}
                mono={item.wave_height_m !== null}
              />
              <FieldCard label="Koordinat acuan" value={formatCoord(item.lat, item.lng)} mono />
            </>
          ) : null}

          {item.kind === "ground_movement" ? (
            <>
              <FieldCard label="Jenis gerakan" value={item.movement_type} />
              <FieldCard label="Lokasi" value={item.location} />
              <FieldCard label="Status sumber" value={item.status_label} />
              <FieldCard label="Koordinat" value={formatCoord(item.lat, item.lng)} mono />
            </>
          ) : null}

          {home ? (
            <FieldCard
              label="Jarak dari lokasi rumah"
              value={formatDistance(haversineKm(home, { lat: item.lat, lng: item.lng }))}
              mono
              hint="Garis lurus, bukan rute evakuasi."
            />
          ) : null}
        </FieldGrid>

        <div className="mt-2 border-t border-line pt-2">
          <p className="eyebrow">Keterangan sumber</p>
          <p className="mt-1 text-[13px] leading-relaxed text-ink">{item.description}</p>
          <div className="mt-2 border-l-2 border-ink pl-2">
            <p className="eyebrow">Rekomendasi sumber</p>
            <p className="mt-0.5 text-[13px] leading-relaxed text-ash">{item.recommendation}</p>
          </div>
        </div>

        <p className="mt-2 flex items-start gap-1 text-[10px] leading-snug text-ash">
          <MoveUpRight size={11} className="mt-0.5 shrink-0" aria-hidden />
          Status dan tingkat ditampilkan persis dari data sumber. Aplikasi tidak mengubah atau memprakirakan status.
        </p>
      </div>
    </article>
  );
}
