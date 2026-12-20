import type { HazardLevel } from "@loka/shared";

export const LEVEL_COLOR: Record<HazardLevel, string> = {
  1: "var(--loka-hazard-1)",
  2: "var(--loka-hazard-2)",
  3: "var(--loka-hazard-3)",
  4: "var(--loka-hazard-4)",
};

const LEVEL_TINT: Record<HazardLevel, string> = {
  1: "bg-tone-success border-hazard-1/35 text-hazard-1",
  2: "bg-tone-warning border-hazard-2/35 text-hazard-2",
  3: "bg-tone-warning border-hazard-3/40 text-hazard-3",
  4: "bg-tone-danger border-hazard-4/45 text-hazard-4",
};

const ROMAN: Record<HazardLevel, string> = { 1: "I", 2: "II", 3: "III", 4: "IV" };

export function hazardColor(level: HazardLevel | null): string {
  return level ? LEVEL_COLOR[level] : "var(--loka-ash)";
}

/** Penjelasan singkat yang mudah dipahami warga umum untuk setiap tingkat status. */
export function hazardPlainSummary(level: HazardLevel | null): string {
  if (level === 4) return "Bahaya tinggi. Ikuti arahan evakuasi petugas dan menjauh dari area terdampak.";
  if (level === 3) return "Aktivitas meningkat. Siapkan tas siaga, pantau info resmi, dan ketahui jalur evakuasi.";
  if (level === 2) return "Perlu waspada. Tetap pantau perkembangan dari PVMBG, BMKG, dan BPBD setempat.";
  if (level === 1) return "Kondisi terpantau normal. Tetap jaga kesiapan keluarga secara berkala.";
  return "Informasi pemantauan dari sumber. Periksa rekomendasi resmi di bawah.";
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
  const tint = level ? LEVEL_TINT[level] : "bg-inset border-line text-ash";
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border font-semibold ${tint} ${
        size === "sm" ? "px-2.5 py-0.5 text-[12px]" : "px-3 py-1 text-[13px]"
      }`}
    >
      <span aria-hidden className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: color }} />
      <span className="leading-tight">{label}</span>
      {level ? (
        <span className="mono-num text-[10.5px] opacity-80">Lv.{ROMAN[level]}</span>
      ) : null}
    </span>
  );
}

export function levelLegend() {
  return [
    { level: 1 as const, label: "Normal" },
    { level: 2 as const, label: "Waspada" },
    { level: 3 as const, label: "Siaga" },
    { level: 4 as const, label: "Awas" },
  ];
}
