"use client";

import { useMemo, useState } from "react";
import type { Posko } from "@loka/shared";
import { ROUTE_STATUS_LABEL } from "@loka/shared";
import { Tent, Users, MapPin, Phone, Package, ChevronRight } from "lucide-react";
import { usePoskos } from "@/lib/poskos";
import { formatDateTimeWib, formatCoord } from "@/lib/format";
import { PoskoMetaLine } from "./posko-meta-line";
import { AlertNote, EmptyState, Select, TextInput } from "./ui";

const ROUTE_TONE: Record<Posko["route_status"], string> = {
  terbuka: "border-hazard-1 text-hazard-1",
  terbatas: "border-hazard-2 text-hazard-2",
  tertutup: "border-hazard-4 text-hazard-4",
};

export function PoskoDirectory() {
  const { poskos, meta, loading, error, fromCache } = usePoskos();
  const [query, setQuery] = useState("");
  const [route, setRoute] = useState<"semua" | Posko["route_status"]>("semua");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return poskos.filter((posko) => {
      if (route !== "semua" && posko.route_status !== route) return false;
      if (!q) return true;
      return `${posko.name} ${posko.village}`.toLowerCase().includes(q);
    });
  }, [poskos, query, route]);

  const selected = filtered.find((posko) => posko.id === selectedId) ?? filtered[0] ?? null;

  return (
    <div className="grid gap-3 lg:grid-cols-[380px_minmax(0,1fr)]">
      <aside className="space-y-2">
        <div className="panel space-y-2 p-2.5">
          <div className="grid grid-cols-[1fr_auto] gap-2">
            <TextInput
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari posko atau desa…"
              aria-label="Cari posko"
            />
            <Select value={route} onChange={(e) => setRoute(e.target.value as typeof route)} aria-label="Filter jalur">
              <option value="semua">Semua jalur</option>
              <option value="terbuka">Terbuka</option>
              <option value="terbatas">Terbatas</option>
              <option value="tertutup">Tertutup</option>
            </Select>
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
              return (
                <li key={posko.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(posko.id)}
                    aria-pressed={active}
                    className={`w-full border bg-surface px-2.5 py-2 text-left ${
                      active ? "border-ink ring-1 ring-ink" : "border-line hover:border-ash"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 font-mono text-[9px] uppercase tracking-wide text-ash">
                        <Tent size={11} aria-hidden /> Posko
                      </span>
                      <span className={`border px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase ${ROUTE_TONE[posko.route_status]}`}>
                        {ROUTE_STATUS_LABEL[posko.route_status]}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate font-heading text-[13px] font-bold">{posko.name}</p>
                    <p className="truncate text-[11px] text-ash">{posko.village}</p>
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {meta ? <div className="border border-line bg-surface p-2.5"><PoskoMetaLine meta={meta} /></div> : null}
      </aside>

      <section className="min-w-0" aria-label="Detail posko">
        {selected ? (
          <article className="panel overflow-hidden">
            <header className="border-b border-line px-3 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-ash">
                  <Tent size={13} aria-hidden /> Posko relawan
                </span>
                <span className={`border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${ROUTE_TONE[selected.route_status]}`}>
                  Jalur {ROUTE_STATUS_LABEL[selected.route_status]}
                </span>
              </div>
              <h2 className="mt-1.5 font-heading text-xl font-bold leading-tight">{selected.name}</h2>
              <p className="mt-1 flex items-center gap-1 text-xs text-ash">
                <MapPin size={12} aria-hidden /> {selected.village} · {formatCoord(selected.lat, selected.lng)}
              </p>
            </header>

            <dl className="grid gap-x-5 px-3 py-2 sm:grid-cols-2">
              <div className="border-t border-line py-2 first:border-t-0">
                <dt className="eyebrow">Kapasitas</dt>
                <dd className="mono-num mt-0.5 inline-flex items-center gap-1 text-[13px]">
                  <Users size={13} aria-hidden /> {selected.capacity.toLocaleString("id-ID")} orang
                </dd>
              </div>
              <div className="border-t border-line py-2 first:border-t-0">
                <dt className="eyebrow">Kontak</dt>
                <dd className="mono-num mt-0.5 inline-flex items-center gap-1 text-[13px]">
                  <Phone size={13} aria-hidden /> {selected.contact || "—"}
                </dd>
              </div>
              <div className="border-t border-line py-2">
                <dt className="eyebrow">Kebutuhan logistik</dt>
                <dd className="mt-0.5 inline-flex items-start gap-1 text-[13px]">
                  <Package size={13} className="mt-0.5 shrink-0" aria-hidden /> {selected.logistics_needs || "—"}
                </dd>
              </div>
              <div className="border-t border-line py-2">
                <dt className="eyebrow">Diperbarui</dt>
                <dd className="mono-num mt-0.5 text-[13px]">{formatDateTimeWib(selected.updated_at)}</dd>
              </div>
            </dl>

            {selected.photos.length > 0 ? (
              <div className="border-t border-line px-3 py-2">
                <p className="eyebrow">Foto kondisi</p>
                <ul className="mt-1.5 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                  {selected.photos.map((photo) => (
                    <li key={photo.id} className="border border-line bg-canvas">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={photo.url} alt={`Foto ${selected.name}`} className="h-28 w-full object-cover" loading="lazy" />
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-canvas px-3 py-2">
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
