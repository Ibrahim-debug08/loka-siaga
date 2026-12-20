"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { HAZARD_KINDS } from "@loka/shared";
import {
  Check,
  ChevronRight,
  Download,
  ShieldCheck,
  Upload,
  X,
} from "lucide-react";
import { BAG_ITEMS } from "@/data/sop";
import { SIMULATOR_SCENARIOS } from "@/data/simulator";
import { readJson, STORAGE_KEYS, writeJson } from "@/lib/storage";
import { AlertNote, buttonClass } from "./ui";

interface ReadinessState {
  homeDone: boolean;
  homeLabel: string | null;
  bagChecked: number;
  bagTotal: number;
  bagDone: boolean;
  cardDone: boolean;
  cardFields: number;
  simDoneCount: number;
  simDone: boolean;
}

function readReadiness(): ReadinessState {
  const home = readJson<{ lat?: number; lng?: number; label?: string }>(STORAGE_KEYS.home);
  const homeDone = Boolean(home && typeof home.lat === "number" && typeof home.lng === "number");

  const bag = readJson<{ checked?: Record<string, boolean>; custom?: string[] }>(STORAGE_KEYS.bag);
  const custom = Array.isArray(bag?.custom) ? bag.custom : [];
  const allBag = [...BAG_ITEMS, ...custom];
  const bagChecked = allBag.filter((item) => Boolean(bag?.checked?.[item])).length;
  const bagDone = allBag.length > 0 && bagChecked >= Math.ceil(allBag.length * 0.5);

  const card = readJson<{ family?: string; meetingPoint?: string; contacts?: string }>(STORAGE_KEYS.contacts);
  const cardFields = [card?.family, card?.meetingPoint, card?.contacts].filter(
    (v) => typeof v === "string" && v.trim().length > 0,
  ).length;
  const cardDone = cardFields === 3;

  const sim = readJson<Record<string, unknown>>(STORAGE_KEYS.simulator);
  const simDoneCount = sim && typeof sim === "object" ? Object.keys(sim).length : 0;
  const simDone = simDoneCount >= 1;

  return {
    homeDone,
    homeLabel: homeDone && typeof home?.label === "string" ? home.label : null,
    bagChecked,
    bagTotal: allBag.length,
    bagDone,
    cardDone,
    cardFields,
    simDoneCount,
    simDone,
  };
}

const EMPTY_READINESS: ReadinessState = {
  homeDone: false,
  homeLabel: null,
  bagChecked: 0,
  bagTotal: BAG_ITEMS.length,
  bagDone: false,
  cardDone: false,
  cardFields: 0,
  simDoneCount: 0,
  simDone: false,
};

export function ReadinessControl() {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [state, setState] = useState<ReadinessState>(EMPTY_READINESS);
  const [notice, setNotice] = useState<{ tone: "success" | "warning"; text: string } | null>(null);

  const refresh = useCallback(() => {
    setState(readReadiness());
  }, []);

  useEffect(() => {
    refresh();
    const onChange = () => refresh();
    const onOpen = () => {
      refresh();
      setNotice(null);
      if (dialogRef.current && !dialogRef.current.open) {
        dialogRef.current.showModal();
      }
    };
    window.addEventListener("loka:storage", onChange);
    window.addEventListener("storage", onChange);
    window.addEventListener("loka:open-readiness", onOpen);
    return () => {
      window.removeEventListener("loka:storage", onChange);
      window.removeEventListener("storage", onChange);
      window.removeEventListener("loka:open-readiness", onOpen);
    };
  }, [refresh]);

  const openModal = () => {
    refresh();
    setNotice(null);
    if (dialogRef.current && !dialogRef.current.open) {
      dialogRef.current.showModal();
    }
  };

  const closeModal = () => {
    if (dialogRef.current?.open) {
      dialogRef.current.close();
    }
  };

  const pillars = [
    {
      key: "home",
      done: state.homeDone,
      title: "Lokasi rumah",
      detail: state.homeDone ? `Tersimpan: ${state.homeLabel ?? "Lokasi rumah"}` : "Belum diatur di Radar Jarak",
      href: "/jarak",
      cta: state.homeDone ? "Ubah" : "Atur",
    },
    {
      key: "bag",
      done: state.bagDone,
      title: "Tas Siaga keluarga",
      detail: `${state.bagChecked}/${state.bagTotal} barang tercentang (target minimal 50%)`,
      href: "/panduan#tas-siaga",
      cta: "Periksa",
    },
    {
      key: "card",
      done: state.cardDone,
      title: "Kartu Siaga A5",
      detail: state.cardDone
        ? "Nama keluarga, titik kumpul, dan kontak darurat lengkap"
        : `${state.cardFields}/3 kolom inti terisi`,
      href: "/kartu-siaga",
      cta: state.cardDone ? "Cetak" : "Lengkapi",
    },
    {
      key: "sim",
      done: state.simDone,
      title: "Latihan Simulator",
      detail: `${state.simDoneCount}/${SIMULATOR_SCENARIOS.length} skenario selesai`,
      href: "/simulator",
      cta: state.simDone ? "Latih lagi" : "Mulai",
    },
  ];

  const completed = pillars.filter((p) => p.done).length;

  const exportBackup = () => {
    const payload: Record<string, unknown> = {
      version: 1,
      exported_at: new Date().toISOString(),
      data: {
        home: readJson(STORAGE_KEYS.home),
        bag: readJson(STORAGE_KEYS.bag),
        contacts: readJson(STORAGE_KEYS.contacts),
        watchlist: readJson(STORAGE_KEYS.watchlist),
        simulator: readJson(STORAGE_KEYS.simulator),
        checklists: Object.fromEntries(
          HAZARD_KINDS.map((kind) => [kind, readJson(STORAGE_KEYS.checklist(kind))]),
        ),
      },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const stamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `loka-siaga-cadangan-${stamp}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setNotice({ tone: "success", text: "Cadangan rencana keluarga diunduh sebagai berkas JSON." });
  };

  const importBackup = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as { version?: number; data?: Record<string, unknown> };
      if (!parsed || typeof parsed !== "object" || !parsed.data || typeof parsed.data !== "object") {
        setNotice({ tone: "warning", text: "Format berkas tidak dikenali. Gunakan berkas cadangan dari LOKA-SIAGA." });
        return;
      }
      const d = parsed.data;
      if (d.home && typeof d.home === "object") writeJson(STORAGE_KEYS.home, d.home);
      if (d.bag && typeof d.bag === "object") writeJson(STORAGE_KEYS.bag, d.bag);
      if (d.contacts && typeof d.contacts === "object") writeJson(STORAGE_KEYS.contacts, d.contacts);
      if (Array.isArray(d.watchlist)) writeJson(STORAGE_KEYS.watchlist, d.watchlist);
      if (d.simulator && typeof d.simulator === "object") writeJson(STORAGE_KEYS.simulator, d.simulator);
      if (d.checklists && typeof d.checklists === "object") {
        const lists = d.checklists as Record<string, unknown>;
        for (const kind of HAZARD_KINDS) {
          if (lists[kind] && typeof lists[kind] === "object") {
            writeJson(STORAGE_KEYS.checklist(kind), lists[kind]);
          }
        }
      }
      refresh();
      setNotice({ tone: "success", text: "Cadangan lokal berhasil dipulihkan ke perangkat ini." });
    } catch {
      setNotice({ tone: "warning", text: "Berkas JSON tidak dapat dibaca atau rusak." });
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={openModal}
        aria-label={`Kesiapsiagaan keluarga: ${completed} dari 4 langkah selesai. Buka ringkasan.`}
        className="hidden min-h-10 items-center gap-2 rounded-[10px] border border-line bg-surface px-3 text-[13px] font-semibold text-ink transition-colors hover:border-brand/50 hover:bg-inset md:inline-flex"
      >
        <ShieldCheck size={15} className={completed === 4 ? "text-hazard-1" : "text-brand"} aria-hidden />
        <span className="mono-num">Siaga {completed}/4</span>
        <span className="hidden items-center gap-0.5 xl:flex" aria-hidden>
          {pillars.map((p) => (
            <span
              key={p.key}
              className={`h-2 w-2 rounded-full ${
                p.done ? "bg-hazard-1" : "bg-line"
              }`}
            />
          ))}
        </span>
      </button>

      <dialog
        ref={dialogRef}
        aria-label="Ringkasan kesiapsiagaan keluarga"
        className="loka-dialog"
        onCancel={(e) => {
          e.preventDefault();
          closeModal();
        }}
        onClick={(e) => {
          if (e.target === dialogRef.current) closeModal();
        }}
      >
        <div className="flex flex-col overflow-hidden">
          <header className="flex items-start justify-between gap-3 border-b border-line px-4 py-3">
            <div>
              <h2 className="font-heading text-lg font-bold leading-tight text-ink">
                Kesiapsiagaan Keluarga ({completed}/4)
              </h2>
              <p className="mt-1 text-[12px] leading-snug text-ash">
                Dihitung langsung dari data yang Anda simpan di perangkat ini. Tidak dikirim ke server.
              </p>
            </div>
            <button
              type="button"
              onClick={closeModal}
              aria-label="Tutup panel kesiapsiagaan"
              className="grid h-10 w-10 shrink-0 place-items-center border border-line bg-canvas text-ash hover:border-ink hover:text-ink"
            >
              <X size={15} aria-hidden />
            </button>
          </header>

          <div className="space-y-3 p-4">
            {completed === 4 ? (
              <AlertNote tone="success">
                Keempat pilar dasar siap. Periksa ulang isi Tas Siaga setiap 3 bulan dan cetak kartu terbaru bila kontak berubah.
              </AlertNote>
            ) : null}

            <ul className="divide-y divide-line overflow-hidden rounded-[12px] border border-line bg-surface">
              {pillars.map((pillar) => (
                <li key={pillar.key} className="flex items-center justify-between gap-3 px-3.5 py-3">
                  <div className="flex min-w-0 items-start gap-2.5">
                    <span
                      aria-hidden
                      className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border ${
                        pillar.done
                          ? "border-hazard-1 bg-hazard-1 text-white"
                          : "border-line bg-canvas text-ash"
                      }`}
                    >
                      {pillar.done ? <Check size={12} strokeWidth={3} /> : null}
                    </span>
                    <div className="min-w-0">
                      <p className="font-heading text-[14px] font-bold leading-tight text-ink">{pillar.title}</p>
                      <p className="mt-0.5 text-[12px] leading-snug text-ash">{pillar.detail}</p>
                    </div>
                  </div>
                  <Link
                    href={pillar.href}
                    onClick={closeModal}
                    className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-[8px] border border-line bg-canvas px-3 text-[12px] font-semibold text-ink hover:border-brand hover:text-brand"
                  >
                    {pillar.cta} <ChevronRight size={13} aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>

            <div className="rounded-[12px] border border-line bg-inset p-3.5">
              <p className="font-heading text-[13px] font-bold text-ink">Cadangan &amp; Pemulihan Lokal</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-ash">
                Simpan rencana rumah, tas siaga, kartu keluarga, dan pantauan sebagai berkas JSON untuk dipindahkan ke
                ponsel anggota keluarga lain tanpa akun.
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={exportBackup}
                  className={buttonClass("primary", "min-h-10 px-3 text-xs")}
                >
                  <Download size={13} aria-hidden /> Ekspor cadangan (.json)
                </button>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className={buttonClass("secondary", "min-h-10 px-3 text-xs")}
                >
                  <Upload size={13} aria-hidden /> Impor cadangan
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={(e) => void importBackup(e)}
                  className="sr-only"
                  aria-label="Pilih berkas JSON cadangan LOKA-SIAGA"
                />
              </div>
              {notice ? <div className="mt-2"><AlertNote tone={notice.tone}>{notice.text}</AlertNote></div> : null}
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}

export function triggerReadinessPanel() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("loka:open-readiness"));
  }
}
