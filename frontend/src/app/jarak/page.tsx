"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import type { HazardData, HazardItem, HazardKind } from "@loka/shared";
import { HAZARD_KIND_LABEL, HAZARD_KINDS, ROUTE_STATUS_LABEL } from "@loka/shared";
import { Info, LocateFixed, MapPin, Navigation, Tent, Trash2 } from "lucide-react";
import { useHazards } from "@/lib/hazards";
import { usePoskos } from "@/lib/poskos";
import { useHomeLocation } from "@/lib/use-home";
import { haversineKm, type LatLng } from "@/lib/geo";
import { formatDistance } from "@/lib/format";
import { Checklist } from "@/components/checklist";
import { ComplianceMetadataBar } from "@/components/compliance-metadata-bar";
import { HazardStatusBadge } from "@/components/hazard-status-badge";
import { HazardSourceLine } from "@/components/hazard-source-line";
import { AlertNote, EmptyState, Field, TextInput, buttonClass } from "@/components/ui";

const HazardMap = dynamic(() => import("@/components/hazard-map").then((m) => m.HazardMap), {
  ssr: false,
  loading: () => (
    <div className="grid h-[420px] place-items-center border border-line bg-map-bg lg:h-[540px]">
      <span className="font-mono text-xs text-ash">Memuat peta…</span>
    </div>
  ),
});

const CITY_PRESETS: { name: string; lat: number; lng: number }[] = [
  { name: "Yogyakarta", lat: -7.7956, lng: 110.3695 },
  { name: "Bandung", lat: -6.9175, lng: 107.6191 },
  { name: "Padang", lat: -0.9471, lng: 100.4172 },
  { name: "Palu", lat: -0.8917, lng: 119.8707 },
  { name: "Manado", lat: 1.4748, lng: 124.8421 },
  { name: "Denpasar", lat: -8.6705, lng: 115.2126 },
];

function itemsFor(data: HazardData, kind: HazardKind): HazardItem[] {
  if (kind === "volcano") return data.volcanoes;
  if (kind === "earthquake") return data.earthquakes;
  if (kind === "tsunami") return data.tsunamis;
  if (kind === "ground_movement") return data.ground_movements;
  if (kind === "tornado") return data.tornadoes;
  return [];
}

interface Nearest {
  kind: HazardKind;
  item: HazardItem;
  km: number;
}

export default function RadarPage() {
  const { data, meta, loading, error } = useHazards();
  const { poskos } = usePoskos();
  const { home, loaded, setHome, clearHome } = useHomeLocation();
  const [picked, setPicked] = useState<LatLng | null>(null);
  const [label, setLabel] = useState("Lokasi rumah");
  const [pickMode, setPickMode] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [activeKind, setActiveKind] = useState<HazardKind>("volcano");
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (home) setLabel((prev) => (prev === "Lokasi rumah" ? home.label : prev));
  }, [home]);

  const point = picked ?? home;

  const nearest = useMemo<Nearest[]>(() => {
    if (!data || !point) return [];
    return HAZARD_KINDS.map((kind) => {
      const candidates = itemsFor(data, kind)
        .map((item) => ({ kind, item, km: haversineKm(point, { lat: item.lat, lng: item.lng }) }))
        .sort((a, b) => a.km - b.km);
      return candidates[0];
    }).filter((v): v is Nearest => Boolean(v));
  }, [data, point]);

  const nearestPosko = useMemo(() => {
    if (!point || poskos.length === 0) return null;
    const ranked = poskos
      .map((posko) => ({ posko, km: haversineKm(point, { lat: posko.lat, lng: posko.lng }) }))
      .sort((a, b) => a.km - b.km);
    return ranked[0] ?? null;
  }, [point, poskos]);

  const nearestByKind = useMemo(() => {
    const map = new Map<HazardKind, Nearest>();
    for (const entry of nearest) map.set(entry.kind, entry);
    return map;
  }, [nearest]);

  const savePoint = () => {
    if (!picked) {
      setNotice("Pilih titik di peta, pilih kota cepat, atau gunakan lokasi perangkat terlebih dahulu.");
      return;
    }
    setHome(picked, label || "Lokasi rumah");
    setPicked(null);
    setPickMode(false);
    setNotice("Lokasi rumah tersimpan di perangkat ini.");
  };

  const applyPreset = (preset: (typeof CITY_PRESETS)[number]) => {
    setPicked({ lat: preset.lat, lng: preset.lng });
    setLabel(`Area ${preset.name}`);
    setPickMode(false);
    setGeoError(null);
    setNotice(`Titik pratinjau diarahkan ke ${preset.name}. Klik Simpan lokasi jika ingin menjadikannya lokasi rumah.`);
  };

  const useGeolocation = () => {
    setGeoError(null);
    setNotice(null);
    if (!("geolocation" in navigator)) {
      setGeoError("Browser ini tidak mendukung geolokasi.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const loc = { lat: position.coords.latitude, lng: position.coords.longitude };
        setPicked(loc);
        setLabel("Lokasi perangkat");
        setNotice("Lokasi perangkat diperoleh. Klik Simpan lokasi untuk memakai di Kartu Siaga.");
      },
      (err) => {
        setGeoError(
          err.code === err.PERMISSION_DENIED
            ? "Izin lokasi ditolak. Anda tetap dapat memilih titik di peta."
            : "Lokasi tidak dapat dibaca. Pilih titik secara manual di peta.",
        );
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 },
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2 border-b border-line pb-3">
        <div>
          <h1 className="font-heading text-2xl font-extrabold leading-none sm:text-3xl">Hitung Jarak &amp; Siapkan Aksi</h1>
          <p className="mt-1.5 max-w-2xl text-[13px] leading-snug text-ash">
            Pilih lokasi rumah untuk melihat jarak garis lurus ke titik bahaya dan posko terdekat, lalu isi ceklis
            mitigasi per jenis bahaya.
          </p>
        </div>
        <span className="rounded-full border border-hazard-2/40 bg-tone-warning px-3 py-1 text-[12px] font-semibold text-hazard-2">
          Jarak garis lurus, bukan zona aman resmi
        </span>
      </div>

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_420px]">
        <div className="space-y-2">
          <HazardMap
            items={data ? HAZARD_KINDS.flatMap((kind) => itemsFor(data, kind)) : []}
            activeKinds={[...HAZARD_KINDS]}
            selectedId={null}
            onSelect={(item) => setActiveKind(item.kind)}
            poskos={poskos}
            showPoskos
            home={point}
            showRings
            pickMode={pickMode}
            onPick={(loc) => {
              if (!pickMode) return;
              setPicked(loc);
              setNotice(null);
            }}
            showLegend={false}
            className="h-[360px] lg:h-[540px]"
          />

          <div className="panel space-y-2.5 p-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                className={buttonClass(pickMode ? "primary" : "secondary")}
                onClick={() => setPickMode((v) => !v)}
              >
                <MapPin size={14} aria-hidden /> {pickMode ? "Klik peta untuk memilih…" : "Pilih titik di peta"}
              </button>
              <button type="button" className={buttonClass("secondary")} onClick={useGeolocation}>
                <LocateFixed size={14} aria-hidden /> Gunakan lokasi perangkat
              </button>
              {home ? (
                <button
                  type="button"
                  onClick={() => {
                    clearHome();
                    setPicked(null);
                    setNotice("Lokasi rumah tersimpan telah dihapus.");
                  }}
                  className={buttonClass("ghost", "text-xs text-ash hover:text-hazard-4")}
                >
                  <Trash2 size={13} aria-hidden /> Hapus lokasi
                </button>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 border-t border-line/70 pt-2.5">
              <span className="text-[12px] font-semibold text-ash">Pilih cepat area:</span>
              {CITY_PRESETS.map((city) => (
                <button
                  key={city.name}
                  type="button"
                  onClick={() => applyPreset(city)}
                  className="min-h-9 rounded-full border border-line bg-canvas px-3 text-[12px] font-semibold text-ink transition-colors hover:border-brand hover:bg-brand-soft hover:text-brand lg:min-h-8"
                >
                  {city.name}
                </button>
              ))}
            </div>

            <div className="grid gap-2 sm:grid-cols-[1fr_auto] sm:items-end">
              <Field label="Nama lokasi" hint="Contoh: Rumah RW 04, Desa Sumber.">
                <TextInput value={label} onChange={(e) => setLabel(e.target.value)} maxLength={80} />
              </Field>
              <button type="button" className={buttonClass("primary")} onClick={savePoint} disabled={!picked}>
                Simpan lokasi
              </button>
            </div>

            {picked ? (
              <p className="mono-num text-[11px] text-ash">
                Titik dipilih: {picked.lat.toFixed(5)}, {picked.lng.toFixed(5)}
              </p>
            ) : home ? (
              <p className="mono-num text-[11px] text-ash">
                Tersimpan: {home.label} ({home.lat.toFixed(5)}, {home.lng.toFixed(5)})
              </p>
            ) : null}
            {geoError ? <AlertNote tone="warning">{geoError}</AlertNote> : null}
            {notice ? <AlertNote>{notice}</AlertNote> : null}
            <p className="flex items-start gap-1 text-[11px] leading-snug text-ash">
              <Info size={12} className="mt-0.5 shrink-0" aria-hidden />
              Lokasi hanya disimpan di localStorage perangkat dan tidak dikirim ke server. Jarak dihitung Haversine
              (garis lurus), bukan jarak tempuh darat.
            </p>
          </div>
        </div>

        <aside className="space-y-2">
          {meta ? <ComplianceMetadataBar meta={meta} compact /> : null}

          {loaded && !point ? (
            <EmptyState title="Lokasi rumah belum dipilih">
              Klik tombol <span className="font-semibold text-ink">Pilih titik di peta</span>, pilih area cepat, atau
              gunakan lokasi perangkat untuk mulai menghitung jarak.
            </EmptyState>
          ) : null}

          {nearestPosko ? (
            <article className="panel border-brand-line bg-brand-soft p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-brand">
                  <Tent size={14} aria-hidden /> Posko relawan terdekat
                </span>
                <span className="mono-num font-heading text-base font-extrabold text-brand">
                  {formatDistance(nearestPosko.km)}
                </span>
              </div>
              <p className="mt-1 font-heading text-[15px] font-bold leading-tight text-ink">{nearestPosko.posko.name}</p>
              <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1 text-[12.5px] text-ash">
                <span>
                  {nearestPosko.posko.village} · Jalur {ROUTE_STATUS_LABEL[nearestPosko.posko.route_status]}
                </span>
                <Link
                  href={`/posko?pilih=${encodeURIComponent(nearestPosko.posko.id)}`}
                  className="font-semibold text-brand underline hover:text-brand-hover"
                >
                  Lihat posko
                </Link>
              </div>
            </article>
          ) : null}

          {point && nearest.length > 0 ? (
            <div className="space-y-1.5">
              <div className="flex items-baseline justify-between">
                <h2 className="font-heading text-sm font-bold">Bahaya terdekat per jenis</h2>
                <span className="font-mono text-[9px] uppercase tracking-wide text-ash">Haversine</span>
              </div>
              {nearest.map(({ kind, item, km }) => (
                <article key={kind} className={`panel p-2.5 transition-colors ${activeKind === kind ? "border-ink" : ""}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-ash">{HAZARD_KIND_LABEL[kind]}</span>
                    <span className="mono-num font-heading text-base font-bold">{formatDistance(km)}</span>
                  </div>
                  <p className="mt-0.5 font-heading text-[13px] font-bold leading-tight">{item.name}</p>
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-1">
                    <HazardStatusBadge level={item.level} label={item.status_label} size="sm" />
                    <button
                      type="button"
                      className="inline-flex min-h-11 items-center font-mono text-[10px] font-semibold uppercase tracking-wide text-ink underline decoration-line underline-offset-2"
                      onClick={() => setActiveKind(kind)}
                    >
                      Ceklis ini
                    </button>
                  </div>
                  {kind === "volcano" && item.kind === "volcano" && item.safe_radius_km !== null ? (
                    <p className="mt-1 text-[11px] text-ash">
                      Radius rekomendasi sumber: <span className="mono-num font-semibold text-ink">{item.safe_radius_km} km</span>.
                      Jarak Anda diukur dari titik puncak, bukan dari batas zona resmi.
                    </p>
                  ) : null}
                  {kind === "tsunami" ? (
                    <p className="mt-1 text-[11px] text-ash">
                      Titik acuan adalah pusat wilayah pemantauan, bukan garis pantai terdekat.
                    </p>
                  ) : null}
                  {kind === "tornado" ? (
                    <p className="mt-1 text-[11px] text-ash">
                      Titik acuan adalah pusat jalur dampak, bukan batas zona aman. Pantau BMKG untuk peringatan cuaca resmi.
                    </p>
                  ) : null}
                  {meta ? (
                    <div className="mt-1 border-t border-line/70 pt-1">
                      <HazardSourceLine meta={meta} />
                    </div>
                  ) : null}
                </article>
              ))}
            </div>
          ) : null}

          {loading && !data ? <AlertNote>Memuat data bahaya…</AlertNote> : null}
          {error ? <AlertNote tone="warning">{error}</AlertNote> : null}
        </aside>
      </div>

      <div className="flex flex-wrap gap-1.5 border-t border-line pt-3" aria-label="Pilih jenis ceklis">
        {HAZARD_KINDS.map((kind) => (
          <button
            key={kind}
            type="button"
            aria-pressed={activeKind === kind}
            onClick={() => setActiveKind(kind)}
            className={`inline-flex min-h-11 items-center rounded-full border px-3.5 text-[13px] font-semibold transition-colors ${
              activeKind === kind ? "border-brand bg-brand text-brand-fg" : "border-line bg-surface text-ash hover:border-brand/40 hover:text-ink"
            }`}
          >
            <Navigation size={12} className="mr-1" aria-hidden />
            {HAZARD_KIND_LABEL[kind]}
            {nearestByKind.get(kind) ? (
              <span className="mono-num ml-1.5 text-[10px] opacity-80">{formatDistance(nearestByKind.get(kind)!.km)}</span>
            ) : null}
          </button>
        ))}
      </div>

      <Checklist kind={activeKind} />
    </div>
  );
}
