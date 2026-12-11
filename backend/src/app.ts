import Fastify, { type FastifyInstance } from "fastify";
import cookie from "@fastify/cookie";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import jwt from "@fastify/jwt";
import multipart from "@fastify/multipart";
import rateLimit from "@fastify/rate-limit";
import staticPlugin from "@fastify/static";
import path from "node:path";
import { mkdirSync } from "node:fs";
import { CacheManager } from "./cache/CacheManager.js";
import { loadConfig, type AppConfig } from "./env.js";
import { openDatabase, closeDatabase, type Db } from "./db/client.js";
import { Repositories } from "./db/repositories.js";
import { AuthService } from "./auth/service.js";
import { registerAuthRoutes } from "./auth/routes.js";
import { registerPoskoRoutes } from "./posko/routes.js";
import { createProvider } from "./magma/factory.js";
import { MagmaApiAdapter } from "./magma/MagmaApiAdapter.js";
import { UploadStorage } from "./upload/storage.js";
import { seedDemoPoskos } from "./db/seed.js";
import type { HazardData } from "@loka/shared";

export interface BuildAppOptions {
  config?: AppConfig;
  db?: Db;
  uploadDir?: string;
  seed?: boolean;
  logger?: boolean;
}

export interface BuiltApp {
  app: FastifyInstance;
  db: Db;
  repos: Repositories;
  adapter: MagmaApiAdapter;
  config: AppConfig;
  close: () => Promise<void>;
}

export async function buildApp(options: BuildAppOptions = {}): Promise<BuiltApp> {
  const config = options.config ?? loadConfig();
  const db = options.db ?? openDatabase(config.DATABASE_PATH);
  const repos = new Repositories(db);
  const auth = new AuthService(repos, config);
  const uploadDir = path.resolve(options.uploadDir ?? config.UPLOAD_DIR);
  const storage = new UploadStorage(uploadDir);
  await storage.init();

  const app = Fastify({
    logger:
      options.logger ?? config.NODE_ENV !== "test"
        ? { level: "info", redact: ["req.headers.authorization", "req.headers.cookie"] }
        : false,
    bodyLimit: 32 * 1024,
    trustProxy: config.NODE_ENV === "production",
  });

  await app.register(helmet, {
    contentSecurityPolicy: false, // API JSON; CSP diterapkan di frontend
    crossOriginResourcePolicy: { policy: "same-site" },
    referrerPolicy: { policy: "no-referrer" },
  });

  const allowedOrigins = [config.FRONTEND_ORIGIN];
  await app.register(cors, {
    origin: (origin, cb) => {
      if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
      cb(new Error("Origin tidak diizinkan"), false);
    },
    credentials: true,
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["content-type", "authorization"],
    maxAge: 600,
  });

  await app.register(cookie, { secret: config.JWT_SECRET });
  await app.register(jwt, { secret: config.JWT_SECRET });
  await app.register(rateLimit, {
    global: true,
    max: 120,
    timeWindow: "1 minute",
    allowList: (req) => req.url === "/api/health",
  });
  await app.register(multipart, {
    limits: { fileSize: 2 * 1024 * 1024, files: 1, fields: 4 },
  });

  app.decorate("allowedOrigins", allowedOrigins);
  app.decorate("authLookup", (userId: string) => {
    const row = repos.users.findById(userId);
    if (!row) return null;
    return { id: row.id, email: row.email, name: row.name, role: row.role };
  });

  app.setErrorHandler((error, request, reply) => {
    const status = (error as { statusCode?: number }).statusCode ?? 500;
    if (status >= 500) {
      request.log.error({ err: error }, "Unhandled error");
      return reply.code(500).send({ error: { code: "INTERNAL_ERROR", message: "Terjadi kesalahan pada server" } });
    }
    if (status === 429) {
      return reply.code(429).send({ error: { code: "RATE_LIMITED", message: "Terlalu banyak permintaan, coba lagi nanti" } });
    }
    return reply.code(status).send({
      error: {
        code: status === 404 ? "NOT_FOUND" : "BAD_REQUEST",
        message: (error as Error).message || "Permintaan tidak valid",
      },
    });
  });

  app.setNotFoundHandler((_request, reply) => {
    reply.code(404).send({ error: { code: "NOT_FOUND", message: "Endpoint tidak ditemukan" } });
  });

  const { provider, tokenManager } = createProvider(config);
  const hazardCache = new CacheManager<{ data: HazardData; publishedAt: string }>(config.CACHE_TTL_SECONDS * 1000);
  const adapter = new MagmaApiAdapter({
    provider,
    ttlSeconds: config.CACHE_TTL_SECONDS,
    cache: hazardCache,
    tokenManager,
  });

  app.get("/api/health", async () => ({
    status: "ok",
    time: new Date().toISOString(),
    provider: adapter.providerName,
    data_mode: adapter.providerName === "mock" ? "demonstrasi" : "resmi",
    source: "MAGMA Indonesia, PVMBG",
    disclaimer: "Aplikasi ini bukan merupakan kanal peringatan resmi PVMBG.",
  }));

  app.get("/api/hazards", async (_request, reply) => {
    try {
      const result = await adapter.getHazards();
      return reply.header("cache-control", "no-store").send(result);
    } catch (error) {
      app.log.error({ err: error }, "Gagal mengambil data bahaya");
      return reply.code(502).send({
        error: {
          code: "UPSTREAM_ERROR",
          message: "Data bahaya sedang tidak tersedia. Gunakan panduan offline dan hubungi kanal resmi.",
        },
      });
    }
  });

  registerAuthRoutes(app, { repos, auth, config });
  registerPoskoRoutes(app, { repos, storage });

  if (config.NODE_ENV !== "test") {
    await app.register(staticPlugin, {
      root: uploadDir,
      prefix: "/uploads/",
      decorateReply: false,
      setHeaders: (reply) => {
        reply.header("x-content-type-options", "nosniff");
        reply.header("cache-control", "public, max-age=86400, immutable");
      },
    });
  }

  if (options.seed ?? config.SEED_DEMO) {
    await auth.seedDemoUsers();
    seedDemoPoskos(app, repos, {
      relawan: config.DEMO_RELAWAN_EMAIL,
      admin: config.DEMO_ADMIN_EMAIL,
    });
  }

  mkdirSync(uploadDir, { recursive: true });

  const close = async () => {
    await app.close();
    closeDatabase(db);
  };

  return { app, db, repos, adapter, config, close };
}
