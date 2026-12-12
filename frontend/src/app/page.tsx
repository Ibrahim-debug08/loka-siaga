"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import type { HazardData, HazardItem, HazardKind } from "@loka/shared";
import { HAZARD_KIND_LABEL, HAZARD_KINDS } from "@loka/shared";
import { ChevronDown, ChevronUp, RefreshCw, Star, TriangleAlert } from "lucide-react";
import { useHazards } from "@/lib/hazards";
import { formatDateTimeWib, formatDistance } from "@/lib/format";
import { haversineKm, type LatLng } from "@/lib/geo";
import { useHomeLocation } from "@/lib/use-home";
import { useWatchlist } from "@/lib/watchlist";
import { HazardDetail } from "@/components/hazard-detail";
import { ComplianceMetadataBar } from "@/components/compliance-metadata-bar";
import { HazardStatusBadge, hazardColor } from "@/components/hazard-status-badge";
import { HazardKindGlyph } from "@/components/hazard-kind-glyph";
import { EmptyState } from "@/components/ui";

const HazardMap = dynamic(() => import("@/components/hazard-map").then((m) => m.HazardMap), {
  ssr: false,
  loading: () => (
    <div className="grid h-full min-h-[420px] place-items-center bg-[#e6e2d8]">
      <p className="font-mono text-xs text-ash">Memuat peta…</p>
    </div>
  ),
});

function flatten(data: HazardData): HazardItem[] {
  return [
    ...data.volcanoes,
    ...data.earthquakes,
    ...data.tsunamis,
    ...data.ground_movements,
    ...data.tornadoes,
  ];
}

function sortItems(items: HazardItem[]): HazardItem[] {
  return [...items].sort((a, b) => {
    const levelDiff = (b.level ?? 0) - (a.level ?? 0);
    if (levelDiff !== 0) return levelDiff;
    return new Date(b.published_at).getTime() - new Date(a.published_at).getTime();
  });
}

function HazardFilters({
  counts,
  activeKinds,
  onToggle,
  watchCount,
  watchOnly,
  onToggleWatch,
  className = "",
}: {
  counts: Record<HazardKind, number>;
  activeKinds: HazardKind[];
  onToggle: (kind: HazardKind) => void;
  watchCount: number;
  watchOnly: boolean;
  onToggleWatch: () => void;
  className?: string;
}) {
  return (
    <div
      className={`no-scrollbar flex gap-1.5 overflow-x-auto rounded-[2px] border border-line bg-surface/95 p-1 backdrop-blur-[2px] ${className}`}
      role="group"
      aria-label="Filter lapisan bahaya"
    >
      {HAZARD_KINDS.map((kind) => {
        const active = activeKinds.includes(kind);
        return (
          <button
            key={kind}
            type="button"
            aria-pressed={active}
            onClick={() => onToggle(kind)}
            className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[11px] font-semibold transition-colors lg:min-h-10 ${
              active
                ? "border-ink bg-ink text-canvas"
                : "border-transparent bg-transparent text-ash hover:border-line hover:text-ink"
            }`}
          >
            <HazardKindGlyph
              kind={kind}
              size={14}
              className={active ? "text-canvas" : "text-ash"}
            />
            <span className="whitespace-nowrap">{HAZARD_KIND_LABEL[kind]}</span>
            <span className={`mono-num text-[10px] ${active ? "text-canvas/75" : "text-ash"}`}>{counts[kind]}</span>
          </button>
        );
      })}
      <span aria-hidden className="mx-0.5 w-px shrink-0 self-stretch bg-line" />
      <button
        type="button"
        aria-pressed={watchOnly}
        onClick={onToggleWatch}
        className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[11px] font-semibold transition-colors lg:min-h-10 ${
          watchOnly
            ? "border-ink bg-ink text-canvas"
            : "border-transparent bg-transparent text-ash hover:border-line hover:text-ink"
        }`}
      >
        <Star size={14} fill={watchOnly ? "currentColor" : "none"} aria-hidden />
        <span className="whitespace-nowrap">Pantauan</span>
        <span className={`mono-num text-[10px] ${watchOnly ? "text-canvas/75" : "text-ash"}`}>{watchCount}</span>
      </button>
    </div>
  );
}

const RADIUS_OPTIONS = [
  { value: null, label: "Semua" },
  { value: 25, label: "≤25 km" },
  { value: 50, label: "≤50 km" },
  { value: 100, label: "≤100 km" },
] as const;

function RadiusFilter({ value, onChange }: { value: number | null; onChange: (km: number | null) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Filter radius dari lokasi rumah">
      <span className="font-mono text-[9px] uppercase tracking-[0.08em] text-ash">Radius rumah</span>
      {RADIUS_OPTIONS.map((option) => (
        <button
          key={option.label}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={`min-h-11 border px-2 font-mono text-[10px] font-semibold lg:min-h-8 ${
            value === option.value
              ? "border-ink bg-ink text-canvas"
              : "border-line bg-surface text-ash hover:text-ink"
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function EventList({
  items,
  selectedId,
  onSelect,
  idPrefix,
  home = null,
  watched,
  onWatch,
}: {
  items: HazardItem[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  idPrefix: string;
  home?: LatLng | null;
  watched: Set<string>;
  onWatch: (id: string) => void;
}) {
  if (items.length === 0) {
    return <EmptyState title="Tidak ada kejadian pada filter aktif">Aktifkan layer lain, atur radius, atau tambah pantauan.</EmptyState>;
  }
  return (
    <ul className="space-y-1.5" aria-label="Daftar kejadian">
      {items.map((item) => {
        const active = item.id === selectedId;
        const isWatched = watched.has(item.id);
        const km = home ? haversineKm(home, { lat: item.lat, lng: item.lng }) : null;
        return (
          <li
            key={item.id}
            className={`flex items-stretch border bg-surface transition-colors ${
              active ? "border-ink" : "border-line hover:border-ash"
            }`}
          >
            <button
              type="button"
              onClick={() => onSelect(item.id)}
              aria-pressed={active}
              aria-controls={`${idPrefix}-detail`}
              className="flex min-w-0 flex-1 items-stretch gap-2 text-left"
            >
              <span
                aria-hidden
                className="w-1 shrink-0"
                style={{ backgroundColor: hazardColor(item.level) }}
              />
              <span className="flex min-w-0 flex-1 items-center gap-2 px-2 py-1.5">
                <HazardKindGlyph kind={item.kind} size={16} className="shrink-0 text-ash" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-heading text-[13px] font-bold leading-tight">{item.name}</span>
                  <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 font-mono text-[9px] uppercase tracking-[0.06em] text-ash">
                    <span>{HAZARD_KIND_LABEL[item.kind]}</span>
                    {km !== null ? <span className="font-semibold text-ink">{formatDistance(km)}</span> : null}
                    <span>{formatDateTimeWib(item.published_at)}</span>
                  </span>
                </span>
                <HazardStatusBadge level={item.level} label={item.status_label} size="sm" />
              </span>
            </button>
            <button
              type="button"
              onClick={() => onWatch(item.id)}
              aria-pressed={isWatched}
              aria-label={isWatched ? `Hapus ${item.name} dari pantauan` : `Pantau ${item.name}`}
              title={isWatched ? "Hapus dari pantauan" : "Tambah ke pantauan"}
              className={`grid w-11 shrink-0 place-items-center border-l ${
                isWatched ? "text-ink" : "text-ash hover:text-ink"
              }`}
            >
              <Star size={14} fill={isWatched ? "currentColor" : "none"} aria-hidden />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export default function HomePage() {
  const { data, meta, loading, error, reload } = useHazards();
  const { home } = useHomeLocation();
  const { ids: watchIds, watched, toggle: toggleWatch } = useWatchlist();
  const [activeKinds, setActiveKinds] = useState<HazardKind[]>([...HAZARD_KINDS]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [watchOnly, setWatchOnly] = useState(false);
  const [radiusKm, setRadiusKm] = useState<number | null>(null);

  const items = useMemo(() => (data ? flatten(data) : []), [data]);
  const sorted = useMemo(() => sortItems(items), [items]);
  const visible = useMemo(
    () =>
      sorted.filter((item) => {
        if (!activeKinds.includes(item.kind)) return false;
        if (watchOnly && !watched.has(item.id)) return false;
        if (radiusKm !== null && home) {
          return haversineKm(home, { lat: item.lat, lng: item.lng }) <= radiusKm;
        }
        return true;
      }),
    [sorted, activeKinds, watchOnly, watched, radiusKm, home],
  );
  const selected = useMemo(() => items.find((item) => item.id === selectedId) ?? null, [items, selectedId]);

  useEffect(() => {
    if (visible.length === 0) {
      if (selectedId !== null) setSelectedId(null);
      return;
    }
    if (!selectedId || !visible.some((item) => item.id === selectedId)) {
      setSelectedId(visible[0]!.id);
    }
  }, [visible, selectedId]);

  const toggleKind = useCallback((kind: HazardKind) => {
    setActiveKinds((prev) => {
      if (prev.includes(kind)) {
        if (prev.length === 1) return prev; // minimal satu layer aktif
        return prev.filter((k) => k !== kind);
      }
      return [...prev, kind];
    });
  }, []);

  const counts = useMemo(() => {
    const map = {} as Record<HazardKind, number>;
    for (const kind of HAZARD_KINDS) map[kind] = items.filter((item) => item.kind === kind).length;
    return map;
  }, [items]);

  const selectFromSheet = (id: string) => setSelectedId(id);

  return (
    <div className="-mx-3 -mt-3 sm:-mx-4 sm:-mt-4 lg:mx-0 lg:-mt-4">
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_420px] lg:items-start">
        {/* Peta dominan, filter mengambang, sheet khusus seluler. */}
        <div className="relative">
          <div className="relative h-[calc(100dvh_-_112px_-_env(safe-area-inset-bottom))] min-h-[420px] lg:h-[calc(100dvh_-_101px)] lg:min-h-[520px]">
            <HazardMap
              items={visible}
              activeKinds={activeKinds}
              selectedId={selectedId}
              onSelect={(item) => {
                setSelectedId(item.id);
                setSheetOpen(true);
              }}
              filterInset
              className="h-full"
            />

            <div className="pointer-events-none absolute inset-x-0 top-0 z-20 p-2">
              <HazardFilters
                counts={counts}
                activeKinds={activeKinds}
                onToggle={toggleKind}
                watchCount={watchIds.length}
                watchOnly={watchOnly}
                onToggleWatch={() => setWatchOnly((value) => !value)}
                className="pointer-events-auto mx-auto max-w-full"
              />
            </div>

            <button
              type="button"
              onClick={reload}
              className="absolute right-2 top-[68px] z-20 inline-flex h-11 w-11 items-center justify-center border border-line bg-surface text-ink hover:border-ash lg:h-10 lg:w-10"
              aria-label="Muat ulang data bahaya"
            >
              <RefreshCw size={15} aria-hidden />
            </button>

            {error ? (
              <div className="absolute inset-x-2 bottom-2 z-20 flex items-start gap-2 border border-hazard-4 bg-[#fbf0f0]/95 px-3 py-2 text-sm">
                <TriangleAlert size={16} className="mt-0.5 shrink-0 text-hazard-4" aria-hidden />
                <p className="text-xs leading-snug">
                  <span className="font-semibold">Data tidak dapat dimuat.</span> {error}
                </p>
              </div>
            ) : null}
          </div>

          {/* Sheet seluler: tertutup = ringkasan terpilih, terbuka = detail + daftar. */}
          <section
            aria-label="Detail dan daftar kejadian"
            className="fixed inset-x-0 bottom-[calc(56px+env(safe-area-inset-bottom))] z-30 border-t border-line bg-canvas shadow-[0_-6px_20px_rgba(23,23,21,0.08)] lg:hidden"
          >
            <button
              type="button"
              onClick={() => setSheetOpen((open) => !open)}
              aria-expanded={sheetOpen}
              className="flex min-h-[52px] w-full items-center gap-2 px-3 text-left"
            >
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-ash">
                  {sheetOpen ? "Sembunyikan panel" : "Kejadian terpilih"}
                  <span className="mono-num text-ink">({visible.length})</span>
                </span>
                <span className="mt-0.5 block truncate font-heading text-[13px] font-bold leading-tight">
                  {selected ? selected.name : loading ? "Memuat data…" : "Pilih kejadian di peta"}
                </span>
              </span>
              {selected ? <HazardStatusBadge level={selected.level} label={selected.status_label} size="sm" /> : null}
              <span aria-hidden className="text-ash">
                {sheetOpen ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
              </span>
            </button>

            {sheetOpen ? (
              <div className="max-h-[calc(70dvh-52px)] overflow-y-auto overscroll-contain border-t border-line px-3 pb-3 pt-2">
                {meta ? <ComplianceMetadataBar meta={meta} compact /> : null}
                {selected ? (
                  <div id="sheet-detail" className="mt-2">
                    <HazardDetail item={selected} home={home} />
                  </div>
                ) : (
                  <div className="mt-2">
                    <EmptyState title="Belum ada kejadian terpilih">
                      Ketuk penanda pada peta untuk membuka detail sumber.
                    </EmptyState>
                  </div>
                )}
                <div className="mt-3">
                  {home ? <RadiusFilter value={radiusKm} onChange={setRadiusKm} /> : null}
                  <p className="mb-1.5 mt-1 font-mono text-[9px] uppercase tracking-[0.12em] text-ash">
                    Daftar kejadian · urut level lalu waktu
                  </p>
                  <EventList
                    items={visible}
                    selectedId={selectedId}
                    onSelect={selectFromSheet}
                    idPrefix="sheet"
                    home={home}
                    watched={watched}
                    onWatch={toggleWatch}
                  />
                </div>
                <p className="mt-2 text-[10px] leading-snug text-ash">
                  Peta dasar: © OpenStreetMap contributors · © OpenTopoMap (CC-BY-SA). Peta bukan zona resmi PVMBG.
                </p>
              </div>
            ) : null}
          </section>
        </div>

        {/* Sidebar desktop: metadata, detail, dan daftar yang bisa digulir sendiri. */}
        <aside
          className="hidden min-w-0 border-l border-line bg-canvas lg:block lg:h-[calc(100dvh_-_101px)] lg:overflow-y-auto lg:overscroll-contain"
          aria-label="Panel detail bahaya"
        >
          <div className="space-y-2 p-3">
            {meta ? <ComplianceMetadataBar meta={meta} compact /> : null}
            {selected ? (
              <div id="desktop-detail">
                <HazardDetail item={selected} home={home} />
              </div>
            ) : loading ? (
              <div className="panel space-y-2 p-3">
                <div className="h-4 w-24 animate-pulse bg-line" />
                <div className="h-7 w-48 animate-pulse bg-line" />
                <div className="h-24 animate-pulse bg-line/60" />
                <p className="font-mono text-[10px] uppercase tracking-wide text-ash">Memuat detail…</p>
              </div>
            ) : (
              <EmptyState title="Pilih satu kejadian">
                Klik penanda di peta atau kartu di daftar untuk melihat detail resmi dari sumber.
              </EmptyState>
            )}

            <section aria-labelledby="daftar-bahaya">
              <div className="mb-1.5 flex items-baseline justify-between gap-2">
                <h2 id="daftar-bahaya" className="font-heading text-[13px] font-bold">
                  Daftar kejadian <span className="mono-num text-[11px] font-normal text-ash">({visible.length})</span>
                </h2>
                <span className="font-mono text-[9px] uppercase tracking-[0.06em] text-ash">Level · waktu</span>
              </div>
              {home ? <div className="mb-1.5"><RadiusFilter value={radiusKm} onChange={setRadiusKm} /></div> : null}
              <EventList
                items={visible}
                selectedId={selectedId}
                onSelect={setSelectedId}
                idPrefix="desktop"
                home={home}
                watched={watched}
                onWatch={toggleWatch}
              />
            </section>

            <p className="text-[10px] leading-snug text-ash">
              Peta dasar: © OpenStreetMap contributors · © OpenTopoMap (CC-BY-SA). Peta bukan zona resmi PVMBG.
            </p>
            {!meta ? (
              <p className="border border-line bg-surface px-2.5 py-1.5 text-[11px] leading-snug text-ash">
                Sumber data: <span className="font-semibold text-ink">MAGMA Indonesia, PVMBG</span>. Aplikasi ini bukan
                kanal peringatan resmi PVMBG.
              </p>
            ) : null}
          </div>
        </aside>
      </div>
    </div>
  );
}
