import { z } from "zod";

/** Nilai literal yang WAJIB muncul di setiap respons API dan tampilan kebencanaan. */
export const SOURCE_LABEL = "MAGMA Indonesia, PVMBG" as const;
export const DISCLAIMER = "Aplikasi ini bukan merupakan kanal peringatan resmi PVMBG." as const;
export const SOURCE_POSKO = "Relawan LOKA-SIAGA" as const;

export const HazardMetaSchema = z.object({
  source: z.literal(SOURCE_LABEL),
  disclaimer: z.literal(DISCLAIMER),
  /** Waktu data diterbitkan oleh sumber (ISO 8601). */
  published_at: z.iso.datetime(),
  /** Waktu data masuk/terakhir diambil ke cache server (ISO 8601). */
  cached_at: z.iso.datetime(),
  /** true bila umur cache melewati TTL atau data berasal dari cache lama. */
  is_stale: z.boolean(),
  provider: z.enum(["mock", "magma"]),
  /** "demonstrasi" selama memakai MockMagmaProvider. */
  data_mode: z.enum(["demonstrasi", "resmi"]),
  next_refresh_seconds: z.number().int().min(60),
});
export type HazardMeta = z.infer<typeof HazardMetaSchema>;

export const PoskoMetaSchema = z.object({
  source: z.literal(SOURCE_POSKO),
  cached_at: z.iso.datetime(),
  disclaimer: z.literal("Data posko diisi oleh relawan, bukan data resmi PVMBG."),
});
export type PoskoMeta = z.infer<typeof PoskoMetaSchema>;

export function buildHazardMeta(input: {
  publishedAt: string;
  cachedAt: string;
  isStale: boolean;
  provider: "mock" | "magma";
  ttlSeconds: number;
}): HazardMeta {
  return {
    source: SOURCE_LABEL,
    disclaimer: DISCLAIMER,
    published_at: input.publishedAt,
    cached_at: input.cachedAt,
    is_stale: input.isStale,
    provider: input.provider,
    data_mode: input.provider === "mock" ? "demonstrasi" : "resmi",
    next_refresh_seconds: Math.max(60, input.ttlSeconds),
  };
}

export function buildPoskoMeta(cachedAt: string): PoskoMeta {
  return {
    source: SOURCE_POSKO,
    cached_at: cachedAt,
    disclaimer: "Data posko diisi oleh relawan, bukan data resmi PVMBG.",
  };
}
