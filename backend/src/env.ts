import { existsSync } from "node:fs";
import path from "node:path";
import { z } from "zod";

/** Muat .env root sekali. process.loadEnvFile tersedia di Node >= 20.12. */
function loadRootEnv() {
  const rootEnv = path.resolve(process.cwd(), "../.env");
  const localEnv = path.resolve(process.cwd(), ".env");
  for (const file of [rootEnv, localEnv]) {
    if (existsSync(file)) {
      process.loadEnvFile(file);
      return;
    }
  }
}

loadRootEnv();

const boolish = z
  .string()
  .optional()
  .transform((v) => v === "true" || v === "1");

const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  HOST: z.string().default("127.0.0.1"),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  FRONTEND_ORIGIN: z.url().default("http://localhost:3000"),
  DATABASE_PATH: z.string().default("var/loka-siaga.db"),
  UPLOAD_DIR: z.string().default("var/uploads"),
  JWT_SECRET: z.string().min(32, "JWT_SECRET wajib minimal 32 karakter"),
  JWT_TTL_SECONDS: z.coerce.number().int().min(300).max(604800).default(43200),
  CACHE_TTL_SECONDS: z.coerce.number().int().min(60).max(86400).default(60),
  TOKEN_LOGIN_MIN_INTERVAL_SECONDS: z.coerce.number().int().min(60).max(86400).default(3600),
  MAGMA_PROVIDER: z.enum(["mock", "live", "magma"]).default("mock"),
  MAGMA_BASE_URL: z.url().default("https://magma.esdm.go.id/api"),
  MAGMA_APP_ID: z.string().optional().default(""),
  MAGMA_SECRET_KEY: z.string().optional().default(""),
  DEMO_ADMIN_EMAIL: z.email().optional().default("admin@loka-siaga.local"),
  DEMO_ADMIN_PASSWORD: z.string().min(10).optional().default("AdminLoka#2026"),
  DEMO_RELAWAN_EMAIL: z.email().optional().default("relawan@loka-siaga.local"),
  DEMO_RELAWAN_PASSWORD: z.string().min(10).optional().default("RelawanLoka#2026"),
  SEED_DEMO: boolish.default(true),
});

export type AppConfig = z.infer<typeof EnvSchema>;

export function loadConfig(overrides: Partial<Record<keyof AppConfig, unknown>> = {}): AppConfig {
  const parsed = EnvSchema.safeParse({ ...process.env, ...overrides });
  if (!parsed.success) {
    const lines = parsed.error.issues.map((i) => `- ${i.path.join(".")}: ${i.message}`);
    throw new Error(`Konfigurasi environment tidak valid:\n${lines.join("\n")}`);
  }
  if (parsed.data.NODE_ENV === "production") {
    const insecure = ["ganti-dengan", "changeme", "secret-demo", "loka-dev"];
    if (insecure.some((s) => parsed.data.JWT_SECRET.toLowerCase().includes(s))) {
      throw new Error("JWT_SECRET produksi terdeteksi sebagai nilai contoh. Generate nilai acak.");
    }
  }
  if (parsed.data.MAGMA_PROVIDER === "magma" && (!parsed.data.MAGMA_APP_ID || !parsed.data.MAGMA_SECRET_KEY)) {
    throw new Error("MAGMA_PROVIDER=magma membutuhkan MAGMA_APP_ID dan MAGMA_SECRET_KEY.");
  }
  return parsed.data;
}
