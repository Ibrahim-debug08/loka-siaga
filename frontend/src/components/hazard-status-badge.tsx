import type { HazardLevel } from "@loka/shared";

export const LEVEL_COLOR: Record<HazardLevel, string> = {
  1: "#166534",
  2: "#B45309",
  3: "#C2410C",
  4: "#B91C1C",
};

const ROMAN: Record<HazardLevel, string> = { 1: "I", 2: "II", 3: "III", 4: "IV" };

export function hazardColor(level: HazardLevel | null): string {
  return level ? LEVEL_COLOR[level] : "#57534E";
}

export function HazardStatusBadge({
  level,
  label,
  size = "md",
}: {
  level: HazardLevel | null;
  label: string;
  size?: "sm" | "md";
}) {
  const color = hazardColor(level);
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-[3px] border border-line bg-surface ${
        size === "sm" ? "px-2 py-0.5" : "px-2.5 py-1"
      }`}
    >
      <span aria-hidden className="h-3 w-3 shrink-0 rounded-[1px]" style={{ backgroundColor: color }} />
      {level ? (
        <span className="mono-num text-[10px] font-semibold uppercase tracking-[0.08em] text-ash">Level {ROMAN[level]}</span>
      ) : (
        <span className="mono-num text-[10px] font-semibold uppercase tracking-[0.08em] text-ash">Info</span>
      )}
      <span className={`font-semibold leading-tight text-ink ${size === "sm" ? "text-xs" : "text-[13px]"}`}>{label}</span>
    </span>
  );
}

export function levelLegend() {
  return [
    { level: 1 as const, label: "I · Normal" },
    { level: 2 as const, label: "II · Waspada" },
    { level: 3 as const, label: "III · Siaga" },
    { level: 4 as const, label: "IV · Awas" },
  ];
}
