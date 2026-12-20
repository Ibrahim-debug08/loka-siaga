"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { HazardKind } from "@loka/shared";
import { HAZARD_KIND_LABEL, HAZARD_KINDS } from "@loka/shared";
import { BookOpen, Phone, ShieldAlert, X } from "lucide-react";
import { HAZARD_SOP } from "@/data/sop";
import { readCustomLocalNumbers, resolveEmergencyContacts, type CustomLocalNumbers } from "@/data/local-emergency";
import { useHomeLocation } from "@/lib/use-home";
import { HazardKindGlyph } from "./hazard-kind-glyph";
import { buttonClass } from "./ui";

const FRIENDLY_KIND: Record<HazardKind, string> = {
  volcano: "Gunung Meletus",
  earthquake: "Gempabumi",
  tsunami: "Tsunami",
  ground_movement: "Tanah Longsor",
  tornado: "Puting Beliung",
};

export function EmergencyHelper() {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const { home } = useHomeLocation();
  const [activeKind, setActiveKind] = useState<HazardKind>("earthquake");
  const [customNumbers, setCustomNumbers] = useState<CustomLocalNumbers>({ desaOrBpbd: "", puskesmas: "" });

  useEffect(() => {
    const sync = () => setCustomNumbers(readCustomLocalNumbers());
    sync();
    window.addEventListener("loka:storage", sync);
    return () => window.removeEventListener("loka:storage", sync);
  }, []);

  const { regionName, contacts } = useMemo(
    () => resolveEmergencyContacts(home, customNumbers),
    [home, customNumbers],
  );

  const openModal = () => {
    if (dialogRef.current && !dialogRef.current.open) {
      dialogRef.current.showModal();
    }
  };

  const closeModal = () => {
    if (dialogRef.current?.open) {
      dialogRef.current.close();
    }
  };

  const steps = HAZARD_SOP[activeKind].sections.during;

  return (
    <>
      <button
        type="button"
        onClick={openModal}
        aria-label="Buka panduan darurat cepat dan nomor 112"
        className="inline-flex min-h-11 items-center gap-1.5 rounded-[10px] border border-hazard-4/45 bg-tone-danger px-3 text-[13px] font-bold text-hazard-4 transition-colors hover:bg-hazard-4 hover:text-white lg:min-h-10"
      >
        <ShieldAlert size={15} aria-hidden />
        <span className="hidden sm:inline">Darurat</span>
        <span className="mono-num">112</span>
      </button>

      <dialog
        ref={dialogRef}
        aria-label="Bantuan dan langkah darurat cepat"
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
          <header className="flex items-start justify-between gap-3 border-b border-line bg-tone-danger px-5 py-4">
            <div>
              <h2 className="font-heading text-xl font-extrabold text-ink">Bantuan &amp; Langkah Darurat</h2>
              <p className="mt-1 text-[13px] text-ash">
                Tetap tenang. Pilih kejadian yang sedang berlangsung untuk melihat langkah penyelamatan segera.
              </p>
            </div>
            <button
              type="button"
              onClick={closeModal}
              aria-label="Tutup panduan darurat"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-[10px] border border-line bg-surface text-ash hover:border-ink hover:text-ink"
            >
              <X size={16} aria-hidden />
            </button>
          </header>

          <div className="scrollbar-slim space-y-4 overflow-y-auto p-5">
            <div>
              <p className="mb-2 text-[13px] font-bold text-ink">1. Sedang terjadi apa sekarang?</p>
              <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Pilih jenis bahaya darurat">
                {HAZARD_KINDS.map((kind) => {
                  const active = activeKind === kind;
                  return (
                    <button
                      key={kind}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveKind(kind)}
                      className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-semibold transition-colors ${
                        active
                          ? "border-brand bg-brand text-brand-fg"
                          : "border-line bg-surface text-ink hover:border-brand/50 hover:bg-inset"
                      }`}
                    >
                      <HazardKindGlyph kind={kind} size={15} />
                      {FRIENDLY_KIND[kind]}
                    </button>
                  );
                })}
              </div>

              <div className="mt-3 rounded-[12px] border border-hazard-4/30 bg-tone-danger/60 p-4">
                <p className="text-[13px] font-bold text-hazard-4">
                  Lakukan segera saat {HAZARD_KIND_LABEL[activeKind].toLowerCase()}:
                </p>
                <ol className="mt-2.5 space-y-2.5">
                  {steps.map((step, index) => (
                    <li key={step} className="flex items-start gap-2.5 text-[14.5px] font-medium leading-snug text-ink">
                      <span className="mono-num mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-hazard-4 text-[12px] font-bold text-white">
                        {index + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
                <div className="mt-3 flex justify-end">
                  <Link
                    href={`/panduan#${activeKind}`}
                    onClick={closeModal}
                    className="inline-flex min-h-9 items-center gap-1.5 text-[13px] font-semibold text-brand underline hover:text-brand-hover"
                  >
                    <BookOpen size={14} aria-hidden /> Lihat panduan lengkap sebelum &amp; sesudah
                  </Link>
                </div>
              </div>
            </div>

            <div>
              <p className="mb-2 text-[13px] font-bold text-ink">
                2. Hubungi petugas darurat{regionName ? ` (${regionName})` : ""}
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {contacts.map((entry) => {
                  const digits = entry.value.replace(/[^0-9+]/g, "");
                  const callable = digits.length >= 3;
                  return (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between gap-2 rounded-[12px] border border-line bg-surface px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-[12px] font-medium text-ash">{entry.label}</p>
                        <p className="mono-num font-heading text-base font-extrabold text-ink">{entry.value}</p>
                      </div>
                      {callable ? (
                        <a
                          href={`tel:${digits}`}
                          className={buttonClass("danger", "min-h-10 shrink-0 px-3 text-[13px]")}
                        >
                          <Phone size={14} aria-hidden /> Panggil
                        </a>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}
