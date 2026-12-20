"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import type { Posko } from "@loka/shared";
import { ROUTE_STATUS_LABEL } from "@loka/shared";
import {
  ChevronRight,
  ExternalLink,
  Map as MapIcon,
  MapPin,
  Package,
  Phone,
  Tent,
  Users,
} from "lucide-react";
import { usePoskos } from "@/lib/poskos";
import { useHomeLocation } from "@/lib/use-home";
import { haversineKm } from "@/lib/geo";
import { formatCoord, formatDateTimeWib, formatDistance } from "@/lib/format";
import { PoskoMetaLine } from "./posko-meta-line";
import { AlertNote, EmptyState, Select, TextInput, buttonClass } from "./ui";

const HazardMap = dynamic(() => import("./hazard-map").then((m) => m.HazardMap), {
  ssr: false,
  loading: () => (
    <div className="grid h-[300px] place-items-center border border-line bg-map-bg">
      <span className="font-mono text-xs text-ash">Memuat peta posko…</span>
    </div>
  ),
});

const ROUTE_TONE: Record<Posko["route_status"], string> = {
  terbuka: "border-hazard-1/40 bg-tone-success text-hazard-1",
  terbatas: "border-hazard-2/40 bg-tone-warning text-hazard-2",
  tertutup: "border-hazard-4/40 bg-tone-danger text-hazard-4",
};

type PoskoSort = "updated" | "capacity" | "nearest";

function PoskoDirectoryInner() {
  const searchParams = useSearchParams();
  const { poskos, meta, loading, error, fromCache } = usePoskos();
  const { home } = useHomeLocation();
  const [query, setQuery] = useState("");
  const [route, setRoute] = useState<"semua" | Posko["route_status"]>("semua");
  const [sortBy, setSortBy] = useState<PoskoSort>("updated");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showMap, setShowMap] = useState(true);
  const [focusTrigger, setFocusTrigger] = useState(0);

  useEffect(() => {
    const paramId = searchParams.get("pilih");
    if (paramId && poskos.some((p) => p.id === paramId)) {
      setSelectedId(paramId);
      setFocusTrigger((n) => n + 1);
    }
  }, [searchParams, poskos]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = poskos.filter((posko) => {
      if (route !== "semua" && posko.route_status !== route) return false;
      if (!q) return true;
      return `${posko.name} ${posko.village} ${posko.logistics_needs ?? ""}`.toLowerCase().includes(q);
    });
    return [...list].sort((a, b) => {
      if (sortBy === "nearest" && home) {
        return haversineKm(home, { lat: a.lat, lng: a.lng }) - haversineKm(home, { lat: b.lat, lng: b.lng });
      }
      if (sortBy === "capacity") return b.capacity - a.capacity;
      return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
    });
  }, [poskos, query, route, sortBy, home]);

  const selected = filtered.find((posko) => posko.id === selectedId) ?? filtered[0] ?? null;

  const selectPosko = (id: string) => {
    setSelectedId(id);
    setFocusTrigger((n) => n + 1);
  };

  return (
    <div className="grid gap-3 lg:grid-cols-[380px_minmax(0,1fr)]">
      <aside className="space-y-2">
        <div className="panel space-y-2 p-2.5">
          <TextInput
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari posko, desa, atau logistik…"
            aria-label="Cari posko"
          />
          <div className="grid grid-cols-2 gap-2">
            <Select value={route} onChange={(e) => setRoute(e.target.value as typeof route)} aria-label="Filter status jalur">
              <option value="semua">Semua jalur</option>
              <option value="terbuka">Terbuka</option>
              <option value="terbatas">Terbatas</option>
              <option value="tertutup">Tertutup</option>
            </Select>
            <Select value={sortBy} onChange={(e) => setSortBy(e.target.value as PoskoSort)} aria-label="Urutkan posko">
              <option value="updated">Terbaru</option>
              <option value="capacity">Kapasitas terbesar</option>
              {home ? <option value="nearest">Terdekat dari rumah</option> : null}
            </Select>
          </div>
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <span className="text-[12px] font-medium text-ash">
              {filtered.length} dari {poskos.length} posko
            </span>
            <button
              type="button"
              onClick={() => setShowMap((v) => !v)}
              aria-pressed={showMap}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-[8px] border border-line bg-canvas px-3 text-[12px] font-semibold text-ink hover:border-brand/50 hover:text-brand"
            >
              <MapIcon size={13} aria-hidden /> {showMap ? "Sembunyikan peta" : "Tampilkan peta"}
            </button>
          </div>
          {fromCache ? <AlertNote tone="warning">{error}</AlertNote> : null}
          {!fromCache && error ? <AlertNote tone="warning">{error}</AlertNote> : null}
        </div>

        {loading && poskos.length === 0 ? (
          <div className="space-y-1.5">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-20 animate-pulse border border-line bg-surface" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState title="Belum ada posko">
            {poskos.length === 0
              ? "Belum ada posko terdaftar. Relawan dapat menambahkan posko melalui halaman kelola."
              : "Tidak ada posko yang cocok dengan filter."}
          </EmptyState>
        ) : (
          <ul className="space-y-1.5">
            {filtered.map((posko) => {
              const active = selected?.id === posko.id;
              const km = home ? haversineKm(home, { lat: posko.lat, lng: posko.lng }) : null;
              return (
                <li key={posko.id}>
                  <button
                    type="button"
                    onClick={() => selectPosko(posko.id)}
                    aria-pressed={active}
                    className={`w-full rounded-[12px] border px-3.5 py-3 text-left transition-colors ${
                      active
                        ? "border-brand bg-brand-soft/65"
                        : "border-line bg-surface hover:border-brand/40"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-ash">
                        <Tent size={13} className="text-brand" aria-hidden />
                        <span>{posko.capacity.toLocaleString("id-ID")} orang</span>
                        {km !== null ? <span className="mono-num font-bold text-brand">· {formatDistance(km)}</span> : null}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${ROUTE_TONE[posko.route_status]}`}
                      >
                        Jalur {ROUTE_STATUS_LABEL[posko.route_status]}
                      </span>
                    </div>
                    <p className="mt-1 truncate font-heading text-[15px] font-bold text-ink">{posko.name}</p>
                    <p className="truncate text-[12.5px] text-ash">{posko.village}</p>
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {meta ? (
          <div className="border border-line bg-surface p-2.5">
            <PoskoMetaLine meta={meta} />
          </div>
        ) : null}
      </aside>

      <section className="min-w-0 space-y-3" aria-label="Peta dan detail posko">
        {showMap && filtered.length > 0 ? (
          <HazardMap
            items={[]}
            activeKinds={[]}
            selectedId={null}
            onSelect={() => {}}
            poskos={filtered}
            showPoskos
            selectedPoskoId={selected?.id ?? null}
            onSelectPosko={(p) => setSelectedId(p.id)}
            home={home}
            showLegend={false}
            focusTrigger={focusTrigger}
            className="h-[260px] lg:h-[320px]"
          />
        ) : null}

        {selected ? (
          <article className="panel overflow-hidden">
            <header className="border-b border-line px-3.5 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-ash">
                  <Tent size={13} aria-hidden /> Posko relawan
                </span>
                <span
                  className={`rounded-full border px-3 py-0.5 text-[12px] font-semibold ${ROUTE_TONE[selected.route_status]}`}
                >
                  Jalur {ROUTE_STATUS_LABEL[selected.route_status]}
                </span>
              </div>
              <h2 className="mt-1.5 font-heading text-xl font-bold leading-tight">{selected.name}</h2>
              <p className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-ash">
                <span className="inline-flex items-center gap-1">
                  <MapPin size={12} aria-hidden /> {selected.village}
                </span>
                <span className="mono-num">· {formatCoord(selected.lat, selected.lng)}</span>
                {home ? (
                  <span className="mono-num font-semibold text-ink">
                    · {formatDistance(haversineKm(home, { lat: selected.lat, lng: selected.lng }))} dari rumah
                  </span>
                ) : null}
              </p>
            </header>

            <dl className="grid gap-x-5 px-3.5 py-2 sm:grid-cols-2">
              <div className="border-t border-line py-2 first:border-t-0">
                <dt className="eyebrow">Kapasitas</dt>
                <dd className="mono-num mt-0.5 inline-flex items-center gap-1 text-[13px]">
                  <Users size={13} aria-hidden /> {selected.capacity.toLocaleString("id-ID")} orang
                </dd>
              </div>
              <div className="border-t border-line py-2 first:border-t-0">
                <dt className="eyebrow">Kontak</dt>
                <dd className="mono-num mt-0.5 inline-flex items-center gap-1.5 text-[13px]">
                  <Phone size={13} aria-hidden />
                  {selected.contact ? (
                    <a href={`tel:${selected.contact.replace(/[^0-9+]/g, "")}`} className="underline decoration-line underline-offset-2 hover:text-ink">
                      {selected.contact}
                    </a>
                  ) : (
                    "-"
                  )}
                </dd>
              </div>
              <div className="border-t border-line py-2">
                <dt className="eyebrow">Kebutuhan logistik</dt>
                <dd className="mt-0.5 inline-flex items-start gap-1 text-[13px]">
                  <Package size={13} className="mt-0.5 shrink-0" aria-hidden /> {selected.logistics_needs || "-"}
                </dd>
              </div>
              <div className="border-t border-line py-2">
                <dt className="eyebrow">Diperbarui</dt>
                <dd className="mono-num mt-0.5 text-[13px]">{formatDateTimeWib(selected.updated_at)}</dd>
              </div>
            </dl>

            <div className="flex flex-wrap gap-2 border-t border-line px-3.5 py-2.5">
              <a
                href={`https://www.openstreetmap.org/?mlat=${selected.lat}&mlon=${selected.lng}#map=14/${selected.lat}/${selected.lng}`}
                target="_blank"
                rel="noreferrer noopener"
                className={buttonClass("secondary", "min-h-10 px-3 text-xs")}
              >
                Buka lokasi di OpenStreetMap <ExternalLink size={12} aria-hidden />
              </a>
              {selected.contact ? (
                <a
                  href={`tel:${selected.contact.replace(/[^0-9+]/g, "")}`}
                  className={buttonClass("primary", "min-h-10 px-3 text-xs")}
                >
                  <Phone size={12} aria-hidden /> Hubungi posko
                </a>
              ) : null}
            </div>

            {selected.photos.length > 0 ? (
              <div className="border-t border-line px-3.5 py-2.5">
                <p className="eyebrow">Foto kondisi</p>
                <ul className="mt-1.5 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                  {selected.photos.map((photo) => (
                    <li key={photo.id} className="border border-line bg-canvas">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photo.url}
                        alt={`Foto ${selected.name}`}
                        width={320}
                        height={180}
                        className="h-28 w-full object-cover"
                        loading="lazy"
                      />
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-canvas px-3.5 py-2">
              <p className="text-[10px] leading-snug text-ash">
                Pemilik: <span className="font-semibold text-ink">{selected.owner_name}</span>. Data posko diisi relawan,
                bukan data resmi PVMBG.
              </p>
              {meta ? <span className="mono-num text-[10px] text-ash">Cache {formatDateTimeWib(meta.cached_at)}</span> : null}
            </footer>
          </article>
        ) : (
          <EmptyState title="Pilih posko">
            Pilih salah satu posko di daftar untuk melihat kapasitas, jalur, dan kebutuhan logistik.
            <p className="mt-2 inline-flex items-center gap-1 text-xs text-ash">
              <ChevronRight size={12} aria-hidden /> Data dari relawan LOKA-SIAGA.
            </p>
          </EmptyState>
        )}
      </section>
    </div>
  );
}

export function PoskoDirectory() {
  return (
    <Suspense
      fallback={
        <div className="grid min-h-[280px] place-items-center border border-line bg-surface">
          <p className="font-mono text-xs text-ash">Memuat direktori posko…</p>
        </div>
      }
    >
      <PoskoDirectoryInner />
    </Suspense>
  );
}
