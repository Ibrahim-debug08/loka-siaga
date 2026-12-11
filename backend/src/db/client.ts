import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import path from "node:path";

export type Db = Database.Database;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('relawan','admin')),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS poskos (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  village TEXT NOT NULL,
  lat REAL NOT NULL CHECK (lat BETWEEN -90 AND 90),
  lng REAL NOT NULL CHECK (lng BETWEEN -180 AND 180),
  capacity INTEGER NOT NULL CHECK (capacity > 0),
  route_status TEXT NOT NULL CHECK (route_status IN ('terbuka','terbatas','tertutup')),
  logistics_needs TEXT NOT NULL DEFAULT '',
  contact TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_poskos_owner ON poskos(owner_id);

CREATE TABLE IF NOT EXISTS posko_photos (
  id TEXT PRIMARY KEY,
  posko_id TEXT NOT NULL REFERENCES poskos(id) ON DELETE CASCADE,
  filename TEXT NOT NULL UNIQUE,
  mime TEXT NOT NULL CHECK (mime IN ('image/jpeg','image/png','image/webp')),
  size INTEGER NOT NULL CHECK (size > 0),
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_photos_posko ON posko_photos(posko_id);
`;

export function openDatabase(databasePath: string): Db {
  if (databasePath !== ":memory:") {
    mkdirSync(path.dirname(path.resolve(databasePath)), { recursive: true });
  }
  const db = new Database(databasePath);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.pragma("busy_timeout = 5000");
  db.exec(SCHEMA);
  return db;
}

export function closeDatabase(db: Db): void {
  if (db.open) db.close();
}
