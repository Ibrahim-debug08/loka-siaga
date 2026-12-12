"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { GeoJSONSource, Map as MapLibreMap, Marker as MapLibreMarker } from "maplibre-gl";
import type { HazardItem, HazardKind } from "@loka/shared";
import type { LatLng } from "@/lib/geo";
import { circleFeature } from "@/lib/geo";
import { hazardGlyphMarkup } from "./hazard-kind-glyph";

const TILE_ATTRIB =
  '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, SRTM | © <a href="https://opentopomap.org">OpenTopoMap</a> (CC-BY-SA)';

function colorFor(level: number | null): string {
  if (level === 4) return "#B91C1C";
  if (level === 3) return "#C2410C";
  if (level === 2) return "#B45309";
  if (level === 1) return "#166534";
  return "#57534E";
}

export function HazardMap({
  items,
  activeKinds,
  selectedId,
  onSelect,
  home = null,
  pickMode = false,
  onPick,
  showRings = false,
  showLegend = true,
  filterInset = false,
  className = "h-[420px] lg:h-[620px]",
}: {
  items: HazardItem[];
  activeKinds: HazardKind[];
  selectedId: string | null;
  onSelect: (item: HazardItem) => void;
  home?: LatLng | null;
  pickMode?: boolean;
  onPick?: (loc: LatLng) => void;
  showRings?: boolean;
  showLegend?: boolean;
  filterInset?: boolean;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const maplibreRef = useRef<typeof import("maplibre-gl") | null>(null);
  const markersRef = useRef<MapLibreMarker[]>([]);
  const homeMarkerRef = useRef<MapLibreMarker | null>(null);
  const onSelectRef = useRef(onSelect);
  const onPickRef = useRef(onPick);
  const pickModeRef = useRef(pickMode);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  const [basemap, setBasemap] = useState<"topo" | "osm">("topo");

  onSelectRef.current = onSelect;
  onPickRef.current = onPick;
  pickModeRef.current = pickMode;

  useEffect(() => {
    let cancelled = false;
    let map: MapLibreMap | undefined;

    void (async () => {
      const maplibregl = await import("maplibre-gl");
      if (cancelled || !containerRef.current) return;
      // Worker dibundel turbopack memakai URL yang salah; pakai salinan statis dari public/.
      maplibregl.setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");
      maplibreRef.current = maplibregl;

      try {
        map = new maplibregl.Map({
        container: containerRef.current,
        center: [113.5, -2.2],
        zoom: 4.1,
        minZoom: 3,
        maxZoom: 17,
        attributionControl: { compact: true },
        style: {
          version: 8,
          sources: {
            topo: {
              type: "raster",
              tiles: ["https://a.tile.opentopomap.org/{z}/{x}/{y}.png"],
              tileSize: 256,
              maxzoom: 17,
              attribution: TILE_ATTRIB,
            },
            osm: {
              type: "raster",
              tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
              tileSize: 256,
              maxzoom: 19,
              attribution:
                '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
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
          paint: { "fill-color": "#171715", "fill-opacity": 0.025 },
        });
        map.addLayer({
          id: "rings-line",
          type: "line",
          source: "rings",
          paint: { "line-color": "#171715", "line-width": 1, "line-dasharray": [2, 2] },
        });
        map.addSource("source-radius", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
        map.addLayer({
          id: "source-radius-fill",
          type: "fill",
          source: "source-radius",
          paint: { "fill-color": "#171715", "fill-opacity": 0.05 },
        });
        map.addLayer({
          id: "source-radius-line",
          type: "line",
          source: "source-radius",
          paint: { "line-color": "#171715", "line-width": 1.2, "line-dasharray": [3, 2] },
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
      homeMarkerRef.current?.remove();
      homeMarkerRef.current = null;
      map?.remove();
      mapRef.current = null;
      maplibreRef.current = null;
    };
  }, []);

  // Penanda bahaya, difilter sesuai layer aktif.
  useEffect(() => {
    if (!ready || !mapRef.current || !maplibreRef.current) return;
    const map = mapRef.current;
    const maplibregl = maplibreRef.current;
    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current = [];

    const visible = items.filter((item) => activeKinds.includes(item.kind));
    for (const item of visible) {
      const el = document.createElement("button");
      el.type = "button";
      el.className = "loka-marker";
      el.innerHTML = hazardGlyphMarkup(item.kind);
      el.title = `${item.name} — ${item.status_label}`;
      el.setAttribute("aria-label", `${item.name}, ${item.status_label}. Pilih untuk detail.`);
      el.dataset.selected = String(selectedId === item.id);
      el.dataset.kind = item.kind;
      el.style.setProperty("--marker-ring", colorFor(item.level));
      const marker = new maplibregl.Marker({ element: el, anchor: "center" })
        .setLngLat([item.lng, item.lat])
        .addTo(map);
      el.addEventListener("click", (event) => {
        event.stopPropagation();
        onSelectRef.current(item);
      });
      markersRef.current.push(marker);
    }
  }, [ready, items, activeKinds, selectedId]);

  // Radius rekomendasi sumber untuk gunungapi / radius dampak puting beliung terpilih.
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

  // Zoom lembut ke item terpilih hanya bila peta belum menampilkan seluruh Indonesia.
  useEffect(() => {
    if (!ready || !selectedId || !mapRef.current) return;
    const item = items.find((h) => h.id === selectedId);
    if (!item) return;
    const map = mapRef.current;
    if (map.getZoom() < 4.5) return;
    if (Math.abs(map.getCenter().lng - item.lng) > 0.01 || Math.abs(map.getCenter().lat - item.lat) > 0.01) {
      map.easeTo({ center: [item.lng, item.lat], zoom: Math.max(map.getZoom(), 5.4), duration: 700 });
    }
  }, [ready, selectedId, items]);

  // Titik rumah + cincin jarak 5/10/25 km.
  useEffect(() => {
    if (!ready || !mapRef.current || !maplibreRef.current) return;
    const map = mapRef.current;
    const maplibregl = maplibreRef.current;

    homeMarkerRef.current?.remove();
    homeMarkerRef.current = null;

    const ringsSource = map.getSource("rings");
    const features = home && showRings ? [5, 10, 25].map((r) => circleFeature(home, r)) : [];
    if (ringsSource && "setData" in ringsSource) {
      (ringsSource as import("maplibre-gl").GeoJSONSource).setData({ type: "FeatureCollection", features });
    }

    if (home) {
      const el = document.createElement("div");
      el.className = "loka-home";
      el.title = "Lokasi rumah Anda";
      homeMarkerRef.current = new maplibregl.Marker({ element: el }).setLngLat([home.lng, home.lat]).addTo(map);
      map.easeTo({ center: [home.lng, home.lat], zoom: Math.max(map.getZoom(), 7), duration: 700 });
    }
  }, [ready, home, showRings]);

  // Mode pilih lokasi.
  useEffect(() => {
    if (!mapRef.current) return;
    mapRef.current.getCanvas().style.cursor = pickMode ? "crosshair" : "";
  }, [pickMode]);

  // Ganti basemap.
  useEffect(() => {
    if (!ready || !mapRef.current) return;
    mapRef.current.setLayoutProperty("basemap-topo", "visibility", basemap === "topo" ? "visible" : "none");
    mapRef.current.setLayoutProperty("basemap-osm", "visibility", basemap === "osm" ? "visible" : "none");
  }, [ready, basemap]);

  const legend = useMemo(
    () => [
      { color: "#166534", label: "Level I", short: "I" },
      { color: "#B45309", label: "Level II", short: "II" },
      { color: "#C2410C", label: "Level III", short: "III" },
      { color: "#B91C1C", label: "Level IV", short: "IV" },
      { color: "#57534E", label: "Tanpa level", short: "—" },
    ],
    [],
  );

  return (
    <div className={`relative min-w-0 overflow-hidden border border-line bg-[#e6e2d8] ${className}`} aria-label="Peta bahaya geologi interaktif">
      <div ref={containerRef} className="h-full w-full" />
      {error ? (
        <div className="absolute inset-0 z-10 grid place-items-center bg-[#e6e2d8] p-6">
          <p className="max-w-xs border border-line bg-surface px-4 py-3 text-center font-mono text-xs leading-relaxed text-ash">
            Peta interaktif memerlukan WebGL2. Buka dengan browser modern; daftar kejadian tetap tersedia di panel.
          </p>
        </div>
      ) : null}
      <div className={`absolute left-2 z-10 flex border border-line bg-surface p-0.5 ${error ? "hidden" : ""} ${filterInset ? "top-[68px]" : "top-2"}`}>
        <button
          type="button"
          onClick={() => setBasemap("topo")}
          aria-pressed={basemap === "topo"}
          className={`min-h-11 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wide lg:min-h-9 ${basemap === "topo" ? "bg-ink text-canvas" : "text-ash hover:text-ink"}`}
        >
          Topo
        </button>
        <button
          type="button"
          onClick={() => setBasemap("osm")}
          aria-pressed={basemap === "osm"}
          className={`min-h-11 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wide lg:min-h-9 ${basemap === "osm" ? "bg-ink text-canvas" : "text-ash hover:text-ink"}`}
        >
          OSM
        </button>
      </div>
      {showLegend && !error ? (
      <div className="absolute bottom-[60px] left-2 z-10 flex max-w-[calc(100%-9rem)] flex-wrap items-center gap-x-1.5 gap-y-0.5 border border-line bg-surface/95 px-2 py-1 lg:bottom-6 lg:block lg:max-w-[190px] lg:py-1.5">
        <p className="eyebrow hidden lg:block">Warna = level sumber</p>
        <div className="flex flex-nowrap gap-x-2 gap-y-0.5 lg:mt-1 lg:flex-wrap">
          {legend.map((entry) => (
            <span key={entry.label} className="flex items-center gap-1 font-mono text-[9px] text-ash">
              <span className="h-2 w-2 shrink-0" style={{ background: entry.color }} aria-hidden />
              <span className="hidden lg:inline">{entry.label}</span>
              <span className="lg:hidden">{entry.short}</span>
            </span>
          ))}
        </div>
        {selectedRadius ? (
          <p className="mt-0.5 font-mono text-[9px] text-ash">
            <span className="hidden lg:inline">Garis putus-putus: </span>radius sumber
          </p>
        ) : null}
        {home && showRings ? <p className="mt-1 font-mono text-[9px] text-ash">Cincin: 5 / 10 / 25 km</p> : null}
        {pickMode ? <p className="mt-1 font-mono text-[9px] font-semibold text-ink">Klik peta untuk memilih lokasi</p> : null}
      </div>
      ) : null}
    </div>
  );
}
