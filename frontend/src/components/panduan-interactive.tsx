"use client";

import { useEffect, useMemo, useState } from "react";
import type { HazardKind } from "@loka/shared";
import { HAZARD_KIND_LABEL, HAZARD_KINDS } from "@loka/shared";
import { CalendarCheck, Check, Copy, LocateFixed, Phone, Plus, RotateCcw, Save, Search, Trash2 } from "lucide-react";
import { BAG_ITEMS, HAZARD_SOP } from "@/data/sop";
import {
  readCustomLocalNumbers,
  resolveEmergencyContacts,
  saveCustomLocalNumbers,
  type CustomLocalNumbers,
} from "@/data/local-emergency";
import { useHomeLocation } from "@/lib/use-home";
import { readJson, STORAGE_KEYS, writeJson } from "@/lib/storage";
import { HazardKindGlyph } from "./hazard-kind-glyph";
import { EmptyState, TextInput, buttonClass } from "./ui";

const SECTIONS = [
  { key: "before", label: "Sebelum terjadi" },
  { key: "during", label: "Saat terjadi" },
  { key: "after", label: "Sesudah terjadi" },
] as const;

type PhaseFilter = "all" | "before" | "during" | "after";

const QUICK_FAMILY_ITEMS = [
  "Obat rutin keluarga",
  "Susu & popok bayi",
  "Kacamata cadangan",
  "Makanan hewan peliharaan",
  "Alat bantu dengar & baterai",
];

interface BagState {
  checked: Record<string, boolean>;
  custom: string[];
  lastAuditIso: string | null;
}

const DEFAULT_BAG: BagState = {
  checked: {},
  custom: [],
  lastAuditIso: null,
};

function nextAuditDateLabel(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "-";
  const next = new Date(date.getTime() + 90 * 24 * 60 * 60 * 1000);
  return next.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
}

export function PanduanInteractive() {
  const { home, setHome } = useHomeLocation();
  const [selectedKind, setSelectedKind] = useState<"all" | HazardKind>("all");
  const [phaseFilter, setPhaseFilter] = useState<PhaseFilter>("all");
  const [query, setQuery] = useState("");
  const [bag, setBag] = useState<BagState>(DEFAULT_BAG);
  const [newItem, setNewItem] = useState("");
  const [copiedPhone, setCopiedPhone] = useState<string | null>(null);
  const [customNumbers, setCustomNumbers] = useState<CustomLocalNumbers>({ desaOrBpbd: "", puskesmas: "" });
  const [editingNumbers, setEditingNumbers] = useState(false);
  const [geoBusy, setGeoBusy] = useState(false);

  useEffect(() => {
    const saved = readJson<BagState>(STORAGE_KEYS.bag);
    if (saved && typeof saved === "object") {
      setBag({
        checked: saved.checked ?? {},
        custom: Array.isArray(saved.custom) ? saved.custom : [],
        lastAuditIso: typeof saved.lastAuditIso === "string" ? saved.lastAuditIso : null,
      });
    }
    setCustomNumbers(readCustomLocalNumbers());
  }, []);

  const { regionName, contacts: emergencyContacts } = useMemo(
    () => resolveEmergencyContacts(home, customNumbers),
    [home, customNumbers],
  );

  const detectLocationForNumbers = () => {
    if (!("geolocation" in navigator)) return;
    setGeoBusy(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setHome({ lat: pos.coords.latitude, lng: pos.coords.longitude }, "Lokasi Saya");
        setGeoBusy(false);
      },
      () => setGeoBusy(false),
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  };

  const handleSaveCustomNumbers = (e: React.FormEvent) => {
    e.preventDefault();
    saveCustomLocalNumbers(customNumbers);
    setEditingNumbers(false);
  };

  const persistBag = (next: BagState) => {
    setBag(next);
    writeJson(STORAGE_KEYS.bag, next);
  };

  const allBagItems = useMemo(() => [...BAG_ITEMS, ...bag.custom], [bag.custom]);
  const bagDoneCount = useMemo(
    () => allBagItems.filter((item) => Boolean(bag.checked[item])).length,
    [allBagItems, bag.checked],
  );
  const bagPercent = allBagItems.length > 0 ? Math.round((bagDoneCount / allBagItems.length) * 100) : 0;

  const toggleBagItem = (item: string) => {
    persistBag({
      ...bag,
      checked: { ...bag.checked, [item]: !bag.checked[item] },
    });
  };

  const addItemByName = (rawName: string) => {
    const trimmed = rawName.trim();
    if (!trimmed) return;
    if (allBagItems.some((existing) => existing.toLowerCase() === trimmed.toLowerCase())) return;
    persistBag({
      ...bag,
      custom: [...bag.custom, trimmed],
    });
  };

  const addCustomBagItem = (e: React.FormEvent) => {
    e.preventDefault();
    addItemByName(newItem);
    setNewItem("");
  };

  const removeCustomBagItem = (item: string) => {
    const nextChecked = { ...bag.checked };
    delete nextChecked[item];
    persistBag({
      ...bag,
      checked: nextChecked,
      custom: bag.custom.filter((c) => c !== item),
    });
  };

  const markAuditedToday = () => {
    persistBag({
      ...bag,
      lastAuditIso: new Date().toISOString(),
    });
  };

  const resetBag = () => {
    persistBag({
      checked: {},
      custom: bag.custom,
      lastAuditIso: null,
    });
  };

  const visibleKinds = useMemo(() => {
    const base = selectedKind === "all" ? ([...HAZARD_KINDS] as HazardKind[]) : [selectedKind];
    const q = query.trim().toLowerCase();
    if (!q) return base;
    return base.filter((kind) => {
      const sop = HAZARD_SOP[kind];
      const text = [
        HAZARD_KIND_LABEL[kind],
        sop.title,
        sop.summary,
        ...sop.sections.before,
        ...sop.sections.during,
        ...sop.sections.after,
      ]
        .join(" ")
        .toLowerCase();
      return text.includes(q);
    });
  }, [selectedKind, query]);

  const activeSections = useMemo(
    () => (phaseFilter === "all" ? SECTIONS : SECTIONS.filter((s) => s.key === phaseFilter)),
    [phaseFilter],
  );

  const copyPhone = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedPhone(value);
      window.setTimeout(() => setCopiedPhone(null), 1800);
    } catch {
      // Clipboard tidak tersedia.
    }
  };

  const remainingQuickSuggestions = QUICK_FAMILY_ITEMS.filter(
    (item) => !allBagItems.some((existing) => existing.toLowerCase() === item.toLowerCase()),
  );

  return (
    <div className="space-y-5">
      {/* Bilah filter ramah pengguna */}
      <div className="no-print panel space-y-3 p-4">
        <div className="grid gap-2.5 md:grid-cols-[1fr_auto]">
          <div className="relative">
            <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ash" aria-hidden />
            <label htmlFor="panduan-search" className="sr-only">
              Cari langkah keselamatan
            </label>
            <input
              id="panduan-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari langkah (contoh: abu vulkanik, gempa, listrik, lereng)…"
              className="min-h-11 w-full rounded-[10px] border border-line bg-canvas pl-10 pr-3.5 text-[14px] text-ink placeholder:text-ash/75 focus:border-brand focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter waktu kejadian">
            {[
              { key: "all", label: "Semua tahap" },
              { key: "before", label: "Sebelum" },
              { key: "during", label: "Saat terjadi" },
              { key: "after", label: "Sesudah" },
            ].map((phase) => (
              <button
                key={phase.key}
                type="button"
                aria-pressed={phaseFilter === phase.key}
                onClick={() => setPhaseFilter(phase.key as PhaseFilter)}
                className={`min-h-11 rounded-[10px] border px-3.5 text-[13px] font-semibold transition-colors ${
                  phaseFilter === phase.key
                    ? phase.key === "during"
                      ? "border-hazard-4 bg-hazard-4 text-white"
                      : "border-brand bg-brand text-brand-fg"
                    : "border-line bg-surface text-ash hover:border-brand/40 hover:text-ink"
                }`}
              >
                {phase.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Pilih jenis bencana">
          <button
            type="button"
            aria-pressed={selectedKind === "all"}
            onClick={() => setSelectedKind("all")}
            className={`inline-flex min-h-10 items-center rounded-full border px-3.5 text-[13px] font-semibold transition-colors ${
              selectedKind === "all"
                ? "border-brand bg-brand text-brand-fg"
                : "border-line bg-surface text-ash hover:border-brand/40 hover:text-ink"
            }`}
          >
            Semua bahaya
          </button>
          {HAZARD_KINDS.map((kind) => (
            <button
              key={kind}
              type="button"
              aria-pressed={selectedKind === kind}
              onClick={() => setSelectedKind(kind)}
              className={`inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-semibold transition-colors ${
                selectedKind === kind
                  ? "border-brand bg-brand text-brand-fg"
                  : "border-line bg-surface text-ash hover:border-brand/40 hover:text-ink"
              }`}
            >
              <HazardKindGlyph kind={kind} size={14} />
              {HAZARD_KIND_LABEL[kind]}
            </button>
          ))}
          <a
            href="#tas-siaga"
            className="ml-auto inline-flex min-h-10 items-center rounded-full border border-brand-line bg-brand-soft px-3.5 text-[12.5px] font-bold text-brand hover:bg-brand hover:text-brand-fg"
          >
            Tas Siaga ({bagDoneCount}/{allBagItems.length})
          </a>
        </div>
      </div>

      {/* Kartu langkah keselamatan */}
      {visibleKinds.length === 0 ? (
        <EmptyState
          title="Langkah tidak ditemukan"
          action={
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSelectedKind("all");
                setPhaseFilter("all");
              }}
              className={buttonClass("secondary", "min-h-10 px-4 text-[13px]")}
            >
              <RotateCcw size={14} aria-hidden /> Tampilkan semua panduan
            </button>
          }
        >
          Tidak ada panduan yang cocok dengan kata kunci &ldquo;{query}&rdquo;.
        </EmptyState>
      ) : (
        visibleKinds.map((kind) => {
          const sop = HAZARD_SOP[kind];
          return (
            <section key={kind} id={kind} className="panel scroll-mt-24 overflow-hidden">
              <header className="flex flex-wrap items-start justify-between gap-2 border-b border-line bg-inset/50 px-4 py-3.5">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-[12px] bg-brand-soft text-brand">
                    <HazardKindGlyph kind={kind} size={20} />
                  </span>
                  <div>
                    <h2 className="font-heading text-lg font-extrabold text-ink">{sop.title}</h2>
                    <p className="mt-0.5 text-[13.5px] leading-relaxed text-ash">{sop.summary}</p>
                  </div>
                </div>
              </header>
              <div
                className={`grid gap-0 ${
                  activeSections.length === 3 ? "sm:grid-cols-3" : activeSections.length === 2 ? "sm:grid-cols-2" : ""
                }`}
              >
                {activeSections.map((section) => {
                  const isDuring = section.key === "during";
                  return (
                    <div
                      key={section.key}
                      className={`border-t border-line p-4 first:border-t-0 sm:border-l sm:border-t-0 sm:first:border-l-0 ${
                        isDuring ? "bg-tone-danger/45" : ""
                      }`}
                    >
                      <p className={`text-[13px] font-bold ${isDuring ? "text-hazard-4" : "text-brand"}`}>
                        {section.label}
                      </p>
                      <ol className="mt-2.5 space-y-2.5">
                        {sop.sections[section.key].map((item, index) => (
                          <li key={item} className="flex gap-2.5 text-[13.5px] leading-relaxed text-ink">
                            <span
                              className={`mono-num mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11px] font-bold ${
                                isDuring ? "bg-hazard-4 text-white" : "bg-inset text-ash"
                              }`}
                            >
                              {index + 1}
                            </span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })
      )}

      {/* Pelacak Tas Siaga Interaktif */}
      <section id="tas-siaga" className="panel scroll-mt-24 overflow-hidden">
        <header className="border-b border-line bg-brand-soft/55 px-4 py-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-heading text-xl font-extrabold text-ink">Pelacak Isi Tas Siaga Keluarga</h2>
              <p className="mt-1 text-[13.5px] text-ash">
                Centang barang yang sudah disiapkan dalam satu tas dekat pintu keluar. Tersimpan otomatis di perangkat ini.
              </p>
            </div>
            <div className="rounded-[12px] border border-brand-line bg-surface px-3.5 py-2 text-right">
              <p className="mono-num font-heading text-xl font-extrabold leading-none text-brand">
                {bagDoneCount}/{allBagItems.length}
              </p>
              <p className="mt-0.5 text-[11.5px] font-semibold text-ash">{bagPercent}% siap</p>
            </div>
          </div>

          <div
            className="mt-3.5 h-2.5 w-full overflow-hidden rounded-full bg-surface"
            role="progressbar"
            aria-valuenow={bagPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Kelengkapan tas siaga"
          >
            <div
              className={`h-full rounded-full transition-all ${bagPercent === 100 ? "bg-hazard-1" : "bg-brand"}`}
              style={{ width: `${bagPercent}%` }}
            />
          </div>

          <div className="no-print mt-3 flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-ash">
            <span>
              {bag.lastAuditIso
                ? `Diperiksa terakhir: ${new Date(bag.lastAuditIso).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })} · Cek lagi: ${nextAuditDateLabel(bag.lastAuditIso)}`
                : "Belum ada catatan pemeriksaan berkala (disarankan tiap 3 bulan)."}
            </span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={markAuditedToday}
                className={buttonClass("secondary", "min-h-9 px-3 text-[12.5px]")}
              >
                <CalendarCheck size={14} aria-hidden /> Tandai diperiksa hari ini
              </button>
              {bagDoneCount > 0 ? (
                <button
                  type="button"
                  onClick={resetBag}
                  className={buttonClass("ghost", "min-h-9 px-3 text-[12.5px]")}
                >
                  <RotateCcw size={13} aria-hidden /> Reset centang
                </button>
              ) : null}
            </div>
          </div>
        </header>

        <ul className="grid gap-x-6 gap-y-1 p-4 sm:grid-cols-2">
          {allBagItems.map((item) => {
            const checked = Boolean(bag.checked[item]);
            const isCustom = bag.custom.includes(item);
            return (
              <li key={item} className="flex items-center justify-between gap-2 border-b border-line/70 py-1">
                <label className="flex min-h-11 flex-1 cursor-pointer items-center gap-3 py-1.5 text-[14px] leading-snug">
                  <span
                    aria-hidden
                    className={`grid h-5 w-5 shrink-0 place-items-center rounded-[6px] border transition-colors ${
                      checked ? "border-brand bg-brand text-brand-fg" : "border-ash/50 bg-surface"
                    }`}
                  >
                    {checked ? <Check size={13} strokeWidth={3} /> : null}
                  </span>
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={checked}
                    onChange={() => toggleBagItem(item)}
                  />
                  <span className={checked ? "text-ash line-through" : "font-medium text-ink"}>{item}</span>
                </label>
                {isCustom ? (
                  <button
                    type="button"
                    onClick={() => removeCustomBagItem(item)}
                    aria-label={`Hapus ${item} dari tas siaga`}
                    className="no-print grid h-9 w-9 shrink-0 place-items-center rounded-[8px] text-ash hover:bg-tone-danger hover:text-hazard-4"
                  >
                    <Trash2 size={14} aria-hidden />
                  </button>
                ) : null}
              </li>
            );
          })}
        </ul>

        <div className="no-print space-y-2.5 border-t border-line bg-inset/50 p-4">
          {remainingQuickSuggestions.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[12px] font-semibold text-ash">Tambah cepat:</span>
              {remainingQuickSuggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => addItemByName(suggestion)}
                  className="inline-flex min-h-9 items-center gap-1 rounded-full border border-line bg-surface px-3 text-[12px] font-semibold text-ink transition-colors hover:border-brand hover:bg-brand-soft hover:text-brand"
                >
                  <Plus size={12} aria-hidden /> {suggestion}
                </button>
              ))}
            </div>
          ) : null}

          <form onSubmit={addCustomBagItem} className="flex flex-wrap gap-2">
            <label htmlFor="bag-custom-input" className="sr-only">
              Tambah barang khusus keluarga ke tas siaga
            </label>
            <TextInput
              id="bag-custom-input"
              value={newItem}
              onChange={(e) => setNewItem(e.target.value)}
              maxLength={90}
              placeholder="Atau tulis kebutuhan khusus keluarga lainnya…"
              className="min-w-0 flex-1"
            />
            <button type="submit" className={buttonClass("primary", "shrink-0")} disabled={!newItem.trim()}>
              <Plus size={15} aria-hidden /> Tambah
            </button>
          </form>
        </div>
      </section>

      {/* Nomor Darurat Otomatis Sesuai Wilayah */}
      <section className="panel overflow-hidden">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3.5">
          <div>
            <h2 className="font-heading text-lg font-extrabold text-ink">
              Nomor Darurat Penting{regionName ? ` · ${regionName}` : ""}
            </h2>
            <p className="mt-0.5 text-[12.5px] text-ash">
              {regionName
                ? `Nomor BPBD & layanan darurat disesuaikan otomatis dengan wilayah terdekat dari ${home?.label ?? "lokasi Anda"}.`
                : "Aktifkan lokasi untuk menampilkan nomor BPBD provinsi terdekat secara otomatis."}
            </p>
          </div>
          <div className="no-print flex flex-wrap gap-1.5">
            {!home ? (
              <button
                type="button"
                onClick={detectLocationForNumbers}
                disabled={geoBusy}
                className={buttonClass("primary", "min-h-9 px-3 text-[12px]")}
              >
                <LocateFixed size={13} aria-hidden /> {geoBusy ? "Mencari…" : "Deteksi nomor lokal"}
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setEditingNumbers((v) => !v)}
              className={buttonClass("secondary", "min-h-9 px-3 text-[12px]")}
            >
              {editingNumbers ? "Tutup ubah" : "Ubah nomor desa / Puskesmas"}
            </button>
          </div>
        </header>

        {editingNumbers ? (
          <form
            onSubmit={handleSaveCustomNumbers}
            className="no-print grid gap-2.5 border-b border-line bg-inset/60 p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
          >
            <label className="block">
              <span className="mb-1 block text-[12px] font-semibold text-ink">Nomor BPBD / Kantor Desa lokal</span>
              <TextInput
                value={customNumbers.desaOrBpbd}
                onChange={(e) => setCustomNumbers((prev) => ({ ...prev, desaOrBpbd: e.target.value }))}
                placeholder="Kosongkan untuk pakai nomor BPBD otomatis"
                maxLength={40}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[12px] font-semibold text-ink">Nomor Puskesmas / Klinik terdekat</span>
              <TextInput
                value={customNumbers.puskesmas}
                onChange={(e) => setCustomNumbers((prev) => ({ ...prev, puskesmas: e.target.value }))}
                placeholder="Kosongkan untuk pakai PSC 119 otomatis"
                maxLength={40}
              />
            </label>
            <button type="submit" className={buttonClass("primary", "min-h-11 px-4 text-[13px]")}>
              <Save size={14} aria-hidden /> Simpan
            </button>
          </form>
        ) : null}

        <div className="grid gap-2.5 p-4 sm:grid-cols-2">
          {emergencyContacts.map((entry) => {
            const digits = entry.value.replace(/[^0-9+]/g, "");
            const callable = digits.length >= 3;
            return (
              <div
                key={entry.id}
                className={`flex items-center justify-between gap-3 rounded-[12px] border px-3.5 py-3 ${
                  entry.isRegional ? "border-brand-line bg-brand-soft/45" : "border-line bg-canvas"
                }`}
              >
                <div className="min-w-0">
                  <p className="truncate text-[12.5px] font-semibold text-ink">{entry.label}</p>
                  <p className="mono-num font-heading text-lg font-extrabold text-ink">{entry.value}</p>
                  {entry.note ? <p className="truncate text-[11px] text-ash">{entry.note}</p> : null}
                </div>
                <div className="no-print flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void copyPhone(entry.value)}
                    aria-label={`Salin nomor ${entry.label}`}
                    className="inline-flex min-h-10 items-center gap-1 rounded-[8px] border border-line bg-surface px-2.5 text-[12px] font-semibold text-ink hover:border-brand/50"
                  >
                    {copiedPhone === entry.value ? (
                      <>
                        <Check size={13} className="text-hazard-1" aria-hidden /> Tersalin
                      </>
                    ) : (
                      <>
                        <Copy size={13} aria-hidden /> Salin
                      </>
                    )}
                  </button>
                  {callable ? (
                    <a href={`tel:${digits}`} className={buttonClass("danger", "min-h-10 px-3 text-[12.5px]")}>
                      <Phone size={13} aria-hidden /> Panggil
                    </a>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
