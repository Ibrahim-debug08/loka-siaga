"use client";

import { useEffect, useMemo, useState } from "react";
import type { HazardKind } from "@loka/shared";
import { HAZARD_KIND_LABEL } from "@loka/shared";
import { Check } from "lucide-react";
import { HAZARD_SOP } from "@/data/sop";
import { readJson, STORAGE_KEYS, writeJson } from "@/lib/storage";

const PHASES = [
  { key: "before", label: "Sebelum" },
  { key: "during", label: "Saat" },
  { key: "after", label: "Sesudah" },
] as const;

type PhaseKey = (typeof PHASES)[number]["key"];

export function Checklist({ kind }: { kind: HazardKind }) {
  const sop = HAZARD_SOP[kind];
  const allIds = useMemo(
    () => PHASES.flatMap((phase) => sop.sections[phase.key].map((_, index) => `${phase.key}-${index}`)),
    [sop],
  );
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const saved = readJson<Record<string, boolean>>(STORAGE_KEYS.checklist(kind));
    setChecked(saved ?? {});
  }, [kind]);

  const toggle = (id: string) => {
    setChecked((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      writeJson(STORAGE_KEYS.checklist(kind), next);
      return next;
    });
  };

  const done = allIds.filter((id) => checked[id]).length;

  return (
    <section aria-labelledby={`checklist-${kind}`} className="panel">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2">
        <div>
          <h3 id={`checklist-${kind}`} className="font-heading text-sm font-bold">
            Ceklis aksi personal · {HAZARD_KIND_LABEL[kind]}
          </h3>
          <p className="text-[11px] text-ash">Tersimpan otomatis di perangkat ini.</p>
        </div>
        <span className="mono-num border border-line bg-canvas px-2 py-1 text-[10px] font-semibold">
          {done}/{allIds.length}
        </span>
      </header>
      <div className="grid gap-0 sm:grid-cols-3">
        {PHASES.map((phase) => (
          <div key={phase.key} className="border-t border-line p-2.5 first:border-t-0 sm:border-l sm:border-t-0 sm:first:border-l-0">
            <p className="eyebrow">{phase.label}</p>
            <ul className="mt-1.5 space-y-2">
              {sop.sections[phase.key as PhaseKey].map((item, index) => {
                const id = `${phase.key}-${index}`;
                const isChecked = Boolean(checked[id]);
                return (
                  <li key={id}>
                    <label className="flex min-h-11 cursor-pointer items-start gap-2 py-1 text-[12px] leading-snug">
                      <span
                        aria-hidden
                        className={`mt-0.5 grid h-4 w-4 shrink-0 place-items-center border ${
                          isChecked ? "border-ink bg-ink text-canvas" : "border-line bg-surface"
                        }`}
                      >
                        {isChecked ? <Check size={11} strokeWidth={3} /> : null}
                      </span>
                      <input
                        type="checkbox"
                        className="sr-only"
                        checked={isChecked}
                        onChange={() => toggle(id)}
                      />
                      <span className={isChecked ? "text-ash line-through" : "text-ink"}>{item}</span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
