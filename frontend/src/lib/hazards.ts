"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  HazardResponseSchema,
  type HazardData,
  type HazardMeta,
  type HazardResponse,
} from "@loka/shared";
import { api } from "./api";
import { readJson, STORAGE_KEYS, writeJson } from "./storage";

interface Snapshot {
  data: HazardData;
  meta: HazardMeta;
  savedAt: string;
}

export interface HazardsState {
  data: HazardData | null;
  meta: HazardMeta | null;
  loading: boolean;
  error: string | null;
  offline: boolean;
  fromCache: boolean;
}

const REFRESH_MS = 60_000;

function readSnapshot(): Snapshot | null {
  const raw = readJson<unknown>(STORAGE_KEYS.hazardSnapshot);
  if (!raw) return null;
  const parsed = HazardResponseSchema.safeParse(raw);
  if (!parsed.success) return null;
  return {
    data: parsed.data.data,
    meta: parsed.data.meta,
    savedAt: new Date().toISOString(),
  };
}

export function useHazards() {
  const [state, setState] = useState<HazardsState>({
    data: null,
    meta: null,
    loading: true,
    error: null,
    offline: false,
    fromCache: false,
  });
  const mounted = useRef(true);

  const load = useCallback(async (options?: { background?: boolean }) => {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      const snapshot = readSnapshot();
      if (!mounted.current) return;
      setState({
        data: snapshot?.data ?? null,
        meta: snapshot?.meta ? { ...snapshot.meta, is_stale: true } : null,
        loading: false,
        error: snapshot ? null : "Tidak ada snapshot data tersimpan. Sambungkan internet untuk memuat panduan.",
        offline: true,
        fromCache: Boolean(snapshot),
      });
      return;
    }

    if (!options?.background) {
      setState((prev) => ({ ...prev, loading: prev.data === null, error: null }));
    }

    try {
      const res = await api.get<HazardResponse>("/api/hazards");
      if (!mounted.current) return;
      const snapshot: Snapshot = { data: res.data, meta: res.meta, savedAt: new Date().toISOString() };
      writeJson(STORAGE_KEYS.hazardSnapshot, res);
      window.dispatchEvent(new CustomEvent("loka:meta", { detail: res.meta }));
      setState({ data: res.data, meta: res.meta, loading: false, error: null, offline: false, fromCache: false });
    } catch (err) {
      if (!mounted.current) return;
      const snapshot = readSnapshot();
      setState({
        data: snapshot?.data ?? null,
        meta: snapshot?.meta ? { ...snapshot.meta, is_stale: true } : null,
        loading: false,
        error: snapshot ? null : err instanceof Error ? err.message : "Gagal memuat data bahaya",
        offline: typeof navigator !== "undefined" ? !navigator.onLine : false,
        fromCache: Boolean(snapshot),
      });
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    void load();

    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible" && navigator.onLine) void load({ background: true });
    }, REFRESH_MS);

    const onOnline = () => void load();
    const onOffline = () => {
      const snapshot = readSnapshot();
      setState((prev) => ({
        ...prev,
        offline: true,
        fromCache: Boolean(snapshot),
        meta: (prev.meta ?? snapshot?.meta ?? null) ? { ...(prev.meta ?? snapshot!.meta), is_stale: true } : null,
        data: prev.data ?? snapshot?.data ?? null,
        error: snapshot ? null : prev.error,
      }));
    };

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      mounted.current = false;
      window.clearInterval(timer);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [load]);

  return { ...state, reload: () => void load() };
}
