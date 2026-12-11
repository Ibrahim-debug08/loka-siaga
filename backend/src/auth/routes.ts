import type { FastifyInstance } from "fastify";
import { LoginSchema, RegisterSchema } from "@loka/shared";
import { AUTH_COOKIE, authenticate } from "./middleware.js";
import { AuthService } from "./service.js";
import type { Repositories } from "../db/repositories.js";
import type { AppConfig } from "../env.js";
import { toPublicUser } from "../db/repositories.js";

export function registerAuthRoutes(
  app: FastifyInstance,
  deps: { repos: Repositories; auth: AuthService; config: AppConfig },
) {
  const { repos, auth, config } = deps;

  app.post("/api/auth/register", async (request, reply) => {
    const parsed = RegisterSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({
        error: { code: "VALIDATION_ERROR", message: "Data pendaftaran tidak valid", details: parsed.error.issues },
      });
    }
    try {
      const user = await auth.register(parsed.data);
      const token = app.jwt.sign({ sub: user.id, role: user.role }, { expiresIn: config.JWT_TTL_SECONDS });
      setAuthCookie(reply, token, config);
      return reply.code(201).send({ data: { user } });
    } catch (error) {
      if ((error as { code?: string }).code === "CONFLICT") {
        return reply.code(409).send({ error: { code: "CONFLICT", message: "Email sudah terdaftar" } });
      }
      throw error;
    }
  });

  app.post(
    "/api/auth/login",
    {
      config: { rateLimit: { max: 8, timeWindow: "1 minute" } },
    },
    async (request, reply) => {
      const parsed = LoginSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: { code: "VALIDATION_ERROR", message: "Email atau password tidak valid", details: parsed.error.issues },
        });
      }
      const user = await auth.verifyLogin(parsed.data.email, parsed.data.password);
      if (!user) {
        return reply.code(401).send({ error: { code: "UNAUTHORIZED", message: "Email atau password salah" } });
      }
      const token = app.jwt.sign({ sub: user.id, role: user.role }, { expiresIn: config.JWT_TTL_SECONDS });
      setAuthCookie(reply, token, config);
      return reply.send({ data: { user } });
    },
  );

  app.post("/api/auth/logout", async (_request, reply) => {
    reply.clearCookie(AUTH_COOKIE, { path: "/" });
    return reply.send({ data: { ok: true } });
  });

  app.get("/api/auth/me", { preHandler: authenticate }, async (request, reply) => {
    const row = repos.users.findById(request.authUser!.id);
    if (!row) {
      return reply.code(401).send({ error: { code: "UNAUTHORIZED", message: "Sesi tidak valid" } });
    }
    return reply.send({ data: { user: toPublicUser(row) } });
  });
}

function setAuthCookie(reply: { setCookie: (name: string, value: string, opts: object) => void }, token: string, config: AppConfig) {
  reply.setCookie(AUTH_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: config.NODE_ENV === "production",
    path: "/",
    maxAge: config.JWT_TTL_SECONDS,
  });
}
