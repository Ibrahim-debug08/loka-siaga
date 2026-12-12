import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { HazardResponseSchema } from "@loka/shared";
import { makeApp, type BuiltApp } from "./helpers.js";

describe("GET /api/hazards", () => {
  let built: BuiltApp;

  beforeAll(async () => {
    built = await makeApp();
  });

  afterAll(async () => {
    await built.close();
  });

  it("mengembalikan lima jenis bahaya dengan atribusi wajib", async () => {
    const res = await built.app.inject({ method: "GET", url: "/api/hazards" });
    expect(res.statusCode).toBe(200);
    const parsed = HazardResponseSchema.safeParse(res.json());
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;

    expect(parsed.data.meta.source).toBe("MAGMA Indonesia, PVMBG");
    expect(parsed.data.meta.disclaimer).toBe("Aplikasi ini bukan merupakan kanal peringatan resmi PVMBG.");
    expect(parsed.data.meta.provider).toBe("mock");
    expect(parsed.data.meta.data_mode).toBe("demonstrasi");
    expect(parsed.data.meta.is_stale).toBe(false);
    expect(parsed.data.meta.next_refresh_seconds).toBeGreaterThanOrEqual(60);
    expect(parsed.data.data.volcanoes.length).toBeGreaterThan(0);
    expect(parsed.data.data.earthquakes.length).toBeGreaterThan(0);
    expect(parsed.data.data.tsunamis.length).toBeGreaterThan(0);
    expect(parsed.data.data.ground_movements.length).toBeGreaterThan(0);
    expect(parsed.data.data.tornadoes.length).toBeGreaterThan(0);
  });

  it("memakai cache: cached_at stabil pada request kedua", async () => {
    const first = (await built.app.inject({ method: "GET", url: "/api/hazards" })).json();
    const second = (await built.app.inject({ method: "GET", url: "/api/hazards" })).json();
    expect(second.meta.cached_at).toBe(first.meta.cached_at);
    expect(second.data.volcanoes.length).toBe(first.data.volcanoes.length);
  });

  it("menampilkan status gunungapi apa adanya dan tidak menurunkannya", async () => {
    const body = (await built.app.inject({ method: "GET", url: "/api/hazards" })).json();
    const expected: Record<number, string> = { 1: "Normal", 2: "Waspada", 3: "Siaga", 4: "Awas" };
    for (const volcano of body.data.volcanoes) {
      expect(volcano.status_label).toBe(expected[volcano.level]);
    }
  });

  it("memasang header keamanan", async () => {
    const res = await built.app.inject({ method: "GET", url: "/api/hazards" });
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["x-frame-options"]).toBeDefined();
  });

  it("health tidak butuh auth dan menyebut sumber", async () => {
    const res = await built.app.inject({ method: "GET", url: "/api/health" });
    expect(res.statusCode).toBe(200);
    expect(res.json().source).toBe("MAGMA Indonesia, PVMBG");
    expect(res.json().data_mode).toBe("demonstrasi");
  });
});
