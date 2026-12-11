import { z } from "zod";

export const ROLES = ["relawan", "admin"] as const;
export const RoleSchema = z.enum(ROLES);
export type Role = z.infer<typeof RoleSchema>;

export const PasswordSchema = z
  .string()
  .min(10, "Password minimal 10 karakter")
  .max(72, "Password maksimal 72 karakter (batas bcrypt)");

export const RegisterSchema = z.object({
  email: z.email("Format email tidak valid").max(160).transform((v) => v.toLowerCase()),
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(60),
  password: PasswordSchema,
});
export type RegisterInput = z.infer<typeof RegisterSchema>;

export const LoginSchema = z.object({
  email: z.email("Format email tidak valid").max(160).transform((v) => v.toLowerCase()),
  password: z.string().min(1, "Password wajib diisi").max(200),
});
export type LoginInput = z.infer<typeof LoginSchema>;

export const PublicUserSchema = z.object({
  id: z.string().min(1),
  email: z.email(),
  name: z.string().min(1),
  role: RoleSchema,
  created_at: z.iso.datetime(),
});
export type PublicUser = z.infer<typeof PublicUserSchema>;

export const AuthResponseSchema = z.object({
  data: z.object({ user: PublicUserSchema }),
});
export type AuthResponse = z.infer<typeof AuthResponseSchema>;
