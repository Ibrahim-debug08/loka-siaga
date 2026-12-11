import { describe, expect, it } from "vitest";
import { LoginSchema, PoskoInputSchema, RegisterSchema } from "@loka/shared";
import { sniffImageMime } from "../src/upload/storage.js";

describe("Validasi Zod", () => {
  it("register menolak email invalid dan password pendek", () => {
    expect(RegisterSchema.safeParse({ email: "bukan-email", name: "A", password: "x" }).success).toBe(false);
    expect(
      RegisterSchema.safeParse({ email: "ok@loka.local", name: "Nama", password: "Pendek" }).success,
    ).toBe(false);
  });

  it("login menormalkan email ke huruf kecil", () => {
    const parsed = LoginSchema.parse({ email: "Relawan@Loka.Local", password: "apa-saja" });
    expect(parsed.email).toBe("relawan@loka.local");
  });

  it("posko menolak capacity negatif, enum salah, dan koordinat di luar batas", () => {
    const base = {
      name: "Posko",
      village: "Desa",
      lat: -7,
      lng: 110,
      capacity: 10,
      route_status: "terbuka",
      logistics_needs: "",
      contact: "",
    };
    expect(PoskoInputSchema.safeParse({ ...base, capacity: 0 }).success).toBe(false);
    expect(PoskoInputSchema.safeParse({ ...base, route_status: "hancur" }).success).toBe(false);
    expect(PoskoInputSchema.safeParse({ ...base, lat: -95 }).success).toBe(false);
    expect(PoskoInputSchema.safeParse({ ...base, lng: 200 }).success).toBe(false);
    expect(PoskoInputSchema.safeParse(base).success).toBe(true);
  });

  it("sniff gambar menolak SVG yang menyamar", () => {
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>');
    expect(sniffImageMime(svg)).toBeNull();
  });
});
