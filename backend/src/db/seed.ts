import type { FastifyInstance } from "fastify";
import type { Repositories } from "../db/repositories.js";

/** Seeder demo: 3 posko dengan koordinat nyata. Idempoten. */
export function seedDemoPoskos(
  app: FastifyInstance,
  repos: Repositories,
  emails: { relawan: string; admin: string },
): void {
  if (repos.poskos.count() > 0) return;
  const relawan = repos.users.findByEmail(emails.relawan);
  const admin = repos.users.findByEmail(emails.admin);
  const ownerId = relawan?.id ?? admin?.id;
  if (!ownerId) {
    app.log.warn("Seeder posko dilewati: akun demo belum ada");
    return;
  }

  const demos = [
    {
      name: "Posko Utama Kaliurang",
      village: "Kaliurang, Sleman",
      lat: -7.6358,
      lng: 110.4225,
      capacity: 240,
      route_status: "terbuka" as const,
      logistics_needs: "Selimut 40, masker N95 200, air minum 300 dus",
      contact: "0812-0000-0001",
    },
    {
      name: "Posko Desa Cisolok",
      village: "Cisolok, Sukabumi",
      lat: -6.9445,
      lng: 106.4498,
      capacity: 120,
      route_status: "terbatas" as const,
      logistics_needs: "Tenda 8 unit, genset 1 unit, obat luka 1 kotak",
      contact: "0812-0000-0002",
    },
    {
      name: "Posko Cangkringan",
      village: "Cangkringan, Sleman",
      lat: -7.6576,
      lng: 110.4478,
      capacity: 300,
      route_status: "terbuka" as const,
      logistics_needs: "Matras 80, makanan siap saji 400 paket",
      contact: "0812-0000-0003",
    },
  ];

  for (const demo of demos) {
    repos.poskos.create(ownerId, demo);
  }
}
