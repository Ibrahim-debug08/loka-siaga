import type { FastifyReply, FastifyRequest } from "fastify";
import type { Role } from "@loka/shared";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: Role;
}

export const AUTH_COOKIE = "loka_token";

export async function authenticate(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  const cookieToken = request.cookies[AUTH_COOKIE];
  const header = request.headers.authorization;
  const bearer = header?.startsWith("Bearer ") ? header.slice(7) : undefined;
  const token = cookieToken ?? bearer;
  if (!token) {
    return reply.code(401).send({ error: { code: "UNAUTHORIZED", message: "Autentikasi diperlukan" } });
  }
  try {
    const payload = request.server.jwt.verify<{ sub: string; role: Role }>(token);
    const user = request.server.authLookup(payload.sub);
    if (!user) {
      return reply.code(401).send({ error: { code: "UNAUTHORIZED", message: "Sesi tidak valid" } });
    }
    request.authUser = user;
  } catch {
    return reply.code(401).send({ error: { code: "UNAUTHORIZED", message: "Token tidak valid atau kedaluwarsa" } });
  }
}

export function requireRole(...roles: Role[]) {
  return async function (request: FastifyRequest, reply: FastifyReply): Promise<void> {
    if (!request.authUser) {
      return reply.code(401).send({ error: { code: "UNAUTHORIZED", message: "Autentikasi diperlukan" } });
    }
    if (!roles.includes(request.authUser.role)) {
      return reply.code(403).send({ error: { code: "FORBIDDEN", message: "Anda tidak memiliki izin" } });
    }
  };
}

export function canMutatePosko(user: AuthUser, ownerId: string): boolean {
  return user.role === "admin" || user.id === ownerId;
}

/** Tolak permintaan mutasi lintas-origin (pertahanan CSRF tambahan untuk cookie). */
export async function requireSameOrigin(request: FastifyRequest, reply: FastifyReply): Promise<void> {
  const origin = request.headers.origin;
  const allowed = request.server.allowedOrigins;
  // Tanpa Origin (curl/server-to-server) diizinkan hanya bila memakai Bearer, bukan cookie.
  if (!origin) {
    const usesCookie = Boolean(request.cookies[AUTH_COOKIE]);
    if (usesCookie) {
      return reply.code(403).send({ error: { code: "FORBIDDEN", message: "Origin wajib untuk permintaan cookie" } });
    }
    return;
  }
  if (!allowed.includes(origin)) {
    return reply.code(403).send({ error: { code: "FORBIDDEN", message: "Origin tidak diizinkan" } });
  }
}

declare module "fastify" {
  interface FastifyRequest {
    authUser?: AuthUser;
  }
  interface FastifyInstance {
    authLookup: (userId: string) => AuthUser | null;
    allowedOrigins: string[];
  }
}

declare module "@fastify/jwt" {
  interface FastifyJWT {
    payload: { sub: string; role: Role };
    user: AuthUser;
  }
}
