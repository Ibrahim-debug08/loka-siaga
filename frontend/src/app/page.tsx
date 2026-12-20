"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { HazardData, HazardItem, HazardKind, HazardLevel, Posko } from "@loka/shared";
import { HAZARD_KIND_LABEL, HAZARD_KINDS, ROUTE_STATUS_LABEL } from "@loka/shared";
import {
  ChevronDown,
  ChevronUp,
  LocateFixed,
  MapPin,
  RefreshCw,
  RotateCcw,
  Search,
  Star,
  Tent,
  TriangleAlert,
  Users,
  X,
} from "lucide-react";
import { useHazards } from "@/lib/hazards";
import { usePoskos } from "@/lib/poskos";
import { formatDateTimeWib, formatDistance } from "@/lib/format";
import { haversineKm, type LatLng } from "@/lib/geo";
import { useHomeLocation } from "@/lib/use-home";
import { useWatchlist } from "@/lib/watchlist";
import { HazardDetail } from "@/components/hazard-detail";
import { ComplianceMetadataBar } from "@/components/compliance-metadata-bar";
import { HazardStatusBadge } from "@/components/hazard-status-badge";
import { HazardKindGlyph } from "@/components/hazard-kind-glyph";
import { EmptyState, buttonClass } from "@/components/ui";

const HazardMap = dynamic(() => import("@/components/hazard-map").then((m) => m.HazardMap), {
  ssr: false,
  loading: () => (
    <div className="grid h-full min-h-[420px] place-items-center rounded-[14px] border border-line bg-map-bg">
      <p className="text-[13px] font-medium text-ash">Memuat peta Indonesia…</p>
    </div>
  ),
});

type SortMode = "level" | "recent" | "nearest";

const QUICK_CITIES: { name: string; lat: number; lng: number }[] = [
  { name: "Yogyakarta", lat: -7.7956, lng: 110.3695 },
  { name: "Bandung", lat: -6.9175, lng: 107.6191 },
  { name: "Padang", lat: -0.9471, lng: 100.4172 },
  { name: "Palu", lat: -0.8917, lng: 119.8707 },
  { name: "Denpasar", lat: -8.6705, lng: 115.2126 },
];

const FILTER_LABEL: Record<HazardKind, string> = {
  volcano: "Gunungapi",
  earthquake: "Gempa",
  tsunami: "Tsunami",
  ground_movement: "Longsor",
  tornado: "Puting Beliung",
};

function flatten(data: HazardData): HazardItem[] {
  return [
    ...data.volcanoes,
    ...data.earthquakes,
    ...data.tsunamis,
    ...data.ground_movements,
    ...data.tornadoes,
  ];
}

function sortItems(items: HazardItem[], mode: SortMode, home: LatLng | null): HazardItem[] {
  return [...items].sort((a, b) => {
    if (mode === "nearest" && home) {
      return haversineKm(home, { lat: a.lat, lng: a.lng }) - haversineKm(home, { lat: b.lat, lng: b.lng });
    }
    if (mode === "recent") {
      return new Date(b.published_at).getTime() - new Date(a.published_at).getTime();
    }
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
  poskoCount,
  showPoskos,
  onTogglePoskos,
  className = "",
}: {
  counts: Record<HazardKind, number>;
  activeKinds: HazardKind[];
  onToggle: (kind: HazardKind) => void;
  watchCount: number;
  watchOnly: boolean;
  onToggleWatch: () => void;
  poskoCount: number;
  showPoskos: boolean;
  onTogglePoskos: () => void;
  className?: string;
}) {
  return (
    <div
      className={`no-scrollbar flex gap-1.5 overflow-x-auto rounded-full border border-line bg-surface/95 p-1.5 shadow-sm backdrop-blur-[4px] ${className}`}
      role="group"
      aria-label="Filter lapisan bahaya dan posko"
    >
      {HAZARD_KINDS.map((kind) => {
        const active = activeKinds.includes(kind);
        return (
          <button
            key={kind}
            type="button"
            aria-pressed={active}
            onClick={() => onToggle(kind)}
            className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[12px] font-semibold transition-colors lg:min-h-8 ${
              active
                ? "border-brand bg-brand !text-brand-fg"
                : "border-transparent bg-transparent text-ash hover:bg-inset hover:text-ink"
            }`}
          >
            <HazardKindGlyph kind={kind} size={14} className={active ? "text-brand-fg" : "text-ash"} />
            <span className="whitespace-nowrap">{FILTER_LABEL[kind]}</span>
            <span className={`mono-num text-[11px] ${active ? "opacity-85" : "text-ash"}`}>{counts[kind]}</span>
          </button>
        );
      })}
      <span aria-hidden className="mx-0.5 w-px shrink-0 self-stretch bg-line" />
      <button
        type="button"
        aria-pressed={showPoskos}
        onClick={onTogglePoskos}
        className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[12px] font-semibold transition-colors lg:min-h-8 ${
          showPoskos
            ? "border-hazard-1 bg-hazard-1 !text-brand-fg"
            : "border-transparent bg-transparent text-ash hover:bg-inset hover:text-ink"
        }`}
      >
        <Tent size={14} aria-hidden />
        <span className="whitespace-nowrap">Posko</span>
        <span className={`mono-num text-[11px] ${showPoskos ? "opacity-90" : "text-ash"}`}>{poskoCount}</span>
      </button>
      <button
        type="button"
        aria-pressed={watchOnly}
        onClick={onToggleWatch}
        className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[12px] font-semibold transition-colors lg:min-h-8 ${
          watchOnly
            ? "border-brand bg-brand !text-brand-fg"
            : "border-transparent bg-transparent text-ash hover:bg-inset hover:text-ink"
        }`}
      >
        <Star size={14} fill={watchOnly ? "currentColor" : "none"} aria-hidden />
        <span className="whitespace-nowrap">Pantauan</span>
        <span className={`mono-num text-[11px] ${watchOnly ? "opacity-85" : "text-ash"}`}>{watchCount}</span>
      </button>
    </div>
  );
}

const LEVEL_OPTIONS: { value: HazardLevel | null; label: string }[] = [
  { value: null, label: "Semua" },
  { value: 4, label: "Awas" },
  { value: 3, label: "Siaga" },
  { value: 2, label: "Waspada" },
  { value: 1, label: "Normal" },
];

const RADIUS_OPTIONS = [
  { value: null, label: "Semua jarak" },
  { value: 25, label: "≤25 km" },
  { value: 50, label: "≤50 km" },
  { value: 100, label: "≤100 km" },
] as const;

function PoskoQuickCard({ posko, home, onClose }: { posko: Posko; home: LatLng | null; onClose: () => void }) {
  const km = home ? haversineKm(home, { lat: posko.lat, lng: posko.lng }) : null;
  return (
    <article className="panel-elevated overflow-hidden border-brand-line">
      <header className="flex items-start justify-between gap-2 border-b border-line bg-brand-soft px-4 py-3">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-brand">
            <Tent size={14} aria-hidden /> Posko Relawan Terpilih
          </span>
          <h2 className="mt-1 truncate font-heading text-lg font-extrabold text-ink">{posko.name}</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup kartu posko"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-[8px] border border-line bg-surface text-ash hover:text-ink"
        >
          <X size={15} aria-hidden />
        </button>
      </header>
      <div className="space-y-3 px-4 py-3.5 text-[13.5px]">
        <p className="flex items-center gap-1.5 text-ash">
          <MapPin size={14} aria-hidden />
          <span>{posko.village}</span>
          {km !== null ? <span className="mono-num font-bold text-brand">· {formatDistance(km)}</span> : null}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-inset px-3 py-1 text-[12px] font-semibold text-ink">
            <Users size={13} aria-hidden /> Kapasitas {posko.capacity.toLocaleString("id-ID")} orang
          </span>
          <span className="rounded-full border border-line bg-inset px-3 py-1 text-[12px] font-semibold text-ink">
            Jalur {ROUTE_STATUS_LABEL[posko.route_status]}
          </span>
        </div>
        {posko.logistics_needs ? (
          <p className="text-[13px] leading-relaxed text-ash">
            <span className="font-semibold text-ink">Kebutuhan saat ini:</span> {posko.logistics_needs}
          </p>
        ) : null}
        <Link
          href={`/posko?pilih=${encodeURIComponent(posko.id)}`}
          className={buttonClass("primary", "w-full")}
        >
          Lihat info lengkap &amp; kontak posko
        </Link>
      </div>
    </article>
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
  onResetFilters,
  hasFilters,
}: {
  items: HazardItem[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  idPrefix: string;
  home?: LatLng | null;
  watched: Set<string>;
  onWatch: (id: string) => void;
  onResetFilters: () => void;
  hasFilters: boolean;
}) {
  if (items.length === 0) {
    return (
      <EmptyState
        title="Tidak ada kejadian pada filter ini"
        action={
          hasFilters ? (
            <button type="button" onClick={onResetFilters} className={buttonClass("secondary", "min-h-10 px-3.5 text-[13px]")}>
              <RotateCcw size={14} aria-hidden /> Tampilkan semua kejadian
            </button>
          ) : undefined
        }
      >
        Coba ganti kata pencarian, aktifkan kategori bahaya lain, atau perluas jarak.
      </EmptyState>
    );
  }
  return (
    <ul className="space-y-2" aria-label="Daftar kejadian">
      {items.map((item) => {
        const active = item.id === selectedId;
        const isWatched = watched.has(item.id);
        const km = home ? haversineKm(home, { lat: item.lat, lng: item.lng }) : null;
        return (
          <li
            key={item.id}
            className={`flex items-stretch overflow-hidden rounded-[12px] border transition-colors ${
              active
                ? "border-brand bg-brand-soft/60"
                : "border-line bg-surface hover:border-brand/40"
            }`}
          >
            <button
              type="button"
              onClick={() => onSelect(item.id)}
              aria-pressed={active}
              aria-controls={`${idPrefix}-detail`}
              className="flex min-w-0 flex-1 items-center gap-2.5 px-3 py-2.5 text-left"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] bg-inset text-ink">
                <HazardKindGlyph kind={item.kind} size={18} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-heading text-[14.5px] font-bold leading-snug text-ink">
                  {item.name}
                </span>
                <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[12px] text-ash">
                  <span>{HAZARD_KIND_LABEL[item.kind]}</span>
                  {km !== null ? <span className="mono-num font-bold text-brand">{formatDistance(km)}</span> : null}
                  <span>{formatDateTimeWib(item.published_at)}</span>
                </span>
              </span>
              <HazardStatusBadge level={item.level} label={item.status_label} size="sm" />
            </button>
            <button
              type="button"
              onClick={() => onWatch(item.id)}
              aria-pressed={isWatched}
              aria-label={isWatched ? `Hapus ${item.name} dari pantauan` : `Simpan ${item.name} ke pantauan`}
              title={isWatched ? "Hapus dari pantauan" : "Simpan ke pantauan"}
              className={`grid w-11 shrink-0 place-items-center border-l border-line transition-colors ${
                isWatched ? "bg-brand-soft text-brand" : "text-ash hover:text-brand"
              }`}
            >
              <Star size={15} fill={isWatched ? "currentColor" : "none"} aria-hidden />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function HomeWorkspace() {
  const searchParams = useSearchParams();
  const { data, meta, loading, error, reload } = useHazards();
  const { poskos } = usePoskos();
  const { home, setHome, clearHome } = useHomeLocation();
  const { ids: watchIds, watched, toggle: toggleWatch } = useWatchlist();
  const [activeKinds, setActiveKinds] = useState<HazardKind[]>([...HAZARD_KINDS]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedPoskoId, setSelectedPoskoId] = useState<string | null>(null);
  const [showPoskos, setShowPoskos] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [watchOnly, setWatchOnly] = useState(false);
  const [radiusKm, setRadiusKm] = useState<number | null>(null);
  const [levelFilter, setLevelFilter] = useState<HazardLevel | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortMode, setSortMode] = useState<SortMode>("level");
  const [focusTrigger, setFocusTrigger] = useState(0);
  const [geoBusy, setGeoBusy] = useState(false);

  const items = useMemo(() => (data ? flatten(data) : []), [data]);

  useEffect(() => {
    const paramId = searchParams.get("pilih");
    if (!paramId || items.length === 0) return;
    const match = items.find((i) => i.id === paramId);
    if (match) {
      setSelectedId(match.id);
      setSelectedPoskoId(null);
      setActiveKinds((prev) => (prev.includes(match.kind) ? prev : [...prev, match.kind]));
      setFocusTrigger((n) => n + 1);
    }
  }, [searchParams, items]);

  const nearestHazardToHome = useMemo(() => {
    if (!home || items.length === 0) return null;
    const ranked = items
      .map((item) => ({ item, km: haversineKm(home, { lat: item.lat, lng: item.lng }) }))
      .sort((a, b) => a.km - b.km);
    return ranked[0] ?? null;
  }, [home, items]);

  const nearestPoskoToHome = useMemo(() => {
    if (!home || poskos.length === 0) return null;
    const ranked = poskos
      .map((posko) => ({ posko, km: haversineKm(home, { lat: posko.lat, lng: posko.lng }) }))
      .sort((a, b) => a.km - b.km);
    return ranked[0] ?? null;
  }, [home, poskos]);

  const sorted = useMemo(() => sortItems(items, sortMode, home), [items, sortMode, home]);

  const visible = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sorted.filter((item) => {
      if (!activeKinds.includes(item.kind)) return false;
      if (watchOnly && !watched.has(item.id)) return false;
      if (levelFilter !== null && item.level !== levelFilter) return false;
      if (radiusKm !== null && home) {
        if (haversineKm(home, { lat: item.lat, lng: item.lng }) > radiusKm) return false;
      }
      if (q) {
        const hay = `${item.name} ${item.province} ${item.status_label} ${HAZARD_KIND_LABEL[item.kind]}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [sorted, activeKinds, watchOnly, watched, levelFilter, radiusKm, home, searchQuery]);

  const selected = useMemo(() => items.find((item) => item.id === selectedId) ?? null, [items, selectedId]);
  const selectedPosko = useMemo(
    () => poskos.find((p) => p.id === selectedPoskoId) ?? null,
    [poskos, selectedPoskoId],
  );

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
        if (prev.length === 1) return prev;
        return prev.filter((k) => k !== kind);
      }
      return [...prev, kind];
    });
  }, []);

  const hasFilters =
    activeKinds.length < HAZARD_KINDS.length ||
    watchOnly ||
    radiusKm !== null ||
    levelFilter !== null ||
    searchQuery.trim().length > 0;

  const resetFilters = () => {
    setActiveKinds([...HAZARD_KINDS]);
    setWatchOnly(false);
    setRadiusKm(null);
    setLevelFilter(null);
    setSearchQuery("");
  };

  const counts = useMemo(() => {
    const map = {} as Record<HazardKind, number>;
    for (const kind of HAZARD_KINDS) map[kind] = items.filter((item) => item.kind === kind).length;
    return map;
  }, [items]);

  const selectHazard = useCallback((id: string, fly = true) => {
    setSelectedId(id);
    setSelectedPoskoId(null);
    if (fly) setFocusTrigger((n) => n + 1);
  }, []);

  const selectedIndex = useMemo(
    () => (selectedId ? visible.findIndex((item) => item.id === selectedId) : -1),
    [visible, selectedId],
  );

  const stepHazard = useCallback(
    (delta: number) => {
      if (visible.length === 0) return;
      const base = selectedIndex >= 0 ? selectedIndex : 0;
      const nextIdx = (base + delta + visible.length) % visible.length;
      const nextItem = visible[nextIdx];
      if (nextItem) selectHazard(nextItem.id, true);
    },
    [visible, selectedIndex, selectHazard],
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT")) {
        return;
      }
      if (event.key === "[") {
        event.preventDefault();
        stepHazard(-1);
      } else if (event.key === "]") {
        event.preventDefault();
        stepHazard(1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [stepHazard]);

  const detectMyLocation = () => {
    if (!("geolocation" in navigator)) return;
    setGeoBusy(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setHome({ lat: pos.coords.latitude, lng: pos.coords.longitude }, "Lokasi Saya");
        setSortMode("nearest");
        setGeoBusy(false);
      },
      () => {
        setGeoBusy(false);
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  };

  const renderFilterControls = (idPrefix: string) => (
    <div className="panel space-y-2.5 p-3">
      <div className="relative">
        <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ash" aria-hidden />
        <label htmlFor={`${idPrefix}-search`} className="sr-only">
          Cari kejadian bahaya berdasarkan nama atau daerah
        </label>
        <input
          id={`${idPrefix}-search`}
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Cari nama gunung, kota, atau status…"
          className="min-h-11 w-full rounded-[10px] border border-line bg-canvas pl-9 pr-3 text-[13.5px] text-ink placeholder:text-ash/75 focus:border-brand focus:outline-none lg:min-h-10"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Filter status bahaya">
          {LEVEL_OPTIONS.map((opt) => (
            <button
              key={opt.label}
              type="button"
              aria-pressed={levelFilter === opt.value}
              onClick={() => setLevelFilter(opt.value)}
              className={`min-h-9 rounded-full border px-2.5 text-[12px] font-semibold transition-colors lg:min-h-8 ${
                levelFilter === opt.value
                  ? "border-brand bg-brand text-brand-fg"
                  : "border-line bg-surface text-ash hover:border-brand/40 hover:text-ink"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <label className="inline-flex items-center gap-1.5 text-[12px] font-medium text-ash">
          <span>Urutkan</span>
          <select
            value={sortMode}
            onChange={(e) => setSortMode(e.target.value as SortMode)}
            aria-label="Urutkan daftar kejadian"
            className="min-h-9 rounded-[8px] border border-line bg-canvas px-2 text-[12px] font-semibold text-ink lg:min-h-8"
          >
            <option value="level">Tingkat bahaya</option>
            <option value="recent">Terbaru</option>
            {home ? <option value="nearest">Terdekat</option> : null}
          </select>
        </label>
      </div>

      {home ? (
        <div className="flex flex-wrap items-center gap-1 pt-0.5" role="group" aria-label="Filter jarak dari rumah">
          {RADIUS_OPTIONS.map((option) => (
            <button
              key={option.label}
              type="button"
              aria-pressed={radiusKm === option.value}
              onClick={() => setRadiusKm(option.value)}
              className={`min-h-9 rounded-full border px-2.5 text-[11.5px] font-semibold transition-colors lg:min-h-7 ${
                radiusKm === option.value
                  ? "border-brand bg-brand-soft text-brand"
                  : "border-line bg-canvas text-ash hover:text-ink"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );

  return (
    <div className="space-y-3">
      <h1 className="sr-only">Peta Pemantauan &amp; Siaga Bencana LOKA-SIAGA</h1>

      {/* Bilah Status Sekitar Anda: langsung menjawab kebutuhan warga umum */}
      <section
        aria-label="Status keamanan sekitar rumah Anda"
        className="panel flex flex-wrap items-center justify-between gap-3 px-4 py-3"
      >
        {home ? (
          <>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13.5px]">
              <span className="inline-flex items-center gap-1.5 font-heading font-bold text-ink">
                <MapPin size={16} className="text-brand" aria-hidden />
                {home.label}
              </span>
              {nearestHazardToHome ? (
                <button
                  type="button"
                  onClick={() => selectHazard(nearestHazardToHome.item.id, true)}
                  className="inline-flex items-center gap-1.5 text-left text-ash hover:text-brand"
                >
                  <span>Bahaya terdekat:</span>
                  <span className="font-semibold text-ink underline decoration-line">
                    {nearestHazardToHome.item.name}
                  </span>
                  <span className="mono-num font-bold text-brand">
                    ({formatDistance(nearestHazardToHome.km)})
                  </span>
                </button>
              ) : null}
              {nearestPoskoToHome ? (
                <Link
                  href={`/posko?pilih=${encodeURIComponent(nearestPoskoToHome.posko.id)}`}
                  className="inline-flex items-center gap-1.5 text-ash hover:text-brand"
                >
                  <span>Posko terdekat:</span>
                  <span className="font-semibold text-ink underline decoration-line">
                    {nearestPoskoToHome.posko.name}
                  </span>
                  <span className="mono-num font-bold text-hazard-1">
                    ({formatDistance(nearestPoskoToHome.km)})
                  </span>
                </Link>
              ) : null}
            </div>
            <div className="flex items-center gap-2">
              <Link href="/jarak" className="text-[12.5px] font-semibold text-brand hover:underline">
                Ubah di Cek Rumah
              </Link>
              <button
                type="button"
                onClick={clearHome}
                className="inline-flex min-h-8 items-center rounded-[8px] border border-line bg-canvas px-2.5 text-[12px] font-medium text-ash hover:text-ink"
              >
                Reset
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 font-heading text-[14px] font-bold text-ink">
                <MapPin size={16} className="text-brand" aria-hidden />
                Cek jarak bahaya &amp; posko dari rumah Anda:
              </span>
              <button
                type="button"
                onClick={detectMyLocation}
                disabled={geoBusy}
                className={buttonClass("primary", "min-h-9 rounded-full px-3.5 text-[12.5px]")}
              >
                <LocateFixed size={14} aria-hidden /> {geoBusy ? "Mencari lokasi…" : "Pakai Lokasi Saya"}
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[12px] text-ash">Atau pilih area:</span>
              {QUICK_CITIES.map((city) => (
                <button
                  key={city.name}
                  type="button"
                  onClick={() => {
                    setHome({ lat: city.lat, lng: city.lng }, `Area ${city.name}`);
                    setSortMode("nearest");
                  }}
                  className="min-h-9 rounded-full border border-line bg-canvas px-3 text-[12px] font-semibold text-ink transition-colors hover:border-brand hover:bg-brand-soft hover:text-brand lg:min-h-8"
                >
                  {city.name}
                </button>
              ))}
            </div>
          </>
        )}
      </section>

      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_440px] lg:items-start lg:gap-4">
        {/* Peta dominan dengan filter mengambang */}
        <div className="relative">
          <div className="relative h-[calc(100dvh_-_210px_-_env(safe-area-inset-bottom))] min-h-[420px] lg:h-[calc(100dvh_-_172px)] lg:min-h-[540px]">
            <HazardMap
              items={visible}
              activeKinds={activeKinds}
              selectedId={selectedId}
              onSelect={(item) => {
                setSelectedId(item.id);
                setSelectedPoskoId(null);
                setSheetOpen(true);
              }}
              poskos={poskos}
              showPoskos={showPoskos}
              selectedPoskoId={selectedPoskoId}
              onSelectPosko={(posko) => {
                setSelectedPoskoId(posko.id);
                setSheetOpen(true);
              }}
              home={home}
              filterInset
              focusTrigger={focusTrigger}
              className="h-full"
            />

            <div className="pointer-events-none absolute inset-x-0 top-0 z-20 p-2.5">
              <HazardFilters
                counts={counts}
                activeKinds={activeKinds}
                onToggle={toggleKind}
                watchCount={watchIds.length}
                watchOnly={watchOnly}
                onToggleWatch={() => setWatchOnly((value) => !value)}
                poskoCount={poskos.length}
                showPoskos={showPoskos}
                onTogglePoskos={() => setShowPoskos((v) => !v)}
                className="pointer-events-auto mx-auto max-w-full"
              />
            </div>

            <button
              type="button"
              onClick={reload}
              title="Muat ulang data bahaya"
              className="absolute right-2.5 top-[66px] z-20 inline-flex h-11 w-11 items-center justify-center rounded-[10px] border border-line bg-surface text-ink shadow-sm transition-colors hover:border-brand/50 hover:text-brand lg:h-9 lg:w-9"
              aria-label="Muat ulang data bahaya"
            >
              <RefreshCw size={15} className={loading ? "animate-spin" : ""} aria-hidden />
            </button>

            {error ? (
              <div className="absolute inset-x-3 bottom-3 z-20 flex items-start gap-2 rounded-[12px] border border-hazard-4/45 bg-tone-danger px-3.5 py-2.5 text-sm text-ink shadow-sm">
                <TriangleAlert size={16} className="mt-0.5 shrink-0 text-hazard-4" aria-hidden />
                <p className="text-[12.5px] leading-snug">
                  <span className="font-bold">Data tidak dapat dimuat.</span> {error}
                </p>
              </div>
            ) : null}
          </div>

          {/* Sheet seluler: ramah disentuh */}
          <section
            aria-label="Detail dan daftar kejadian"
            className="fixed inset-x-0 bottom-[calc(60px+env(safe-area-inset-bottom))] z-30 rounded-t-[18px] border-t border-line bg-surface shadow-[0_-8px_28px_rgba(20,34,38,0.14)] lg:hidden"
          >
            <button
              type="button"
              onClick={() => setSheetOpen((open) => !open)}
              aria-expanded={sheetOpen}
              className="flex min-h-[58px] w-full items-center gap-2.5 px-4 text-left"
            >
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 text-[11px] font-semibold text-ash">
                  {sheetOpen ? "Tutup panel detail" : selectedPosko ? "Posko terpilih" : "Kejadian terpilih"}
                  <span className="mono-num text-brand">({visible.length})</span>
                </span>
                <span className="mt-0.5 block truncate font-heading text-[14.5px] font-bold leading-tight text-ink">
                  {selectedPosko
                    ? selectedPosko.name
                    : selected
                      ? selected.name
                      : loading
                        ? "Memuat data…"
                        : "Ketuk titik di peta untuk melihat detail"}
                </span>
              </span>
              {selected && !selectedPosko ? (
                <HazardStatusBadge level={selected.level} label={selected.status_label} size="sm" />
              ) : null}
              <span aria-hidden className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-inset text-ink">
                {sheetOpen ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
              </span>
            </button>

            {sheetOpen ? (
              <div className="max-h-[calc(74dvh-58px)] space-y-3 overflow-y-auto overscroll-contain border-t border-line bg-canvas px-3.5 pb-4 pt-3">
                {meta ? <ComplianceMetadataBar meta={meta} compact /> : null}
                {selectedPosko ? (
                  <PoskoQuickCard posko={selectedPosko} home={home} onClose={() => setSelectedPoskoId(null)} />
                ) : selected ? (
                  <div id="sheet-detail">
                    <HazardDetail
                      item={selected}
                      home={home}
                      index={selectedIndex}
                      total={visible.length}
                      onPrev={() => stepHazard(-1)}
                      onNext={() => stepHazard(1)}
                    />
                  </div>
                ) : (
                  <EmptyState title="Belum ada kejadian terpilih">
                    Ketuk salah satu penanda di peta untuk membaca status dan saran tindakan.
                  </EmptyState>
                )}
                <div className="space-y-2.5">
                  {renderFilterControls("sheet")}
                  <EventList
                    items={visible}
                    selectedId={selectedId}
                    onSelect={(id) => selectHazard(id, true)}
                    idPrefix="sheet"
                    home={home}
                    watched={watched}
                    onWatch={toggleWatch}
                    onResetFilters={resetFilters}
                    hasFilters={hasFilters}
                  />
                </div>
              </div>
            ) : null}
          </section>
        </div>

        {/* Panel kanan desktop: lega, mudah dipindai */}
        <aside
          className="scrollbar-slim hidden min-w-0 lg:block lg:h-[calc(100dvh_-_172px)] lg:overflow-y-auto lg:overscroll-contain lg:pr-0.5"
          aria-label="Panel detail dan daftar kejadian"
        >
          <div className="space-y-3">
            {selectedPosko ? (
              <PoskoQuickCard posko={selectedPosko} home={home} onClose={() => setSelectedPoskoId(null)} />
            ) : selected ? (
              <div id="desktop-detail">
                <HazardDetail
                  item={selected}
                  home={home}
                  index={selectedIndex}
                  total={visible.length}
                  onPrev={() => stepHazard(-1)}
                  onNext={() => stepHazard(1)}
                />
              </div>
            ) : loading ? (
              <div className="panel space-y-3 p-4">
                <div className="h-4 w-28 animate-pulse rounded bg-inset" />
                <div className="h-7 w-52 animate-pulse rounded bg-inset" />
                <div className="h-24 animate-pulse rounded-[10px] bg-inset" />
                <p className="text-[12px] text-ash">Memuat informasi kejadian…</p>
              </div>
            ) : (
              <EmptyState title="Pilih satu kejadian">
                Klik penanda di peta atau pilih salah satu kartu di bawah untuk melihat detail dan saran tindakan.
              </EmptyState>
            )}

            <section aria-labelledby="daftar-bahaya" className="space-y-2.5">
              <div className="flex items-baseline justify-between gap-2 px-0.5">
                <h2 id="daftar-bahaya" className="font-heading text-[15px] font-bold text-ink">
                  Daftar Kejadian{" "}
                  <span className="mono-num text-[13px] font-medium text-ash">
                    ({visible.length}/{items.length})
                  </span>
                </h2>
                {hasFilters ? (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="text-[12px] font-semibold text-brand underline hover:text-brand-hover"
                  >
                    Reset filter
                  </button>
                ) : null}
              </div>

              {renderFilterControls("desktop")}

              <EventList
                items={visible}
                selectedId={selectedId}
                onSelect={(id) => selectHazard(id, true)}
                idPrefix="desktop"
                home={home}
                watched={watched}
                onWatch={toggleWatch}
                onResetFilters={resetFilters}
                hasFilters={hasFilters}
              />
            </section>

            {meta ? <ComplianceMetadataBar meta={meta} compact /> : null}
          </div>
        </aside>
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="grid min-h-[420px] place-items-center rounded-[14px] border border-line bg-map-bg">
          <p className="text-[13px] font-medium text-ash">Memuat peta LOKA-SIAGA…</p>
        </div>
      }
    >
      <HomeWorkspace />
    </Suspense>
  );
}
