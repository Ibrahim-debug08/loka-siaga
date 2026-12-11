"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LatLng } from "./geo";
import { readJson, STORAGE_KEYS, writeJson } from "./storage";

export interface HomeLocation extends LatLng {
  label: string;
  savedAt: string;
}

export function useHomeLocation() {
  const [home, setHomeState] = useState<HomeLocation | null>(null);
  const [loaded, setLoaded] = useState(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    const raw = readJson<unknown>(STORAGE_KEYS.home);
    if (raw && typeof raw === "object") {
      const candidate = raw as Record<string, unknown>;
      const lat = candidate.lat;
      const lng = candidate.lng;
      const label = candidate.label;
      if (
        typeof lat === "number" && Number.isFinite(lat) && lat >= -90 && lat <= 90 &&
        typeof lng === "number" && Number.isFinite(lng) && lng >= -180 && lng <= 180 &&
        typeof label === "string"
      ) {
        setHomeState({
          lat,
          lng,
          label,
          savedAt: typeof candidate.savedAt === "string" ? candidate.savedAt : new Date().toISOString(),
        });
      }
    }
    setLoaded(true);
    return () => {
      mounted.current = false;
    };
  }, []);

  const setHome = useCallback((location: LatLng, label: string) => {
    const next: HomeLocation = {
      lat: location.lat,
      lng: location.lng,
      label: label.trim() || "Lokasi rumah",
      savedAt: new Date().toISOString(),
    };
    writeJson(STORAGE_KEYS.home, next);
    if (mounted.current) setHomeState(next);
    return next;
  }, []);

  const clearHome = useCallback(() => {
    writeJson(STORAGE_KEYS.home, null);
    if (mounted.current) setHomeState(null);
  }, []);

  return { home, loaded, setHome, clearHome };
}

export function useOnlineStatus(): boolean {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  return online;
}
