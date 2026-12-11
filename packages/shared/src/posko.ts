import { z } from "zod";

export const ROUTE_STATUSES = ["terbuka", "terbatas", "tertutup"] as const;
export const RouteStatusSchema = z.enum(ROUTE_STATUSES);
export type RouteStatus = z.infer<typeof RouteStatusSchema>;

export const ROUTE_STATUS_LABEL: Record<RouteStatus, string> = {
  terbuka: "Terbuka",
  terbatas: "Terbatas",
  tertutup: "Tertutup",
};

const CoordSchema = z.number().finite();

export const PoskoInputSchema = z.object({
  name: z.string().trim().min(3, "Nama posko minimal 3 karakter").max(80),
  village: z.string().trim().min(2, "Nama desa minimal 2 karakter").max(80),
  lat: CoordSchema.min(-90, "Latitude tidak valid").max(90, "Latitude tidak valid"),
  lng: CoordSchema.min(-180, "Longitude tidak valid").max(180, "Longitude tidak valid"),
  capacity: z.coerce.number().int("Kapasitas harus bilangan bulat").min(1).max(5000),
  route_status: RouteStatusSchema,
  logistics_needs: z.string().trim().max(500).default(""),
  contact: z.string().trim().max(60).default(""),
});
export type PoskoInput = z.infer<typeof PoskoInputSchema>;

export const PoskoPatchSchema = z
  .object({
    name: z.string().trim().min(3).max(80).optional(),
    village: z.string().trim().min(2).max(80).optional(),
    lat: CoordSchema.min(-90).max(90).optional(),
    lng: CoordSchema.min(-180).max(180).optional(),
    capacity: z.coerce.number().int().min(1).max(5000).optional(),
    route_status: RouteStatusSchema.optional(),
    logistics_needs: z.string().trim().max(500).optional(),
    contact: z.string().trim().max(60).optional(),
  })
  .refine((v) => Object.keys(v).length > 0, "Tidak ada perubahan yang dikirim");
export type PoskoPatch = z.infer<typeof PoskoPatchSchema>;

export const PoskoPhotoSchema = z.object({
  id: z.string().min(1),
  url: z.string().min(1),
  mime: z.enum(["image/jpeg", "image/png", "image/webp"]),
  size: z.number().int().positive().max(2 * 1024 * 1024),
  created_at: z.iso.datetime(),
});
export type PoskoPhoto = z.infer<typeof PoskoPhotoSchema>;

export const PoskoSchema = z.object({
  id: z.string().min(1),
  owner_id: z.string().min(1),
  owner_name: z.string().min(1),
  name: z.string().min(1),
  village: z.string().min(1),
  lat: z.number(),
  lng: z.number(),
  capacity: z.number().int(),
  route_status: RouteStatusSchema,
  logistics_needs: z.string(),
  contact: z.string(),
  photos: z.array(PoskoPhotoSchema),
  created_at: z.iso.datetime(),
  updated_at: z.iso.datetime(),
});
export type Posko = z.infer<typeof PoskoSchema>;

export const PoskoListResponseSchema = z.object({
  data: z.array(PoskoSchema),
  meta: z.object({
    source: z.literal("Relawan LOKA-SIAGA"),
    cached_at: z.iso.datetime(),
    disclaimer: z.literal("Data posko diisi oleh relawan, bukan data resmi PVMBG."),
  }),
});
export type PoskoListResponse = z.infer<typeof PoskoListResponseSchema>;

export const ALLOWED_IMAGE_MIME = ["image/jpeg", "image/png", "image/webp"] as const;
export type AllowedImageMime = (typeof ALLOWED_IMAGE_MIME)[number];
export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;

/** Validasi klien + server untuk metadata unggahan sebelum isi dibaca. */
export const ImageUploadSchema = z.object({
  mime: z.enum(ALLOWED_IMAGE_MIME),
  size: z.number().int().positive().max(MAX_UPLOAD_BYTES, "Ukuran foto maksimal 2 MB"),
});
