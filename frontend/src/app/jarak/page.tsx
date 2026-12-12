"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import type { HazardData, HazardItem, HazardKind } from "@loka/shared";
import { HAZARD_KIND_LABEL, HAZARD_KINDS } from "@loka/shared";
import { LocateFixed, MapPin, Navigation, Info } from "lucide-react";
import { useHazards } from "@/lib/hazards";
import { useHomeLocation } from "@/lib/use-home";
import { haversineKm, type LatLng } from "@/lib/geo";
import { formatDistance } from "@/lib/format";
import { Checklist } from "@/components/checklist";
import { ComplianceMetadataBar } from "@/components/compliance-metadata-bar";
import { HazardStatusBadge } from "@/components/hazard-status-badge";
import { HazardSourceLine } from "@/components/hazard-source-line";
import { Field, TextInput, buttonClass, AlertNote, EmptyState } from "@/components/ui";

const HazardMap = dynamic(() => import("@/components/hazard-map").then((m) => m.HazardMap), {
  ssr: false,
  loading: () => <div className="grid h-[420px] place-items-center border border-line bg-[#e6e2d8] lg:h-[540px]"><span className="font-mono text-xs text-ash">Memuat peta…</span></div>,
});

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
  const { home, loaded, setHome } = useHomeLocation();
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

  const nearestByKind = useMemo(() => {
    const map = new Map<HazardKind, Nearest>();
    for (const entry of nearest) map.set(entry.kind, entry);
    return map;
  }, [nearest]);

  const savePoint = () => {
    if (!picked) {
      setNotice("Pilih titik di peta atau gunakan lokasi perangkat terlebih dahulu.");
      return;
    }
    setHome(picked, label || "Lokasi rumah");
    setPicked(null);
    setPickMode(false);
    setNotice("Lokasi rumah tersimpan di perangkat ini.");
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
          <p className="eyebrow">Radar jarak · aksi personal</p>
          <h1 className="mt-1 font-heading text-2xl font-extrabold leading-none sm:text-3xl">Hitung Jarak &amp; Siapkan Aksi</h1>
          <p className="mt-1.5 max-w-2xl text-[13px] leading-snug text-ash">
            Pilih lokasi rumah untuk melihat jarak garis lurus ke titik bahaya terdekat, lalu isi ceklis mitigasi per jenis
            bahaya.
          </p>
        </div>
        <span className="border border-[#b45309] bg-surface px-2 py-1 font-mono text-[10px] font-semibold uppercase tracking-wide text-[#7c3a06]">
          Jarak bukan zona aman resmi
        </span>
      </div>

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_420px]">
        <div className="space-y-2">
          <HazardMap
            items={data ? HAZARD_KINDS.flatMap((kind) => itemsFor(data, kind)) : []}
            activeKinds={[...HAZARD_KINDS]}
            selectedId={null}
            onSelect={(item) => setActiveKind(item.kind)}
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

          <div className="panel space-y-2 p-3">
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" className={buttonClass(pickMode ? "primary" : "secondary")} onClick={() => setPickMode((v) => !v)}>
                <MapPin size={14} aria-hidden /> {pickMode ? "Klik peta untuk memilih…" : "Pilih titik di peta"}
              </button>
              <button type="button" className={buttonClass("secondary")} onClick={useGeolocation}>
                <LocateFixed size={14} aria-hidden /> Gunakan lokasi perangkat
              </button>
              {home ? (
                <span className="font-mono text-[10px] text-ash">
                  Tersimpan: {home.lat.toFixed(5)}, {home.lng.toFixed(5)}
                </span>
              ) : null}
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
              Klik tombol <span className="font-semibold text-ink">Pilih titik di peta</span> atau gunakan lokasi perangkat
              untuk mulai menghitung jarak.
            </EmptyState>
          ) : null}

          {point && nearest.length > 0 ? (
            <div className="space-y-1.5">
              <div className="flex items-baseline justify-between">
                <h2 className="font-heading text-sm font-bold">Bahaya terdekat per jenis</h2>
                <span className="font-mono text-[9px] uppercase tracking-wide text-ash">Haversine</span>
              </div>
              {nearest.map(({ kind, item, km }) => (
                <article key={kind} className={`panel p-2.5 ${activeKind === kind ? "border-ink" : ""}`}>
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
                  {meta ? <div className="mt-1 border-t border-line/70 pt-1"><HazardSourceLine meta={meta} /></div> : null}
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
            className={`inline-flex min-h-11 items-center border px-3 text-xs font-medium ${
              activeKind === kind ? "border-ink bg-ink text-canvas" : "border-line bg-surface text-ash hover:text-ink"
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
