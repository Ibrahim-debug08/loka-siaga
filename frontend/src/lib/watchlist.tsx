"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { readJson, STORAGE_KEYS, writeJson } from "./storage";

const EVENT = "loka:watchlist";

/** Daftar pantauan disimpan lokal; disinkronkan antar komponen lewat event window. */
export function useWatchlist() {
  const [ids, setIds] = useState<string[]>([]);
  const idsRef = useRef<string[]>([]);

  useEffect(() => {
    const sync = () => {
      const next = readJson<string[]>(STORAGE_KEYS.watchlist) ?? [];
      idsRef.current = next;
      setIds(next);
    };
    sync();
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const toggle = useCallback((id: string) => {
    const prev = idsRef.current;
    const next = prev.includes(id) ? prev.filter((value) => value !== id) : [...prev, id];
    idsRef.current = next;
    setIds(next);
    writeJson(STORAGE_KEYS.watchlist, next);
    window.dispatchEvent(new Event(EVENT));
  }, []);

  return { ids, watched: useMemo(() => new Set(ids), [ids]), toggle };
}
