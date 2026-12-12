import { z } from "zod";

export const HAZARD_KINDS = ["volcano", "earthquake", "tsunami", "ground_movement", "tornado"] as const;
export const HazardKindSchema = z.enum(HAZARD_KINDS);
export type HazardKind = z.infer<typeof HazardKindSchema>;

export const HAZARD_KIND_LABEL: Record<HazardKind, string> = {
  volcano: "Gunungapi",
  earthquake: "Gempabumi",
  tsunami: "Tsunami",
  ground_movement: "Gerakan Tanah",
  tornado: "Angin Puting Beliung",
};

/** Level hanya dipakai bila sumber memang menerbitkan level. Tidak diturunkan sendiri. */
export const HazardLevelSchema = z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]);
export type HazardLevel = z.infer<typeof HazardLevelSchema>;

const Base = {
  id: z.string().min(1),
  kind: HazardKindSchema,
  name: z.string().min(1),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  province: z.string().min(1),
  /** Label status persis seperti diterbitkan sumber. */
  status_label: z.string().min(1),
  level: HazardLevelSchema.nullable(),
  published_at: z.iso.datetime(),
  /** Ringkasan resmi / keterangan sumber; tidak diedit ulang. */
  description: z.string().min(1),
  recommendation: z.string().min(1),
};

export const VolcanoSchema = z.object({
  ...Base,
  kind: z.literal("volcano"),
  elevation_m: z.number().int().min(0),
  /** Radius rekomendasi resmi (km), bila sumber mencantumkan. */
  safe_radius_km: z.number().min(0).nullable(),
});
export type Volcano = z.infer<typeof VolcanoSchema>;

export const EarthquakeSchema = z.object({
  ...Base,
  kind: z.literal("earthquake"),
  magnitude: z.number().min(0).max(10),
  depth_km: z.number().min(0),
  /** Deskripsi wilayah episenter dari sumber. */
  region: z.string().min(1),
  felt: z.string().min(1),
  tsunami_potential: z.string().min(1),
});
export type Earthquake = z.infer<typeof EarthquakeSchema>;

export const TsunamiSchema = z.object({
  ...Base,
  kind: z.literal("tsunami"),
  region: z.string().min(1),
  wave_height_m: z.number().min(0).nullable(),
  /** "Tidak berpotensi", "Waspada", dsb. — teks sumber. */
  potential: z.string().min(1),
});
export type Tsunami = z.infer<typeof TsunamiSchema>;

export const GroundMovementSchema = z.object({
  ...Base,
  kind: z.literal("ground_movement"),
  movement_type: z.string().min(1),
  /** Keterangan lokasi/RT-RW dari sumber. */
  location: z.string().min(1),
});
export type GroundMovement = z.infer<typeof GroundMovementSchema>;

export const TornadoSchema = z.object({
  ...Base,
  kind: z.literal("tornado"),
  location: z.string().min(1),
  /** Kecepatan angin puncak perkiraan sumber (km/jam). */
  max_wind_kmh: z.number().min(0),
  /** Radius dampak/kerusakan yang dicantumkan sumber (km), bila ada. */
  damage_radius_km: z.number().min(0).nullable(),
  /** Arah dan kecepatan gerak pusaran dari sumber. */
  movement: z.string().min(1),
});
export type Tornado = z.infer<typeof TornadoSchema>;

export const HazardItemSchema = z.discriminatedUnion("kind", [
  VolcanoSchema,
  EarthquakeSchema,
  TsunamiSchema,
  GroundMovementSchema,
  TornadoSchema,
]);
export type HazardItem = z.infer<typeof HazardItemSchema>;

export const HazardDataSchema = z.object({
  volcanoes: z.array(VolcanoSchema),
  earthquakes: z.array(EarthquakeSchema),
  tsunamis: z.array(TsunamiSchema),
  ground_movements: z.array(GroundMovementSchema),
  tornadoes: z.array(TornadoSchema),
});
export type HazardData = z.infer<typeof HazardDataSchema>;

export const HazardResponseSchema = z.object({
  data: HazardDataSchema,
  meta: z.object({
    source: z.literal("MAGMA Indonesia, PVMBG"),
    disclaimer: z.literal("Aplikasi ini bukan merupakan kanal peringatan resmi PVMBG."),
    published_at: z.iso.datetime(),
    cached_at: z.iso.datetime(),
    is_stale: z.boolean(),
    provider: z.enum(["mock", "magma"]),
    data_mode: z.enum(["demonstrasi", "resmi"]),
    next_refresh_seconds: z.number().int().min(60),
  }),
});
export type HazardResponse = z.infer<typeof HazardResponseSchema>;

export const EMPTY_HAZARD_DATA: HazardData = {
  volcanoes: [],
  earthquakes: [],
  tsunamis: [],
  ground_movements: [],
  tornadoes: [],
};

export function hazardKindOf(item: HazardItem): HazardKind {
  return item.kind;
}

/** Level untuk badge; null bila sumber tidak menerbitkan level. */
export function levelOf(item: HazardItem): HazardLevel | null {
  return item.level;
}
