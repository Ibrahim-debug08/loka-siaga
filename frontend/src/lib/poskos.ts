"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PoskoListResponseSchema, type Posko, type PoskoMeta } from "@loka/shared";
import { api } from "./api";
import { readJson, STORAGE_KEYS, writeJson } from "./storage";

export interface PoskoState {
  poskos: Posko[];
  meta: PoskoMeta | null;
  loading: boolean;
  error: string | null;
  fromCache: boolean;
}

export function usePoskos() {
  const [state, setState] = useState<PoskoState>({
    poskos: [],
    meta: null,
    loading: true,
    error: null,
    fromCache: false,
  });
  const mounted = useRef(true);

  const reload = useCallback(async () => {
    try {
      const res = await api.get<unknown>("/api/poskos");
      const parsed = PoskoListResponseSchema.parse(res);
      if (!mounted.current) return;
      writeJson(STORAGE_KEYS.poskoSnapshot, parsed);
      setState({ poskos: parsed.data, meta: parsed.meta, loading: false, error: null, fromCache: false });
    } catch (err) {
      const cached = readJson<unknown>(STORAGE_KEYS.poskoSnapshot);
      const parsed = cached ? PoskoListResponseSchema.safeParse(cached) : null;
      if (!mounted.current) return;
      if (parsed?.success) {
        setState({
          poskos: parsed.data.data,
          meta: parsed.data.meta,
          loading: false,
          error: "Menampilkan snapshot posko terakhir. Data mungkin sudah berubah.",
          fromCache: true,
        });
      } else {
        setState({
          poskos: [],
          meta: null,
          loading: false,
          error: err instanceof Error ? err.message : "Gagal memuat data posko",
          fromCache: false,
        });
      }
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    void reload();
    return () => {
      mounted.current = false;
    };
  }, [reload]);

  return { ...state, reload };
}
