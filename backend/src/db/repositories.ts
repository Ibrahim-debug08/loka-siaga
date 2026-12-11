import { randomUUID } from "node:crypto";
import type { Posko, PoskoInput, PoskoPatch, PublicUser, Role } from "@loka/shared";
import type { Db } from "./client.js";

interface UserRow {
  id: string;
  email: string;
  password_hash: string;
  name: string;
  role: Role;
  created_at: string;
}

interface PoskoRow {
  id: string;
  owner_id: string;
  owner_name: string;
  name: string;
  village: string;
  lat: number;
  lng: number;
  capacity: number;
  route_status: "terbuka" | "terbatas" | "tertutup";
  logistics_needs: string;
  contact: string;
  created_at: string;
  updated_at: string;
}

interface PhotoRow {
  id: string;
  posko_id: string;
  filename: string;
  mime: "image/jpeg" | "image/png" | "image/webp";
  size: number;
  created_at: string;
}

/**
 * Semua SQL terisolasi di sini. Pindah ke PostgreSQL = ganti implementasi
 * repository, route/service tidak berubah.
 */
export class Repositories {
  constructor(private readonly db: Db) {}

  users = {
    findByEmail: (email: string): UserRow | undefined => {
      return this.db
        .prepare("SELECT id, email, password_hash, name, role, created_at FROM users WHERE email = ?")
        .get(email) as UserRow | undefined;
    },
    findById: (id: string): UserRow | undefined => {
      return this.db
        .prepare("SELECT id, email, password_hash, name, role, created_at FROM users WHERE id = ?")
        .get(id) as UserRow | undefined;
    },
    create: (input: { email: string; passwordHash: string; name: string; role: Role }): PublicUser => {
      const user: UserRow = {
        id: randomUUID(),
        email: input.email,
        password_hash: input.passwordHash,
        name: input.name,
        role: input.role,
        created_at: new Date().toISOString(),
      };
      this.db
        .prepare("INSERT INTO users (id, email, password_hash, name, role, created_at) VALUES (?, ?, ?, ?, ?, ?)")
        .run(user.id, user.email, user.password_hash, user.name, user.role, user.created_at);
      return toPublicUser(user);
    },
    count: (): number => {
      return (this.db.prepare("SELECT COUNT(*) AS n FROM users").get() as { n: number }).n;
    },
  };

  poskos = {
    list: (): Posko[] => {
      const rows = this.db
        .prepare(
          `SELECT p.*, u.name AS owner_name FROM poskos p JOIN users u ON u.id = p.owner_id ORDER BY p.updated_at DESC`,
        )
        .all() as PoskoRow[];
      return rows.map((row) => this.attachPhotos(row));
    },
    listByOwner: (ownerId: string): Posko[] => {
      const rows = this.db
        .prepare(
          `SELECT p.*, u.name AS owner_name FROM poskos p JOIN users u ON u.id = p.owner_id WHERE p.owner_id = ? ORDER BY p.updated_at DESC`,
        )
        .all(ownerId) as PoskoRow[];
      return rows.map((row) => this.attachPhotos(row));
    },
    findById: (id: string): Posko | undefined => {
      const row = this.db
        .prepare(`SELECT p.*, u.name AS owner_name FROM poskos p JOIN users u ON u.id = p.owner_id WHERE p.id = ?`)
        .get(id) as PoskoRow | undefined;
      return row ? this.attachPhotos(row) : undefined;
    },
    create: (ownerId: string, input: PoskoInput): string => {
      const id = randomUUID();
      const now = new Date().toISOString();
      this.db
        .prepare(
          `INSERT INTO poskos (id, owner_id, name, village, lat, lng, capacity, route_status, logistics_needs, contact, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          id,
          ownerId,
          input.name,
          input.village,
          input.lat,
          input.lng,
          input.capacity,
          input.route_status,
          input.logistics_needs ?? "",
          input.contact ?? "",
          now,
          now,
        );
      return id;
    },
    update: (id: string, patch: PoskoPatch): void => {
      const fields: string[] = [];
      const values: unknown[] = [];
      for (const key of [
        "name",
        "village",
        "lat",
        "lng",
        "capacity",
        "route_status",
        "logistics_needs",
        "contact",
      ] as const) {
        if (patch[key] !== undefined) {
          fields.push(`${key} = ?`);
          values.push(patch[key]);
        }
      }
      if (fields.length === 0) return;
      fields.push("updated_at = ?");
      values.push(new Date().toISOString(), id);
      this.db.prepare(`UPDATE poskos SET ${fields.join(", ")} WHERE id = ?`).run(...values);
    },
    remove: (id: string): void => {
      this.db.prepare("DELETE FROM poskos WHERE id = ?").run(id);
    },
    count: (): number => {
      return (this.db.prepare("SELECT COUNT(*) AS n FROM poskos").get() as { n: number }).n;
    },
  };

  photos = {
    listByPosko: (poskoId: string): PhotoRow[] => {
      return this.db
        .prepare("SELECT * FROM posko_photos WHERE posko_id = ? ORDER BY created_at ASC")
        .all(poskoId) as PhotoRow[];
    },
    findById: (id: string): PhotoRow | undefined => {
      return this.db.prepare("SELECT * FROM posko_photos WHERE id = ?").get(id) as PhotoRow | undefined;
    },
    create: (input: { poskoId: string; filename: string; mime: PhotoRow["mime"]; size: number }): PhotoRow => {
      const row: PhotoRow = {
        id: randomUUID(),
        posko_id: input.poskoId,
        filename: input.filename,
        mime: input.mime,
        size: input.size,
        created_at: new Date().toISOString(),
      };
      this.db
        .prepare("INSERT INTO posko_photos (id, posko_id, filename, mime, size, created_at) VALUES (?, ?, ?, ?, ?, ?)")
        .run(row.id, row.posko_id, row.filename, row.mime, row.size, row.created_at);
      return row;
    },
    remove: (id: string): void => {
      this.db.prepare("DELETE FROM posko_photos WHERE id = ?").run(id);
    },
    countByPosko: (poskoId: string): number => {
      return (
        this.db.prepare("SELECT COUNT(*) AS n FROM posko_photos WHERE posko_id = ?").get(poskoId) as { n: number }
      ).n;
    },
  };

  private attachPhotos(row: PoskoRow): Posko {
    const photos = this.photos.listByPosko(row.id).map((photo) => ({
      id: photo.id,
      url: `/uploads/${photo.filename}`,
      mime: photo.mime,
      size: photo.size,
      created_at: photo.created_at,
    }));
    return {
      id: row.id,
      owner_id: row.owner_id,
      owner_name: row.owner_name,
      name: row.name,
      village: row.village,
      lat: row.lat,
      lng: row.lng,
      capacity: row.capacity,
      route_status: row.route_status,
      logistics_needs: row.logistics_needs,
      contact: row.contact,
      photos,
      created_at: row.created_at,
      updated_at: row.updated_at,
    };
  }
}

export function toPublicUser(row: UserRow): PublicUser {
  return { id: row.id, email: row.email, name: row.name, role: row.role, created_at: row.created_at };
}

export type UserRecord = UserRow;
export type PhotoRecord = PhotoRow;
