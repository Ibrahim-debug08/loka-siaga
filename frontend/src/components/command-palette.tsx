"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  ClipboardList,
  Compass,
  Map as MapIcon,
  Moon,
  Phone,
  Printer,
  Radar,
  Search,
  Sun,
  Tent,
  X,
} from "lucide-react";
import { HAZARD_KIND_LABEL, HAZARD_KINDS, HazardResponseSchema, PoskoListResponseSchema } from "@loka/shared";
import type { HazardItem, Posko } from "@loka/shared";
import { readJson, STORAGE_KEYS } from "@/lib/storage";
import { useTheme } from "@/lib/theme";
import { HazardKindGlyph } from "./hazard-kind-glyph";
import { triggerReadinessPanel } from "./readiness-panel";

interface PaletteItem {
  id: string;
  group: "Bahaya" | "Posko" | "Navigasi" | "Aksi";
  title: string;
  subtitle: string;
  keywords: string;
  kind?: HazardItem["kind"];
  icon?: "map" | "radar" | "posko" | "panduan" | "simulator" | "kartu" | "theme" | "phone" | "compass";
  onSelect: () => void;
}

export function CommandPalette() {
  const router = useRouter();
  const { theme, toggle: toggleTheme } = useTheme();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [hazards, setHazards] = useState<HazardItem[]>([]);
  const [poskos, setPoskos] = useState<Posko[]>([]);

  const loadSnapshotData = useCallback(() => {
    const rawHazards = readJson<unknown>(STORAGE_KEYS.hazardSnapshot);
    if (rawHazards) {
      const parsed = HazardResponseSchema.safeParse(rawHazards);
      if (parsed.success) {
        const d = parsed.data.data;
        setHazards([
          ...d.volcanoes,
          ...d.earthquakes,
          ...d.tsunamis,
          ...d.ground_movements,
          ...d.tornadoes,
        ]);
      }
    }
    const rawPoskos = readJson<unknown>(STORAGE_KEYS.poskoSnapshot);
    if (rawPoskos) {
      const parsed = PoskoListResponseSchema.safeParse(rawPoskos);
      if (parsed.success) setPoskos(parsed.data.data);
    }
  }, []);

  const openDialog = useCallback(() => {
    loadSnapshotData();
    setQuery("");
    setActiveIndex(0);
    setOpen(true);
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
    requestAnimationFrame(() => inputRef.current?.focus());
  }, [loadSnapshotData]);

  const closeDialog = useCallback(() => {
    setOpen(false);
    const dialog = dialogRef.current;
    if (dialog && dialog.open) {
      dialog.close();
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (dialogRef.current?.open) {
          closeDialog();
        } else {
          openDialog();
        }
      }
    };
    const onCustomOpen = () => openDialog();
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("loka:open-command", onCustomOpen);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("loka:open-command", onCustomOpen);
    };
  }, [openDialog, closeDialog]);

  const items = useMemo<PaletteItem[]>(() => {
    const go = (href: string) => {
      closeDialog();
      router.push(href);
    };

    const navItems: PaletteItem[] = [
      { id: "nav-map", group: "Navigasi", title: "Peta Multi-Bahaya", subtitle: "Beranda pemantauan peta dan daftar kejadian", keywords: "peta beranda map bahaya", icon: "map", onSelect: () => go("/") },
      { id: "nav-jarak", group: "Navigasi", title: "Radar Jarak & Lokasi Rumah", subtitle: "Hitung jarak Haversine dan ceklis aksi personal", keywords: "jarak radar rumah lokasi haversine ceklis", icon: "radar", onSelect: () => go("/jarak") },
      { id: "nav-posko", group: "Navigasi", title: "Direktori Posko Relawan", subtitle: "Kapasitas, status jalur, peta posko, dan logistik", keywords: "posko relawan evakuasi shelter logistik", icon: "posko", onSelect: () => go("/posko") },
      { id: "nav-panduan", group: "Navigasi", title: "Panduan Mitigasi & Tas Siaga", subtitle: "Langkah sebelum, saat, sesudah dan pelacak Tas Siaga", keywords: "panduan mitigasi sop tas siaga darurat", icon: "panduan", onSelect: () => go("/panduan") },
      { id: "nav-simulator", group: "Navigasi", title: "Simulator Mitigasi", subtitle: "5 skenario latihan keputusan dengan umpan balik", keywords: "simulator latihan kuis skenario", icon: "simulator", onSelect: () => go("/simulator") },
      { id: "nav-kartu", group: "Navigasi", title: "Kartu Siaga Keluarga A5", subtitle: "Buat, unduh QR, dan cetak kartu darurat keluarga", keywords: "kartu siaga cetak qr keluarga a5", icon: "kartu", onSelect: () => go("/kartu-siaga") },
      ...HAZARD_KINDS.map((kind) => ({
        id: `sop-${kind}`,
        group: "Navigasi" as const,
        title: `Panduan ${HAZARD_KIND_LABEL[kind]}`,
        subtitle: "Langsung ke langkah mitigasi di halaman Panduan",
        keywords: `panduan sop ${HAZARD_KIND_LABEL[kind].toLowerCase()}`,
        kind,
        onSelect: () => go(`/panduan#${kind}`),
      })),
    ];

    const hazardItems: PaletteItem[] = hazards.map((h) => ({
      id: `hazard-${h.id}`,
      group: "Bahaya",
      title: h.name,
      subtitle: `${HAZARD_KIND_LABEL[h.kind]} · ${h.status_label} · ${h.province}`,
      keywords: `${h.name} ${h.province} ${h.status_label} ${HAZARD_KIND_LABEL[h.kind]}`,
      kind: h.kind,
      onSelect: () => go(`/?pilih=${encodeURIComponent(h.id)}`),
    }));

    const poskoItems: PaletteItem[] = poskos.map((p) => ({
      id: `posko-${p.id}`,
      group: "Posko",
      title: p.name,
      subtitle: `${p.village} · Kapasitas ${p.capacity.toLocaleString("id-ID")} · Jalur ${p.route_status}`,
      keywords: `${p.name} ${p.village} ${p.route_status} posko`,
      icon: "posko",
      onSelect: () => go(`/posko?pilih=${encodeURIComponent(p.id)}`),
    }));

    const actionItems: PaletteItem[] = [
      {
        id: "act-theme",
        group: "Aksi",
        title: theme === "dark" ? "Ganti ke Mode Siang (Terang)" : "Ganti ke Mode Malam Lapangan (Gelap)",
        subtitle: "Ubah kontras layar untuk penggunaan siang atau malam",
        keywords: "tema dark light malam siang gelap terang",
        icon: "theme",
        onSelect: () => {
          toggleTheme();
          closeDialog();
        },
      },
      {
        id: "act-112",
        group: "Aksi",
        title: "Panggilan Darurat Nasional 112",
        subtitle: "Buka dialer telepon ke nomor darurat 112",
        keywords: "darurat 112 telepon sos emergency",
        icon: "phone",
        onSelect: () => {
          closeDialog();
          window.location.href = "tel:112";
        },
      },
      {
        id: "act-readiness",
        group: "Aksi",
        title: "Ringkasan Kesiapsiagaan & Cadangan JSON",
        subtitle: "Lihat progres 4 pilar dan ekspor atau impor rencana lokal",
        keywords: "kesiapsiagaan siap backup cadangan ekspor impor json",
        icon: "compass",
        onSelect: () => {
          closeDialog();
          triggerReadinessPanel();
        },
      },
      {
        id: "act-bag",
        group: "Aksi",
        title: "Buka Ceklis Tas Siaga",
        subtitle: "Periksa kelengkapan tas darurat keluarga",
        keywords: "tas siaga checklist perlengkapan",
        icon: "compass",
        onSelect: () => go("/panduan#tas-siaga"),
      },
    ];

    return [...hazardItems, ...poskoItems, ...navItems, ...actionItems];
  }, [hazards, poskos, theme, toggleTheme, router, closeDialog]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return [
        ...items.filter((i) => i.group === "Aksi"),
        ...items.filter((i) => i.group === "Bahaya").slice(0, 5),
        ...items.filter((i) => i.group === "Navigasi").slice(0, 6),
      ];
    }
    return items
      .filter((item) => `${item.title} ${item.subtitle} ${item.keywords}`.toLowerCase().includes(q))
      .slice(0, 14);
  }, [items, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((prev) => (filtered.length > 0 ? (prev + 1) % filtered.length : 0));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((prev) => (filtered.length > 0 ? (prev - 1 + filtered.length) % filtered.length : 0));
    } else if (event.key === "Enter" && filtered[activeIndex]) {
      event.preventDefault();
      filtered[activeIndex].onSelect();
    }
  };

  const renderIcon = (item: PaletteItem) => {
    if (item.kind) return <HazardKindGlyph kind={item.kind} size={15} className="shrink-0 text-ash" />;
    switch (item.icon) {
      case "map": return <MapIcon size={15} className="shrink-0 text-ash" aria-hidden />;
      case "radar": return <Radar size={15} className="shrink-0 text-ash" aria-hidden />;
      case "posko": return <Tent size={15} className="shrink-0 text-ash" aria-hidden />;
      case "panduan": return <BookOpen size={15} className="shrink-0 text-ash" aria-hidden />;
      case "simulator": return <ClipboardList size={15} className="shrink-0 text-ash" aria-hidden />;
      case "kartu": return <Printer size={15} className="shrink-0 text-ash" aria-hidden />;
      case "theme": return theme === "dark" ? <Sun size={15} className="shrink-0 text-ash" aria-hidden /> : <Moon size={15} className="shrink-0 text-ash" aria-hidden />;
      case "phone": return <Phone size={15} className="shrink-0 text-hazard-4" aria-hidden />;
      default: return <Compass size={15} className="shrink-0 text-ash" aria-hidden />;
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-label="Pencarian cepat LOKA-SIAGA"
      className="loka-dialog"
      onCancel={(e) => {
        e.preventDefault();
        closeDialog();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) closeDialog();
      }}
    >
      <div className="flex flex-col overflow-hidden">
        <div className="flex items-center gap-2 border-b border-line px-3 py-2.5">
          <Search size={16} className="shrink-0 text-ash" aria-hidden />
          <label htmlFor="loka-command-input" className="sr-only">
            Cari gunungapi, gempa, posko, panduan, atau aksi
          </label>
          <input
            ref={inputRef}
            id="loka-command-input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Cari bahaya, posko, panduan, atau aksi cepat…"
            className="min-h-10 w-full bg-transparent text-[14px] text-ink placeholder:text-ash/75 focus:outline-none"
            autoComplete="off"
          />
          <button
            type="button"
            onClick={closeDialog}
            aria-label="Tutup pencarian cepat"
            className="grid h-10 w-10 shrink-0 place-items-center border border-line bg-canvas text-ash hover:border-ink hover:text-ink"
          >
            <X size={15} aria-hidden />
          </button>
        </div>

        <div className="scrollbar-slim max-h-[54dvh] overflow-y-auto p-2" role="listbox" aria-label="Hasil pencarian">
          {filtered.length === 0 ? (
            <div className="px-3 py-8 text-center">
              <p className="font-heading text-sm font-bold text-ink">Tidak ada hasil untuk &ldquo;{query}&rdquo;</p>
              <p className="mt-1 text-xs text-ash">Coba nama gunungapi, provinsi, posko, atau kata kunci seperti &ldquo;tas siaga&rdquo;.</p>
            </div>
          ) : (
            <ul className="space-y-1">
              {filtered.map((item, index) => {
                const isActive = index === activeIndex;
                return (
                  <li key={item.id} role="option" aria-selected={isActive}>
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={item.onSelect}
                      className={`flex min-h-12 w-full items-center gap-3 rounded-[10px] border px-3 py-2 text-left transition-colors ${
                        isActive
                          ? "border-brand-line bg-brand-soft text-ink"
                          : "border-transparent bg-surface text-ink hover:bg-inset"
                      }`}
                    >
                      {renderIcon(item)}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-heading text-[14px] font-bold leading-tight">{item.title}</span>
                        <span className="mt-0.5 block truncate text-[12px] text-ash">{item.subtitle}</span>
                      </span>
                      <span className="shrink-0 rounded-full border border-line bg-surface px-2 py-0.5 text-[11px] font-semibold text-ash">
                        {item.group}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-canvas px-3 py-2 font-mono text-[10px] text-ash">
          <div className="flex items-center gap-3">
            <span><kbd>↑</kbd> <kbd>↓</kbd> pilih</span>
            <span><kbd>Enter</kbd> buka</span>
            <span><kbd>Esc</kbd> tutup</span>
          </div>
          <span>{open ? `${filtered.length} hasil` : ""}</span>
        </footer>
      </div>
    </dialog>
  );
}

export function triggerCommandPalette() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("loka:open-command"));
  }
}
