"use client";

import { useState } from "react";
import Link from "next/link";
import type { HazardItem, HazardMeta } from "@loka/shared";
import { HAZARD_KIND_LABEL } from "@loka/shared";
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  MapPin,
  Share2,
  Star,
} from "lucide-react";
import { HazardStatusBadge, hazardPlainSummary } from "./hazard-status-badge";
import { HazardKindGlyph } from "./hazard-kind-glyph";
import { haversineKm, type LatLng } from "@/lib/geo";
import { useWatchlist } from "@/lib/watchlist";
import { formatCoord, formatDistance, formatMagnitude } from "@/lib/format";

function FactTile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-[10px] border border-line/80 bg-inset/70 px-3 py-2.5">
      <p className="text-[11.5px] font-medium text-ash">{label}</p>
      <p className="mono-num mt-0.5 text-[14.5px] font-bold leading-snug text-ink">{value}</p>
      {hint ? <p className="mt-0.5 text-[11px] leading-snug text-ash">{hint}</p> : null}
    </div>
  );
}

export function HazardDetail({
  item,
  home = null,
  index,
  total,
  onPrev,
  onNext,
}: {
  item: HazardItem;
  meta?: HazardMeta;
  home?: LatLng | null;
  index?: number;
  total?: number;
  onPrev?: () => void;
  onNext?: () => void;
}) {
  const { watched, toggle } = useWatchlist();
  const isWatched = watched.has(item.id);
  const [copied, setCopied] = useState(false);

  const osmUrl = `https://www.openstreetmap.org/?mlat=${item.lat}&mlon=${item.lng}#map=12/${item.lat}/${item.lng}`;
  const homeKm = home ? haversineKm(home, { lat: item.lat, lng: item.lng }) : null;
  const activeRadiusKm =
    item.kind === "volcano"
      ? item.safe_radius_km
      : item.kind === "tornado"
        ? item.damage_radius_km
        : null;
  const radiusAssessment =
    homeKm !== null && activeRadiusKm !== null && activeRadiusKm > 0
      ? homeKm <= activeRadiusKm
        ? {
            tone: "border-hazard-4/45 bg-tone-danger text-hazard-4",
            title: "Rumah di dalam radius acuan bahaya",
            text: `Jarak rumah Anda ${formatDistance(homeKm)} (batas acuan ${activeRadiusKm} km). Segera ikuti arahan evakuasi BPBD dan PVMBG.`,
          }
        : homeKm <= activeRadiusKm * 2.5
          ? {
              tone: "border-hazard-2/45 bg-tone-warning text-hazard-2",
              title: "Rumah dekat dari batas radius acuan",
              text: `Jarak rumah Anda ${formatDistance(homeKm)} (batas acuan ${activeRadiusKm} km). Siapkan tas siaga dan pantau laporan terbaru.`,
            }
          : {
              tone: "border-hazard-1/40 bg-tone-success text-hazard-1",
              title: "Rumah di luar radius acuan bahaya",
              text: `Jarak rumah Anda ${formatDistance(homeKm)} (batas acuan ${activeRadiusKm} km). Tetap pantau informasi resmi secara berkala.`,
            }
      : null;
  const reportMatch = item.description.match(/https:\/\/magma\.esdm\.go\.id\/v1\/[^\s]+/);
  const reportUrl = reportMatch ? reportMatch[0] : null;
  const cleanDescription = reportUrl
    ? item.description.replace(/\s*Laporan resmi:\s*https:\/\/magma\.esdm\.go\.id\/v1\/[^\s]+/, "").trim()
    : item.description;

  const copySummary = async () => {
    const lines = [
      `Info Siaga LOKA-SIAGA (${HAZARD_KIND_LABEL[item.kind]})`,
      `${item.name} - Status: ${item.status_label}`,
      `Wilayah: ${item.province}${"location" in item ? `, ${item.location}` : ""}`,
      homeKm !== null ? `Jarak garis lurus dari rumah: ${formatDistance(homeKm)}` : "",
      `Saran tindakan: ${item.recommendation}`,
      "Catatan: Data contoh berbasis MAGMA Indonesia (PVMBG). Bukan kanal peringatan resmi.",
    ].filter(Boolean);
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard tidak tersedia.
    }
  };

  return (
    <article className="panel-elevated overflow-hidden">
      <header className="border-b border-line px-4 py-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-brand">
            <HazardKindGlyph kind={item.kind} size={15} /> {HAZARD_KIND_LABEL[item.kind]}
          </span>
          <div className="flex items-center gap-1.5">
            {typeof index === "number" && typeof total === "number" && total > 1 && onPrev && onNext ? (
              <div
                className="inline-flex items-center rounded-[8px] border border-line bg-canvas"
                role="group"
                aria-label="Navigasi kejadian"
              >
                <button
                  type="button"
                  onClick={onPrev}
                  aria-label="Kejadian sebelumnya ([)"
                  title="Sebelumnya ([)"
                  className="grid h-8 w-8 place-items-center text-ash hover:text-brand"
                >
                  <ChevronLeft size={15} aria-hidden />
                </button>
                <span className="mono-num border-x border-line px-2 text-[11px] font-semibold text-ink">
                  {index + 1}/{total}
                </span>
                <button
                  type="button"
                  onClick={onNext}
                  aria-label="Kejadian berikutnya (])"
                  title="Berikutnya (])"
                  className="grid h-8 w-8 place-items-center text-ash hover:text-brand"
                >
                  <ChevronRight size={15} aria-hidden />
                </button>
              </div>
            ) : null}
            <button
              type="button"
              aria-pressed={isWatched}
              aria-label={isWatched ? `Hapus ${item.name} dari pantauan` : `Simpan ${item.name} ke pantauan`}
              title={isWatched ? "Hapus dari pantauan" : "Simpan ke pantauan"}
              onClick={() => toggle(item.id)}
              className={`grid h-9 w-9 shrink-0 place-items-center rounded-[8px] border transition-colors ${
                isWatched
                  ? "border-brand bg-brand text-brand-fg"
                  : "border-line bg-surface text-ash hover:border-brand/50 hover:text-brand"
              }`}
            >
              <Star size={15} fill={isWatched ? "currentColor" : "none"} aria-hidden />
            </button>
          </div>
        </div>

        <h2 className="mt-2 font-heading text-xl font-extrabold leading-snug text-ink">{item.name}</h2>

        <p className="mt-1 flex items-center gap-1.5 text-[13px] text-ash">
          <MapPin size={14} className="shrink-0" aria-hidden />
          <span>
            {item.province}
            {"location" in item ? ` · ${item.location}` : ""}
          </span>
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <HazardStatusBadge level={item.level} label={item.status_label} size="md" />
          {homeKm !== null ? (
            <span className="mono-num inline-flex items-center rounded-full border border-brand-line bg-brand-soft px-2.5 py-1 text-[12px] font-bold text-brand">
              {formatDistance(homeKm)} dari rumah
            </span>
          ) : null}
        </div>
        <p className="mt-2 text-[13px] leading-snug text-ash">{hazardPlainSummary(item.level)}</p>
      </header>

      <div className="space-y-3.5 px-4 py-3.5">
        {radiusAssessment ? (
          <div className={`rounded-[12px] border p-3.5 ${radiusAssessment.tone}`}>
            <p className="text-[12.5px] font-bold">{radiusAssessment.title}</p>
            <p className="mt-1 text-[13px] leading-relaxed text-ink">{radiusAssessment.text}</p>
          </div>
        ) : null}

        {/* Prioritas utama bagi orang umum: apa yang harus dilakukan */}
        <div className="rounded-[12px] border border-brand-line bg-brand-soft p-3.5">
          <p className="text-[12.5px] font-bold text-brand">Saran tindakan dari sumber</p>
          <p className="mt-1 text-[14px] leading-relaxed text-ink">{item.recommendation}</p>
        </div>

        {/* Fakta ringkas yang mudah dipindai */}
        <div className="grid grid-cols-2 gap-2">
          {item.kind === "volcano" ? (
            <>
              <FactTile
                label="Radius acuan aman"
                value={item.safe_radius_km !== null ? `${item.safe_radius_km} km dari puncak` : "Ikuti laporan PVMBG"}
                hint="Acuan umum PVMBG"
              />
              <FactTile label="Ketinggian puncak" value={`${item.elevation_m.toLocaleString("id-ID")} mdpl`} />
            </>
          ) : null}

          {item.kind === "earthquake" ? (
            <>
              <FactTile label="Kekuatan gempa" value={formatMagnitude(item.magnitude)} />
              <FactTile label="Kedalaman" value={`${item.depth_km.toLocaleString("id-ID")} km`} />
              <FactTile label="Dirasakan" value={item.felt} />
              <FactTile label="Potensi tsunami" value={item.tsunami_potential} />
            </>
          ) : null}

          {item.kind === "tsunami" ? (
            <>
              <FactTile label="Status potensi" value={item.potential} />
              <FactTile
                label="Tinggi gelombang"
                value={item.wave_height_m !== null ? `${item.wave_height_m.toLocaleString("id-ID")} meter` : "Tidak tercatat"}
              />
            </>
          ) : null}

          {item.kind === "ground_movement" ? (
            <>
              <FactTile label="Jenis kejadian" value={item.movement_type} />
              <FactTile label="Lokasi terdampak" value={item.location} />
            </>
          ) : null}

          {item.kind === "tornado" ? (
            <>
              <FactTile label="Kecepatan angin" value={`${item.max_wind_kmh.toLocaleString("id-ID")} km/jam`} />
              <FactTile
                label="Area dampak sumber"
                value={item.damage_radius_km !== null ? `${item.damage_radius_km} km` : "Tidak dicantumkan"}
              />
            </>
          ) : null}
        </div>

        <div>
          <p className="text-[12.5px] font-bold text-ink">Keterangan kejadian</p>
          <p className="mt-1 text-[13.5px] leading-relaxed text-ash">{cleanDescription}</p>
          {reportUrl ? (
            <a
              href={reportUrl}
              target="_blank"
              rel="noreferrer noopener"
              className="mt-2 inline-flex items-center gap-1 text-[12.5px] font-semibold text-brand underline hover:text-brand-hover"
            >
              Baca laporan resmi PVMBG <ExternalLink size={12} aria-hidden />
            </a>
          ) : null}
          {item.kind === "tornado" ? (
            <p className="mt-2 rounded-[10px] border border-line bg-inset px-3 py-2 text-[12px] text-ash">
              Pemantauan cuaca resmi berada di BMKG. Informasi puting beliung ini adalah data demonstrasi.
            </p>
          ) : null}
        </div>

        {/* Tombol aksi jelas & besar */}
        <div className="flex flex-wrap gap-2 pt-1">
          <Link
            href={`/panduan#${item.kind}`}
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-[10px] border border-brand bg-brand px-3.5 text-[13.5px] font-semibold text-brand-fg transition-colors hover:bg-brand-hover"
          >
            <BookOpen size={15} aria-hidden /> Panduan Selamat
          </Link>
          <button
            type="button"
            onClick={() => void copySummary()}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[10px] border border-line bg-surface px-3.5 text-[13.5px] font-semibold text-ink transition-colors hover:border-brand/50 hover:bg-inset"
          >
            {copied ? <Check size={15} className="text-hazard-1" aria-hidden /> : <Share2 size={15} aria-hidden />}
            {copied ? "Tersalin" : "Bagikan"}
          </button>
          <a
            href={osmUrl}
            target="_blank"
            rel="noreferrer noopener"
            aria-label={`Buka lokasi ${item.name} di OpenStreetMap (tab baru)`}
            className="inline-flex min-h-11 items-center justify-center gap-1 rounded-[10px] border border-line bg-surface px-3 text-[13px] font-semibold text-ash transition-colors hover:border-brand/50 hover:text-ink"
          >
            Peta <ExternalLink size={13} aria-hidden />
          </a>
        </div>

        <p className="border-t border-line pt-2.5 text-[11.5px] leading-snug text-ash">
          Koordinat: <span className="mono-num text-ink">{formatCoord(item.lat, item.lng)}</span> · Status ditampilkan
          apa adanya dari sumber data.
        </p>
      </div>
    </article>
  );
}
