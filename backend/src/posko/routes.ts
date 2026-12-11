import type { FastifyInstance } from "fastify";
import {
  MAX_UPLOAD_BYTES,
  PoskoInputSchema,
  PoskoPatchSchema,
  buildPoskoMeta,
  type PoskoListResponse,
} from "@loka/shared";
import { canMutatePosko, authenticate, requireRole, requireSameOrigin } from "../auth/middleware.js";
import type { Repositories } from "../db/repositories.js";
import type { UploadStorage } from "../upload/storage.js";

const POSKO_RATE_LIMIT = { max: 30, timeWindow: "1 minute" };

export function registerPoskoRoutes(
  app: FastifyInstance,
  deps: { repos: Repositories; storage: UploadStorage },
) {
  const { repos, storage } = deps;

  const listResponse = (): PoskoListResponse => ({
    data: repos.poskos.list(),
    meta: buildPoskoMeta(new Date().toISOString()),
  });

  app.get("/api/poskos", async (_request, reply) => {
    return reply.header("cache-control", "no-store").send(listResponse());
  });

  app.get<{ Params: { id: string } }>("/api/poskos/:id", async (request, reply) => {
    const posko = repos.poskos.findById(request.params.id);
    if (!posko) return reply.code(404).send({ error: { code: "NOT_FOUND", message: "Posko tidak ditemukan" } });
    return reply.send({ data: posko, meta: buildPoskoMeta(new Date().toISOString()) });
  });

  app.get("/api/poskos/mine", { preHandler: authenticate }, async (request, reply) => {
    const mine = repos.poskos.listByOwner(request.authUser!.id);
    return reply.send({ data: mine, meta: buildPoskoMeta(new Date().toISOString()) });
  });

  app.post(
    "/api/poskos",
    {
      preHandler: [requireSameOrigin, authenticate, requireRole("relawan", "admin")],
      config: { rateLimit: POSKO_RATE_LIMIT },
    },
    async (request, reply) => {
      const parsed = PoskoInputSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: { code: "VALIDATION_ERROR", message: "Data posko tidak valid", details: parsed.error.issues },
        });
      }
      const id = repos.poskos.create(request.authUser!.id, parsed.data);
      return reply.code(201).send({ data: repos.poskos.findById(id), meta: buildPoskoMeta(new Date().toISOString()) });
    },
  );

  app.patch<{ Params: { id: string } }>(
    "/api/poskos/:id",
    {
      preHandler: [requireSameOrigin, authenticate, requireRole("relawan", "admin")],
      config: { rateLimit: POSKO_RATE_LIMIT },
    },
    async (request, reply) => {
      const existing = repos.poskos.findById(request.params.id);
      if (!existing) return reply.code(404).send({ error: { code: "NOT_FOUND", message: "Posko tidak ditemukan" } });
      if (!canMutatePosko(request.authUser!, existing.owner_id)) {
        return reply.code(403).send({ error: { code: "FORBIDDEN", message: "Hanya pemilik atau admin yang dapat mengubah" } });
      }
      const parsed = PoskoPatchSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: { code: "VALIDATION_ERROR", message: "Perubahan posko tidak valid", details: parsed.error.issues },
        });
      }
      repos.poskos.update(request.params.id, parsed.data);
      return reply.send({
        data: repos.poskos.findById(request.params.id),
        meta: buildPoskoMeta(new Date().toISOString()),
      });
    },
  );

  app.delete<{ Params: { id: string } }>(
    "/api/poskos/:id",
    {
      preHandler: [requireSameOrigin, authenticate, requireRole("relawan", "admin")],
      config: { rateLimit: POSKO_RATE_LIMIT },
    },
    async (request, reply) => {
      const existing = repos.poskos.findById(request.params.id);
      if (!existing) return reply.code(404).send({ error: { code: "NOT_FOUND", message: "Posko tidak ditemukan" } });
      if (!canMutatePosko(request.authUser!, existing.owner_id)) {
        return reply.code(403).send({ error: { code: "FORBIDDEN", message: "Hanya pemilik atau admin yang dapat menghapus" } });
      }
      for (const photo of existing.photos) {
        const record = repos.photos.findById(photo.id);
        if (record) await storage.remove(record.filename);
      }
      repos.poskos.remove(request.params.id);
      return reply.send({ data: { id: request.params.id, deleted: true } });
    },
  );

  app.post<{ Params: { id: string } }>(
    "/api/poskos/:id/photos",
    {
      preHandler: [requireSameOrigin, authenticate, requireRole("relawan", "admin")],
      config: { rateLimit: { max: 10, timeWindow: "1 minute" } },
    },
    async (request, reply) => {
      const existing = repos.poskos.findById(request.params.id);
      if (!existing) return reply.code(404).send({ error: { code: "NOT_FOUND", message: "Posko tidak ditemukan" } });
      if (!canMutatePosko(request.authUser!, existing.owner_id)) {
        return reply.code(403).send({ error: { code: "FORBIDDEN", message: "Hanya pemilik atau admin yang dapat mengunggah" } });
      }
      if (!request.isMultipart()) {
        return reply.code(400).send({ error: { code: "BAD_REQUEST", message: "Gunakan multipart/form-data" } });
      }
      const part = await request.file({ limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 } });
      if (!part) {
        return reply.code(400).send({ error: { code: "BAD_REQUEST", message: "Berkas foto wajib diunggah" } });
      }
      if (part.fieldname !== "photo") {
        return reply.code(400).send({ error: { code: "BAD_REQUEST", message: "Field harus bernama 'photo'" } });
      }
      let buffer: Buffer;
      try {
        buffer = await part.toBuffer();
      } catch (error) {
        if ((error as { code?: string }).code === "FST_REQ_FILE_TOO_LARGE") {
          return reply.code(413).send({ error: { code: "PAYLOAD_TOO_LARGE", message: "Ukuran foto maksimal 2 MB" } });
        }
        throw error;
      }
      if (part.file.truncated) {
        return reply.code(413).send({ error: { code: "PAYLOAD_TOO_LARGE", message: "Ukuran foto maksimal 2 MB" } });
      }
      try {
        const stored = await storage.save(buffer);
        const photo = repos.photos.create({
          poskoId: request.params.id,
          filename: stored.filename,
          mime: stored.mime,
          size: stored.size,
        });
        return reply.code(201).send({
          data: {
            id: photo.id,
            url: `/uploads/${photo.filename}`,
            mime: photo.mime,
            size: photo.size,
            created_at: photo.created_at,
          },
        });
      } catch (error) {
        if ((error as { code?: string }).code === "UNSUPPORTED_MEDIA_TYPE") {
          return reply.code(415).send({
            error: {
              code: "UNSUPPORTED_MEDIA_TYPE",
              message: "Hanya gambar JPEG, PNG, atau WebP valid yang diterima (maks 2 MB)",
            },
          });
        }
        throw error;
      }
    },
  );

  app.delete<{ Params: { id: string; photoId: string } }>(
    "/api/poskos/:id/photos/:photoId",
    {
      preHandler: [requireSameOrigin, authenticate, requireRole("relawan", "admin")],
      config: { rateLimit: POSKO_RATE_LIMIT },
    },
    async (request, reply) => {
      const posko = repos.poskos.findById(request.params.id);
      if (!posko) return reply.code(404).send({ error: { code: "NOT_FOUND", message: "Posko tidak ditemukan" } });
      if (!canMutatePosko(request.authUser!, posko.owner_id)) {
        return reply.code(403).send({ error: { code: "FORBIDDEN", message: "Hanya pemilik atau admin yang dapat menghapus foto" } });
      }
      const photo = repos.photos.findById(request.params.photoId);
      if (!photo || photo.posko_id !== request.params.id) {
        return reply.code(404).send({ error: { code: "NOT_FOUND", message: "Foto tidak ditemukan" } });
      }
      await storage.remove(photo.filename);
      repos.photos.remove(photo.id);
      return reply.send({ data: { id: photo.id, deleted: true } });
    },
  );
}
