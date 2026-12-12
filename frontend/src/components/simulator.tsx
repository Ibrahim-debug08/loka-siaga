"use client";

import { useMemo, useState } from "react";
import { HAZARD_KIND_LABEL } from "@loka/shared";
import { Check, ChevronRight, RotateCcw, TriangleAlert, X } from "lucide-react";
import { SIMULATOR_DISCLAIMER, SIMULATOR_SCENARIOS, type SimulatorScenario } from "@/data/simulator";
import { buttonClass, AlertNote } from "@/components/ui";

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

  const choose = (optionId: string) => {
    if (!step || selected) return;
    setAnswers((prev) => ({ ...prev, [step.id]: optionId }));
  };

  const next = () => {
    if (!scenario) return;
    if (stepIndex + 1 < scenario.steps.length) {
      setStepIndex((i) => i + 1);
    } else {
      setFinished(true);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2 border-b border-line pb-3">
        <div>
          <p className="eyebrow">Latihan literasi · 5 skenario</p>
          <h1 className="mt-1 font-heading text-2xl font-extrabold leading-none sm:text-3xl">Simulator Mitigasi</h1>
          <p className="mt-1.5 max-w-2xl text-[13px] leading-snug text-ash">
            Uji keputusan Anda pada lima skenario bahaya geologi dan cuaca ekstrem. Setiap pilihan diberi umpan balik, bukan sekadar skor.
          </p>
        </div>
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

      <AlertNote>{SIMULATOR_DISCLAIMER}</AlertNote>

      {!scenario ? (
        <div className="grid gap-2 sm:grid-cols-2">
          {SIMULATOR_SCENARIOS.map((item, index) => (
            <button
              key={item.id}
              type="button"
              onClick={() => start(item.id)}
              className="group border border-line bg-surface p-3 text-left transition-colors hover:border-ink"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-ash">
                  Skenario {String(index + 1).padStart(2, "0")} · {HAZARD_KIND_LABEL[item.kind]}
                </span>
                <ChevronRight size={14} className="text-ash group-hover:text-ink" aria-hidden />
              </div>
              <p className="mt-1 font-heading text-base font-bold leading-tight">{item.title}</p>
              <p className="mt-1.5 line-clamp-3 text-[12px] leading-snug text-ash">{item.intro}</p>
              <p className="mt-2 font-mono text-[10px] uppercase tracking-wide text-ash">
                {item.steps.length} keputusan · mulai
              </p>
            </button>
          ))}
        </div>
      ) : finished ? (
        <div className="panel overflow-hidden">
          <header className="border-b border-line px-3 py-3">
            <p className="eyebrow">{HAZARD_KIND_LABEL[scenario.kind]} · selesai</p>
            <h2 className="mt-1 font-heading text-xl font-bold">{scenario.title}</h2>
            <p className="mt-1 text-[13px] text-ash">
              Skor keputusan:{" "}
              <span className="mono-num font-heading text-lg font-extrabold text-ink">
                {score}/{maxScore}
              </span>{" "}
              — <span className="font-semibold text-ink">{scoreLabel(score, maxScore)}</span>
            </p>
          </header>
          <ol className="divide-y divide-line">
            {scenario.steps.map((s, index) => {
              const answer = s.options.find((o) => o.id === answers[s.id]);
              return (
                <li key={s.id} className="px-3 py-2.5">
                  <div className="flex items-start gap-2">
                    <span
                      className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center border ${
                        answer?.correct ? "border-hazard-1 bg-hazard-1 text-white" : "border-hazard-4 bg-hazard-4 text-white"
                      }`}
                      aria-hidden
                    >
                      {answer?.correct ? <Check size={12} strokeWidth={3} /> : <X size={12} strokeWidth={3} />}
                    </span>
                    <div>
                      <p className="eyebrow">Keputusan {String(index + 1).padStart(2, "0")}</p>
                      <p className="mt-0.5 text-[13px] font-semibold">{s.prompt}</p>
                      <p className="mt-1 text-[12px] text-ash">
                        Jawaban Anda: <span className="font-medium text-ink">{answer?.text ?? "—"}</span>
                      </p>
                      <p className="mt-1 border-l-2 border-line pl-2 text-[12px] leading-relaxed text-ash">{answer?.feedback}</p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
          <div className="flex flex-wrap gap-2 border-t border-line bg-canvas px-3 py-2.5">
            <button type="button" className={buttonClass("primary")} onClick={() => start(scenario.id)}>
              <RotateCcw size={13} aria-hidden /> Ulangi
            </button>
            <button type="button" className={buttonClass("secondary")} onClick={() => setScenarioId(null)}>
              Pilih skenario lain
            </button>
          </div>
        </div>
      ) : step ? (
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="panel overflow-hidden">
            <div className="border-b border-line px-3 py-2">
              <div className="flex items-center justify-between gap-2">
                <p className="eyebrow">{scenario.title}</p>
                <span className="mono-num font-mono text-[10px] uppercase tracking-wide text-ash">
                  {stepIndex + 1}/{scenario.steps.length}
                </span>
              </div>
              <div className="mt-1.5 h-1 w-full bg-line" aria-hidden>
                <div
                  className="h-1 bg-ink transition-all"
                  style={{ width: `${((stepIndex + (selected ? 1 : 0)) / scenario.steps.length) * 100}%` }}
                />
              </div>
            </div>

            <div className="px-3 py-3">
              <p className="border-l-2 border-ink pl-2 text-[13px] leading-relaxed text-ash">{step.context}</p>
              <h2 className="mt-3 font-heading text-lg font-bold leading-tight">{step.prompt}</h2>

              <ul className="mt-2 space-y-1.5">
                {step.options.map((option) => {
                  const active = selected === option.id;
                  const reveal = Boolean(selected);
                  const tone = !reveal
                    ? "border-line hover:border-ash"
                    : option.correct
                      ? "border-hazard-1 bg-[#f0f7f1]"
                      : active
                        ? "border-hazard-4 bg-[#fbf0f0]"
                        : "border-line opacity-70";
                  return (
                    <li key={option.id}>
                      <button
                        type="button"
                        onClick={() => choose(option.id)}
                        disabled={reveal}
                        aria-pressed={active}
                        className={`w-full border bg-surface px-3 py-2.5 text-left text-[13px] leading-snug ${tone}`}
                      >
                        {option.text}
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
                <div className="mt-2 flex justify-end">
                  <button type="button" className={buttonClass("primary")} onClick={next}>
                    {stepIndex + 1 < scenario.steps.length ? "Lanjut" : "Lihat hasil"} <ChevronRight size={13} aria-hidden />
                  </button>
                </div>
              ) : null}
            </div>
          </div>

          <aside className="panel h-fit p-3">
            <p className="eyebrow">Konteks skenario</p>
            <p className="mt-1.5 text-[12px] leading-relaxed text-ash">{scenario.intro}</p>
            <p className="mt-3 eyebrow">Progres</p>
            <dl className="mt-1 space-y-1 text-[12px]">
              <div className="flex justify-between border-b border-line pb-1">
                <dt className="text-ash">Keputusan dijawab</dt>
                <dd className="mono-num font-semibold">{Object.keys(answers).length}/{scenario.steps.length}</dd>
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
