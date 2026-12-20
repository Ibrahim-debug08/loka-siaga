import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { buildApp, type BuiltApp } from "../src/app.js";
import { loadConfig, type AppConfig } from "../src/env.js";

export function makeTestConfig(overrides: Partial<Record<keyof AppConfig, unknown>> = {}): AppConfig {
  return loadConfig({
    NODE_ENV: "test",
    JWT_SECRET: "test-secret-0123456789abcdef0123456789abcdef",
    DATABASE_PATH: ":memory:",
    UPLOAD_DIR: mkdtempSync(path.join(tmpdir(), "loka-test-uploads-")),
    FRONTEND_ORIGIN: "http://localhost:3000",
    SEED_DEMO: "true",
    MAGMA_PROVIDER: "mock",
    CACHE_TTL_SECONDS: "60",
    DEMO_ADMIN_EMAIL: "admin@loka.local",
    DEMO_ADMIN_PASSWORD: "AdminLoka#2026",
    DEMO_RELAWAN_EMAIL: "relawan@loka.local",
    DEMO_RELAWAN_PASSWORD: "RelawanLoka#2026",
    ...overrides,
  });
}

export async function makeApp(overrides: Partial<Record<keyof AppConfig, unknown>> = {}): Promise<BuiltApp> {
  return buildApp({ config: makeTestConfig(overrides), seed: true, logger: false });
}

/** Token Bearer untuk test, ditandatangani oleh instance app yang diuji. */
export function bearerFor(app: BuiltApp, email: string): string {
  const row = app.repos.users.findByEmail(email);
  if (!row) throw new Error(`User test ${email} tidak ditemukan`);
  return app.app.jwt.sign({ sub: row.id, role: row.role }, { expiresIn: 3600 });
}

export const ORIGIN = "http://localhost:3000";

export function cookieFrom(response: { cookies: Array<{ name: string; value: string }> }): string {
  const cookie = response.cookies.find((c) => c.name === "loka_token");
  if (!cookie) throw new Error("Cookie auth tidak ditemukan");
  return `loka_token=${cookie.value}`;
}
