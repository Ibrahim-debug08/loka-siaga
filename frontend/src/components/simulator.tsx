"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { HAZARD_KIND_LABEL } from "@loka/shared";
import { BookOpen, Check, ChevronRight, RotateCcw, TriangleAlert, X } from "lucide-react";
import { SIMULATOR_DISCLAIMER, SIMULATOR_SCENARIOS, type SimulatorScenario } from "@/data/simulator";
import { readJson, STORAGE_KEYS, writeJson } from "@/lib/storage";
import { HazardKindGlyph } from "./hazard-kind-glyph";
import { AlertNote, buttonClass } from "@/components/ui";

interface SavedRecord {
  bestScore: number;
  maxScore: number;
  completedAt: string;
}

type SimulatorHistory = Record<string, SavedRecord>;

function scoreLabel(score: number, max: number): string {
  const ratio = max > 0 ? score / max : 0;
  if (ratio >= 0.9) return "Sangat siap";
  if (ratio >= 0.7) return "Cukup siap";
  if (ratio >= 0.5) return "Perlu latihan";
  return "Risiko tinggi";
}

export function Simulator() {
  const [scenarioId, setScenarioId] = useState<string | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [finished, setFinished] = useState(false);
  const [history, setHistory] = useState<SimulatorHistory>({});

  useEffect(() => {
    const saved = readJson<SimulatorHistory>(STORAGE_KEYS.simulator);
    if (saved && typeof saved === "object") setHistory(saved);
  }, []);

  const scenario: SimulatorScenario | null = useMemo(
    () => SIMULATOR_SCENARIOS.find((s) => s.id === scenarioId) ?? null,
    [scenarioId],
  );

  const step = scenario?.steps[stepIndex];
  const selected = step ? answers[step.id] : undefined;
  const maxScore = scenario ? scenario.steps.reduce((sum, s) => sum + Math.max(...s.options.map((o) => o.score)), 0) : 0;
  const score = scenario
    ? scenario.steps.reduce((sum, s) => {
        const answer = answers[s.id];
        return sum + (s.options.find((o) => o.id === answer)?.score ?? 0);
      }, 0)
    : 0;

  const start = (id: string) => {
    setScenarioId(id);
    setStepIndex(0);
    setAnswers({});
    setFinished(false);
  };

  const choose = useCallback(
    (optionId: string) => {
      if (!step || selected) return;
      setAnswers((prev) => ({ ...prev, [step.id]: optionId }));
    },
    [step, selected],
  );

  const next = useCallback(() => {
    if (!scenario) return;
    if (stepIndex + 1 < scenario.steps.length) {
      setStepIndex((i) => i + 1);
    } else {
      setFinished(true);
      setHistory((prev) => {
        const existing = prev[scenario.id];
        const bestScore = existing ? Math.max(existing.bestScore, score) : score;
        const updated: SimulatorHistory = {
          ...prev,
          [scenario.id]: {
            bestScore,
            maxScore,
            completedAt: new Date().toISOString(),
          },
        };
        writeJson(STORAGE_KEYS.simulator, updated);
        return updated;
      });
    }
  }, [scenario, stepIndex, score, maxScore]);

  // Pintasan papan ketik: 1/2/3 untuk memilih, Enter untuk lanjut.
  useEffect(() => {
    if (!scenario || finished || !step) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT")) {
        return;
      }
      if (!selected && ["1", "2", "3", "4"].includes(event.key)) {
        const idx = Number(event.key) - 1;
        const opt = step.options[idx];
        if (opt) {
          event.preventDefault();
          choose(opt.id);
        }
      } else if (selected && event.key === "Enter") {
        event.preventDefault();
        next();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [scenario, finished, step, selected, choose, next]);

  const completedCount = Object.keys(history).length;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2 border-b border-line pb-3">
        <div>
          <h1 className="font-heading text-2xl font-extrabold leading-none sm:text-3xl">Simulator Mitigasi</h1>
          <p className="mt-1.5 max-w-2xl text-[13px] leading-snug text-ash">
            Uji keputusan Anda pada lima skenario bahaya geologi dan cuaca ekstrem. Setiap pilihan diberi umpan balik
            dan skor terbaik tersimpan di perangkat ini.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="mono-num rounded-full border border-brand-line bg-brand-soft px-3 py-1 text-[12px] font-bold text-brand">
            {completedCount}/{SIMULATOR_SCENARIOS.length} selesai
          </span>
          {scenario ? (
            <button
              type="button"
              className={buttonClass("secondary", "px-2.5 py-1.5 text-xs")}
              onClick={() => start(scenario.id)}
            >
              <RotateCcw size={12} aria-hidden /> Ulangi skenario
            </button>
          ) : null}
        </div>
      </div>

      <AlertNote>{SIMULATOR_DISCLAIMER}</AlertNote>

      {!scenario ? (
        <div className="grid gap-2.5 sm:grid-cols-2">
          {SIMULATOR_SCENARIOS.map((item, index) => {
            const record = history[item.id];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => start(item.id)}
                className="group rounded-[14px] border border-line bg-surface p-4 text-left transition-colors hover:border-brand hover:bg-brand-soft/30"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-brand">
                    <HazardKindGlyph kind={item.kind} size={15} />
                    {HAZARD_KIND_LABEL[item.kind]}
                  </span>
                  {record ? (
                    <span className="mono-num rounded-full border border-hazard-1/40 bg-tone-success px-2.5 py-0.5 text-[11px] font-bold text-hazard-1">
                      Skor terbaik {record.bestScore}/{record.maxScore}
                    </span>
                  ) : (
                    <ChevronRight size={16} className="text-ash group-hover:text-brand" aria-hidden />
                  )}
                </div>
                <p className="mt-2 font-heading text-[16px] font-bold leading-snug text-ink">{item.title}</p>
                <p className="mt-1.5 line-clamp-3 text-[13px] leading-relaxed text-ash">{item.intro}</p>
                <p className="mt-3 text-[12px] font-semibold text-brand">
                  {item.steps.length} pertanyaan · {record ? "Ulangi latihan" : "Mulai latihan"}
                </p>
              </button>
            );
          })}
        </div>
      ) : finished ? (
        <div className="panel overflow-hidden">
          <header className="border-b border-line px-3.5 py-3">
            <p className="eyebrow">{HAZARD_KIND_LABEL[scenario.kind]} · selesai</p>
            <h2 className="mt-1 font-heading text-xl font-bold">{scenario.title}</h2>
            <p className="mt-1 text-[13px] text-ash">
              Skor keputusan:{" "}
              <span className="mono-num font-heading text-lg font-extrabold text-ink">
                {score}/{maxScore}
              </span>{" "}
              ({scoreLabel(score, maxScore)})
            </p>
          </header>
          <ol className="divide-y divide-line">
            {scenario.steps.map((s, index) => {
              const answer = s.options.find((o) => o.id === answers[s.id]);
              return (
                <li key={s.id} className="px-3.5 py-3">
                  <div className="flex items-start gap-2.5">
                    <span
                      className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center border ${
                        answer?.correct
                          ? "border-hazard-1 bg-hazard-1 text-canvas"
                          : "border-hazard-4 bg-hazard-4 text-white"
                      }`}
                      aria-hidden
                    >
                      {answer?.correct ? <Check size={12} strokeWidth={3} /> : <X size={12} strokeWidth={3} />}
                    </span>
                    <div>
                      <p className="eyebrow">Keputusan {String(index + 1).padStart(2, "0")}</p>
                      <p className="mt-0.5 text-[13px] font-semibold text-ink">{s.prompt}</p>
                      <p className="mt-1 text-[12px] text-ash">
                        Jawaban Anda: <span className="font-medium text-ink">{answer?.text ?? "-"}</span>
                      </p>
                      <p className="mt-1 border-l-2 border-line pl-2 text-[12px] leading-relaxed text-ash">
                        {answer?.feedback}
                      </p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
          <div className="flex flex-wrap gap-2 border-t border-line bg-canvas px-3.5 py-3">
            <button type="button" className={buttonClass("primary")} onClick={() => start(scenario.id)}>
              <RotateCcw size={13} aria-hidden /> Ulangi
            </button>
            <Link href={`/panduan#${scenario.kind}`} className={buttonClass("secondary")}>
              <BookOpen size={13} aria-hidden /> Pelajari Panduan {HAZARD_KIND_LABEL[scenario.kind]}
            </Link>
            <button type="button" className={buttonClass("ghost")} onClick={() => setScenarioId(null)}>
              Pilih skenario lain
            </button>
          </div>
        </div>
      ) : step ? (
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="panel overflow-hidden">
            <div className="border-b border-line px-3.5 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="eyebrow">{scenario.title}</p>
                <span className="mono-num font-mono text-[10px] uppercase tracking-wide text-ash">
                  {stepIndex + 1}/{scenario.steps.length}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-full bg-inset" aria-hidden>
                <div
                  className="h-1.5 bg-ink transition-all"
                  style={{ width: `${((stepIndex + (selected ? 1 : 0)) / scenario.steps.length) * 100}%` }}
                />
              </div>
            </div>

            <div className="px-3.5 py-3.5">
              <p className="border border-line bg-inset px-3 py-2 text-[13px] leading-relaxed text-ink">{step.context}</p>
              <h2 className="mt-3 font-heading text-lg font-bold leading-tight">{step.prompt}</h2>

              <ul className="mt-3 space-y-2">
                {step.options.map((option, optionIdx) => {
                  const active = selected === option.id;
                  const reveal = Boolean(selected);
                  const tone = !reveal
                    ? "border-line bg-surface hover:border-brand hover:bg-brand-soft/30"
                    : option.correct
                      ? "border-hazard-1 bg-tone-success"
                      : active
                        ? "border-hazard-4 bg-tone-danger"
                        : "border-line bg-surface opacity-70";
                  return (
                    <li key={option.id}>
                      <button
                        type="button"
                        onClick={() => choose(option.id)}
                        disabled={reveal}
                        aria-pressed={active}
                        className={`flex w-full items-start gap-2.5 rounded-[12px] border px-3.5 py-3 text-left text-[14px] leading-snug transition-colors ${tone}`}
                      >
                        <kbd className="mt-0.5 hidden shrink-0 sm:inline">{optionIdx + 1}</kbd>
                        <span className="flex-1 text-ink">{option.text}</span>
                      </button>
                      {reveal ? (
                        <p className="mt-1 flex items-start gap-1.5 px-1 text-[11px] leading-relaxed text-ash">
                          <TriangleAlert size={11} className="mt-0.5 shrink-0" aria-hidden />
                          {option.feedback}
                        </p>
                      ) : null}
                    </li>
                  );
                })}
              </ul>

              {selected ? (
                <div className="mt-3 flex items-center justify-between gap-2">
                  <span className="hidden font-mono text-[10px] text-ash sm:inline">
                    Tekan <kbd>Enter</kbd> untuk lanjut
                  </span>
                  <button type="button" className={buttonClass("primary", "ml-auto")} onClick={next}>
                    {stepIndex + 1 < scenario.steps.length ? "Lanjut" : "Lihat hasil"} <ChevronRight size={13} aria-hidden />
                  </button>
                </div>
              ) : null}
            </div>
          </div>

          <aside className="panel h-fit p-3.5">
            <p className="eyebrow">Konteks skenario</p>
            <p className="mt-1.5 text-[12px] leading-relaxed text-ash">{scenario.intro}</p>
            <p className="mt-3 eyebrow">Progres</p>
            <dl className="mt-1 space-y-1 text-[12px]">
              <div className="flex justify-between border-b border-line pb-1">
                <dt className="text-ash">Keputusan dijawab</dt>
                <dd className="mono-num font-semibold">
                  {Object.keys(answers).length}/{scenario.steps.length}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ash">Skor sementara</dt>
                <dd className="mono-num font-semibold">{score}</dd>
              </div>
            </dl>
            <p className="mt-3 border-t border-line pt-2 text-[10px] leading-snug text-ash">{SIMULATOR_DISCLAIMER}</p>
          </aside>
        </div>
      ) : null}
    </div>
  );
}
