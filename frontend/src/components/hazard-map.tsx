"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { GeoJSONSource, Map as MapLibreMap, Marker as MapLibreMarker } from "maplibre-gl";
import type { HazardItem, HazardKind, Posko } from "@loka/shared";
import { Compass, Home } from "lucide-react";
import type { LatLng } from "@/lib/geo";
import { circleFeature } from "@/lib/geo";
import { hazardGlyphMarkup } from "./hazard-kind-glyph";

const TILE_ATTRIB =
  '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, SRTM | © <a href="https://opentopomap.org">OpenTopoMap</a> (CC-BY-SA)';

const INDONESIA_CENTER: [number, number] = [113.5, -2.2];
const INDONESIA_ZOOM = 4.2;

function colorFor(level: number | null): string {
  if (level === 4) return "var(--loka-hazard-4)";
  if (level === 3) return "var(--loka-hazard-3)";
  if (level === 2) return "var(--loka-hazard-2)";
  if (level === 1) return "var(--loka-hazard-1)";
  return "var(--loka-ash)";
}

const POSKO_SVG =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 21 14 3"/><path d="M20.5 21 10 3"/><path d="M15.5 21 12 15l-3.5 6"/><path d="M2 21h20"/></svg>';

export function HazardMap({
  items,
  activeKinds,
  selectedId,
  onSelect,
  poskos = [],
  showPoskos = false,
  selectedPoskoId = null,
  onSelectPosko,
  home = null,
  pickMode = false,
  onPick,
  showRings = false,
  showLegend = true,
  filterInset = false,
  focusTrigger = 0,
  className = "h-[440px] lg:h-[620px]",
}: {
  items: HazardItem[];
  activeKinds: HazardKind[];
  selectedId: string | null;
  onSelect: (item: HazardItem) => void;
  poskos?: Posko[];
  showPoskos?: boolean;
  selectedPoskoId?: string | null;
  onSelectPosko?: (posko: Posko) => void;
  home?: LatLng | null;
  pickMode?: boolean;
  onPick?: (loc: LatLng) => void;
  showRings?: boolean;
  showLegend?: boolean;
  filterInset?: boolean;
  focusTrigger?: number;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const maplibreRef = useRef<typeof import("maplibre-gl") | null>(null);
  const markersRef = useRef<MapLibreMarker[]>([]);
  const poskoMarkersRef = useRef<MapLibreMarker[]>([]);
  const homeMarkerRef = useRef<MapLibreMarker | null>(null);
  const onSelectRef = useRef(onSelect);
  const onSelectPoskoRef = useRef(onSelectPosko);
  const onPickRef = useRef(onPick);
  const pickModeRef = useRef(pickMode);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  const [basemap, setBasemap] = useState<"topo" | "osm">("topo");

  onSelectRef.current = onSelect;
  onSelectPoskoRef.current = onSelectPosko;
  onPickRef.current = onPick;
  pickModeRef.current = pickMode;

  useEffect(() => {
    let cancelled = false;
    let map: MapLibreMap | undefined;

    void (async () => {
      const maplibregl = await import("maplibre-gl");
      if (cancelled || !containerRef.current) return;
      maplibregl.setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");
      maplibreRef.current = maplibregl;

      try {
        map = new maplibregl.Map({
          container: containerRef.current,
          center: INDONESIA_CENTER,
          zoom: INDONESIA_ZOOM,
          minZoom: 3,
          maxZoom: 17,
          attributionControl: { compact: true },
          style: {
            version: 8,
            sources: {
              osm: {
                type: "raster",
                tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
                tileSize: 256,
                maxzoom: 19,
                attribution:
                  '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
              },
              topo: {
                type: "raster",
                tiles: ["https://a.tile.opentopomap.org/{z}/{x}/{y}.png"],
                tileSize: 256,
                maxzoom: 17,
                attribution: TILE_ATTRIB,
              },
            },
            layers: [
              { id: "basemap-topo", type: "raster", source: "topo" },
              { id: "basemap-osm", type: "raster", source: "osm", layout: { visibility: "none" } },
            ],
          },
        });

        map.addControl(new maplibregl.NavigationControl({ showCompass: true }), "bottom-right");
        map.addControl(
          new maplibregl.GeolocateControl({
            positionOptions: { enableHighAccuracy: true },
            trackUserLocation: false,
            showAccuracyCircle: true,
          }),
          "bottom-right",
        );
        map.on("load", () => {
          if (!map || cancelled) return;
          map.addSource("rings", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
          map.addLayer({
            id: "rings-fill",
            type: "fill",
            source: "rings",
            paint: { "fill-color": "#0F4C5C", "fill-opacity": 0.04 },
          });
          map.addLayer({
            id: "rings-line",
            type: "line",
            source: "rings",
            paint: { "line-color": "#0F4C5C", "line-width": 1.3, "line-dasharray": [3, 2] },
          });
          map.addSource("source-radius", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
          map.addLayer({
            id: "source-radius-fill",
            type: "fill",
            source: "source-radius",
            paint: { "fill-color": "#B91C1C", "fill-opacity": 0.08 },
          });
          map.addLayer({
            id: "source-radius-line",
            type: "line",
            source: "source-radius",
            paint: { "line-color": "#B91C1C", "line-width": 1.6, "line-dasharray": [4, 2] },
          });
          map.addSource("bearing-line", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
          map.addLayer({
            id: "bearing-line-stroke",
            type: "line",
            source: "bearing-line",
            paint: { "line-color": "#0F4C5C", "line-width": 2, "line-dasharray": [5, 3], "line-opacity": 0.85 },
          });
          setReady(true);
        });
        map.on("click", (event) => {
          if (!pickModeRef.current) return;
          onPickRef.current?.({ lat: event.lngLat.lat, lng: event.lngLat.lng });
        });
        mapRef.current = map;
      } catch {
        if (!cancelled) setError(true);
      }
    })();

    return () => {
      cancelled = true;
      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current = [];
      poskoMarkersRef.current.forEach((marker) => marker.remove());
      poskoMarkersRef.current = [];
      homeMarkerRef.current?.remove();
      homeMarkerRef.current = null;
      map?.remove();
      mapRef.current = null;
      maplibreRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!ready || !mapRef.current || !maplibreRef.current) return;
    const map = mapRef.current;
    const maplibregl = maplibreRef.current;
    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current = [];

    const visible = items.filter((item) => activeKinds.includes(item.kind));
    for (const item of visible) {
      const isSelected = selectedId === item.id;
      const anchor = document.createElement("div");
      anchor.className = "loka-marker-anchor";
      anchor.dataset.selected = String(isSelected);

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "loka-marker";
      btn.innerHTML = hazardGlyphMarkup(item.kind);
      btn.title = `${item.name} (${item.status_label})`;
      btn.setAttribute("aria-label", `${item.name}, ${item.status_label}. Pilih untuk detail.`);
      btn.dataset.selected = String(isSelected);
      btn.dataset.kind = item.kind;
      btn.style.setProperty("--marker-ring", colorFor(item.level));

      if (isSelected) {
        const label = document.createElement("span");
        label.className = "loka-marker-label";
        label.textContent = item.name;
        btn.appendChild(label);
      }

      anchor.appendChild(btn);

      const marker = new maplibregl.Marker({ element: anchor, anchor: "center" })
        .setLngLat([item.lng, item.lat])
        .addTo(map);
      btn.addEventListener("click", (event) => {
        event.stopPropagation();
        onSelectRef.current(item);
      });
      markersRef.current.push(marker);
    }
  }, [ready, items, activeKinds, selectedId]);

  useEffect(() => {
    if (!ready || !mapRef.current || !maplibreRef.current) return;
    const map = mapRef.current;
    const maplibregl = maplibreRef.current;
    poskoMarkersRef.current.forEach((marker) => marker.remove());
    poskoMarkersRef.current = [];

    if (!showPoskos || poskos.length === 0) return;

    for (const posko of poskos) {
      const isSelected = selectedPoskoId === posko.id;
      const anchor = document.createElement("div");
      anchor.className = "loka-marker-anchor";
      anchor.dataset.selected = String(isSelected);

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "loka-posko-marker";
      btn.innerHTML = POSKO_SVG;
      btn.title = `Posko: ${posko.name}`;
      btn.setAttribute("aria-label", `Posko ${posko.name}, jalur ${posko.route_status}. Pilih untuk detail.`);
      btn.dataset.selected = String(isSelected);

      if (isSelected) {
        const label = document.createElement("span");
        label.className = "loka-marker-label";
        label.textContent = posko.name;
        btn.appendChild(label);
      }

      anchor.appendChild(btn);

      const marker = new maplibregl.Marker({ element: anchor, anchor: "center" })
        .setLngLat([posko.lng, posko.lat])
        .addTo(map);
      btn.addEventListener("click", (event) => {
        event.stopPropagation();
        onSelectPoskoRef.current?.(posko);
      });
      poskoMarkersRef.current.push(marker);
    }
  }, [ready, poskos, showPoskos, selectedPoskoId]);

  const selectedRadius = useMemo(() => {
    const item = items.find((h) => h.id === selectedId);
    if (!item) return null;
    if (item.kind === "volcano" && activeKinds.includes("volcano")) {
      if (item.safe_radius_km === null || item.safe_radius_km <= 0) return null;
      return { lat: item.lat, lng: item.lng, radiusKm: item.safe_radius_km };
    }
    if (item.kind === "tornado" && activeKinds.includes("tornado")) {
      if (item.damage_radius_km === null || item.damage_radius_km <= 0) return null;
      return { lat: item.lat, lng: item.lng, radiusKm: item.damage_radius_km };
    }
    return null;
  }, [items, selectedId, activeKinds]);

  useEffect(() => {
    if (!ready || !mapRef.current) return;
    const source = mapRef.current.getSource("source-radius") as GeoJSONSource | undefined;
    const radiusKm = selectedRadius?.radiusKm ?? 0;
    source?.setData({
      type: "FeatureCollection",
      features:
        selectedRadius && radiusKm > 0
          ? [circleFeature({ lat: selectedRadius.lat, lng: selectedRadius.lng }, radiusKm)]
          : [],
    });
  }, [ready, selectedRadius]);

  useEffect(() => {
    if (!ready || !mapRef.current) return;
    const source = mapRef.current.getSource("bearing-line") as GeoJSONSource | undefined;
    if (!source) return;
    if (!home) {
      source.setData({ type: "FeatureCollection", features: [] });
      return;
    }
    const targetPosko = selectedPoskoId && showPoskos ? poskos.find((p) => p.id === selectedPoskoId) : null;
    const targetHazard = !targetPosko && selectedId ? items.find((h) => h.id === selectedId) : null;
    const target = targetPosko ?? targetHazard;
    if (!target) {
      source.setData({ type: "FeatureCollection", features: [] });
      return;
    }
    source.setData({
      type: "FeatureCollection",
      features: [
        {
          type: "Feature",
          properties: {},
          geometry: {
            type: "LineString",
            coordinates: [
              [home.lng, home.lat],
              [target.lng, target.lat],
            ],
          },
        },
      ],
    });
  }, [ready, home, selectedId, selectedPoskoId, showPoskos, items, poskos]);

  useEffect(() => {
    if (!ready || !mapRef.current || focusTrigger === 0) return;
    const map = mapRef.current;
    if (selectedPoskoId && showPoskos) {
      const posko = poskos.find((p) => p.id === selectedPoskoId);
      if (posko) {
        map.easeTo({ center: [posko.lng, posko.lat], zoom: Math.max(map.getZoom(), 8.5), duration: 650 });
        return;
      }
    }
    if (selectedId) {
      const item = items.find((h) => h.id === selectedId);
      if (item) {
        map.easeTo({ center: [item.lng, item.lat], zoom: Math.max(map.getZoom(), 6.8), duration: 650 });
      }
    }
  }, [ready, focusTrigger, selectedId, selectedPoskoId, showPoskos, items, poskos]);

  useEffect(() => {
    if (!ready || !mapRef.current || !maplibreRef.current) return;
    const map = mapRef.current;
    const maplibregl = maplibreRef.current;

    homeMarkerRef.current?.remove();
    homeMarkerRef.current = null;

    const ringsSource = map.getSource("rings");
    const features = home && showRings ? [5, 10, 25].map((r) => circleFeature(home, r)) : [];
    if (ringsSource && "setData" in ringsSource) {
      (ringsSource as GeoJSONSource).setData({ type: "FeatureCollection", features });
    }

    if (home) {
      const anchor = document.createElement("div");
      anchor.className = "loka-marker-anchor";
      const dot = document.createElement("div");
      dot.className = "loka-home";
      dot.title = "Lokasi rumah Anda";
      anchor.appendChild(dot);
      homeMarkerRef.current = new maplibregl.Marker({ element: anchor, anchor: "center" })
        .setLngLat([home.lng, home.lat])
        .addTo(map);
      if (showRings) {
        map.easeTo({ center: [home.lng, home.lat], zoom: Math.max(map.getZoom(), 7.8), duration: 650 });
      }
    }
  }, [ready, home, showRings]);

  useEffect(() => {
    if (!mapRef.current) return;
    mapRef.current.getCanvas().style.cursor = pickMode ? "crosshair" : "";
  }, [pickMode]);

  useEffect(() => {
    if (!ready || !mapRef.current) return;
    mapRef.current.setLayoutProperty("basemap-osm", "visibility", basemap === "osm" ? "visible" : "none");
    mapRef.current.setLayoutProperty("basemap-topo", "visibility", basemap === "topo" ? "visible" : "none");
  }, [ready, basemap]);

  const resetIndonesia = () => {
    mapRef.current?.easeTo({ center: INDONESIA_CENTER, zoom: INDONESIA_ZOOM, duration: 600 });
  };

  const flyHome = () => {
    if (!home) return;
    mapRef.current?.easeTo({ center: [home.lng, home.lat], zoom: 9, duration: 650 });
  };

  const legend = useMemo(
    () => [
      { color: "var(--loka-hazard-1)", label: "Normal" },
      { color: "var(--loka-hazard-2)", label: "Waspada" },
      { color: "var(--loka-hazard-3)", label: "Siaga" },
      { color: "var(--loka-hazard-4)", label: "Awas" },
    ],
    [],
  );

  return (
    <div
      className={`relative min-w-0 overflow-hidden rounded-[14px] border border-line bg-map-bg ${className}`}
      aria-label="Peta bahaya geologi interaktif"
    >
      <div ref={containerRef} className="h-full w-full" />

      {error ? (
        <div className="absolute inset-0 z-10 grid place-items-center bg-map-bg p-6">
          <p className="max-w-xs rounded-[12px] border border-line bg-surface px-4 py-3 text-center text-[13px] leading-relaxed text-ash">
            Peta interaktif memerlukan WebGL2. Daftar kejadian tetap dapat dibaca di panel samping.
          </p>
        </div>
      ) : null}

      {/* Kontrol peta ramah awam: Peta Jalan / Topografi + Indonesia + Rumah */}
      <div
        className={`absolute left-2.5 z-10 flex flex-wrap items-center gap-1.5 ${error ? "hidden" : ""} ${
          filterInset ? "top-[66px]" : "top-2.5"
        }`}
      >
        <div
          className="flex rounded-[10px] border border-line bg-surface p-0.5 shadow-sm"
          role="group"
          aria-label="Pilih tampilan peta"
        >
          <button
            type="button"
            onClick={() => setBasemap("topo")}
            aria-pressed={basemap === "topo"}
            className={`min-h-10 rounded-[8px] px-3 text-[12px] font-semibold transition-colors lg:min-h-8 ${
              basemap === "topo" ? "bg-brand text-brand-fg" : "text-ash hover:text-ink"
            }`}
          >
            Kontur
          </button>
          <button
            type="button"
            onClick={() => setBasemap("osm")}
            aria-pressed={basemap === "osm"}
            className={`min-h-10 rounded-[8px] px-3 text-[12px] font-semibold transition-colors lg:min-h-8 ${
              basemap === "osm" ? "bg-brand text-brand-fg" : "text-ash hover:text-ink"
            }`}
          >
            Jalan
          </button>
        </div>

        <button
          type="button"
          onClick={resetIndonesia}
          title="Tampilkan seluruh Indonesia"
          aria-label="Atur ulang tampilan peta ke seluruh Indonesia"
          className="inline-flex min-h-10 items-center gap-1.5 rounded-[10px] border border-line bg-surface px-3 text-[12px] font-semibold text-ink shadow-sm transition-colors hover:border-brand/50 hover:text-brand lg:min-h-9"
        >
          <Compass size={14} aria-hidden />
          <span className="hidden sm:inline">Indonesia</span>
        </button>

        {home ? (
          <button
            type="button"
            onClick={flyHome}
            title="Fokus ke lokasi rumah"
            aria-label="Fokus peta ke lokasi rumah tersimpan"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-[10px] border border-brand-line bg-brand-soft px-3 text-[12px] font-semibold text-brand shadow-sm transition-colors hover:bg-brand hover:text-brand-fg lg:min-h-9"
          >
            <Home size={14} aria-hidden />
            <span className="hidden sm:inline">Rumah Saya</span>
          </button>
        ) : null}
      </div>

      {pickMode && !error ? (
        <div className="pointer-events-none absolute inset-x-3 bottom-3 z-20 flex justify-center">
          <p className="rounded-full bg-brand px-4 py-2 text-[13px] font-semibold text-brand-fg shadow-md">
            Ketuk atau klik titik lokasi rumah Anda di peta
          </p>
        </div>
      ) : null}

      {/* Legenda warna yang langsung dipahami semua kalangan */}
      {showLegend && !error ? (
        <div className="absolute bottom-[68px] left-2.5 z-10 flex max-w-[calc(100%-6rem)] flex-wrap items-center gap-x-3 gap-y-1 rounded-[12px] border border-line bg-surface/95 px-3 py-2 text-[11.5px] font-medium text-ink shadow-sm lg:bottom-3">
          {legend.map((entry) => (
            <span key={entry.label} className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: entry.color }} aria-hidden />
              <span>{entry.label}</span>
            </span>
          ))}
          {showPoskos ? (
            <span className="hidden items-center gap-1.5 sm:inline-flex">
              <span className="h-2.5 w-2.5 shrink-0 rounded-[3px] bg-brand" aria-hidden />
              <span>Posko</span>
            </span>
          ) : null}
          {selectedRadius ? (
            <span className="text-hazard-4">· Radius {selectedRadius.radiusKm} km</span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
