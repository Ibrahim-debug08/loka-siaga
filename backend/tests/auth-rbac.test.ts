import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { bearerFor, cookieFrom, makeApp, ORIGIN, type BuiltApp } from "./helpers.js";

const poskoBody = {
  name: "Posko Uji Relawan",
  village: "Desa Uji",
  lat: -7.6,
  lng: 110.4,
  capacity: 50,
  route_status: "terbuka",
  logistics_needs: "Air minum",
  contact: "0812",
};

describe("Auth + RBAC + Posko", () => {
  let built: BuiltApp;

  beforeAll(async () => {
    built = await makeApp();
  });

  afterAll(async () => {
    await built.close();
  });

  it("register membuat relawan, bukan admin, dan memasang cookie httpOnly", async () => {
    const res = await built.app.inject({
      method: "POST",
      url: "/api/auth/register",
      payload: { email: "baru@loka.local", name: "Relawan Baru", password: "PasswordBaru#2026", role: "admin" },
    });
    expect(res.statusCode).toBe(201);
    expect(res.json().data.user.role).toBe("relawan");
    const setCookie = res.headers["set-cookie"];
    expect(String(setCookie)).toContain("HttpOnly");
    expect(String(setCookie)).toContain("SameSite=Lax");

    const me = await built.app.inject({
      method: "GET",
      url: "/api/auth/me",
      headers: { cookie: cookieFrom(res) },
    });
    expect(me.statusCode).toBe(200);
    expect(me.json().data.user.email).toBe("baru@loka.local");
  });

  it("menolak email duplikat dan password lemah", async () => {
    const duplicate = await built.app.inject({
      method: "POST",
      url: "/api/auth/register",
      payload: { email: "relawan@loka.local", name: "Duplikat", password: "PasswordBaru#2026" },
    });
    expect(duplicate.statusCode).toBe(409);

    const weak = await built.app.inject({
      method: "POST",
      url: "/api/auth/register",
      payload: { email: "lemah@loka.local", name: "Lemah", password: "pendek" },
    });
    expect(weak.statusCode).toBe(400);
    expect(weak.json().error.code).toBe("VALIDATION_ERROR");
  });

  it("login benar mengembalikan user; password salah 401", async () => {
    const ok = await built.app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: { email: "relawan@loka.local", password: "RelawanLoka#2026" },
    });
    expect(ok.statusCode).toBe(200);
    expect(ok.json().data.user.role).toBe("relawan");

    const no = await built.app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: { email: "relawan@loka.local", password: "salah-total" },
    });
    expect(no.statusCode).toBe(401);
  });

  it("mutasi posko tanpa auth 401", async () => {
    const res = await built.app.inject({ method: "POST", url: "/api/poskos", payload: poskoBody });
    expect(res.statusCode).toBe(401);
  });

  it("relawan dapat membuat posko dan hanya mengubah miliknya", async () => {
    const relawanToken = bearerFor(built, "relawan@loka.local");
    const create = await built.app.inject({
      method: "POST",
      url: "/api/poskos",
      payload: poskoBody,
      headers: { authorization: `Bearer ${relawanToken}` },
    });
    expect(create.statusCode).toBe(201);
    const poskoId = create.json().data.id;

    const other = await built.app.inject({
      method: "POST",
      url: "/api/auth/register",
      payload: { email: "lain@loka.local", name: "Relawan Lain", password: "PasswordLain#2026" },
    });
    expect(other.statusCode).toBe(201);
    const otherToken = bearerFor(built, "lain@loka.local");

    const forbidden = await built.app.inject({
      method: "PATCH",
      url: `/api/poskos/${poskoId}`,
      payload: { capacity: 99 },
      headers: { authorization: `Bearer ${otherToken}`, origin: ORIGIN },
    });
    expect(forbidden.statusCode).toBe(403);

    const adminToken = bearerFor(built, "admin@loka.local");
    const allowed = await built.app.inject({
      method: "PATCH",
      url: `/api/poskos/${poskoId}`,
      payload: { capacity: 99 },
      headers: { authorization: `Bearer ${adminToken}` },
    });
    expect(allowed.statusCode).toBe(200);
    expect(allowed.json().data.capacity).toBe(99);
  });

  it("menolak mutasi cookie tanpa Origin (CSRF)", async () => {
    const login = await built.app.inject({
      method: "POST",
      url: "/api/auth/login",
      payload: { email: "relawan@loka.local", password: "RelawanLoka#2026" },
    });
    const cookie = cookieFrom(login);
    const res = await built.app.inject({
      method: "POST",
      url: "/api/poskos",
      payload: poskoBody,
      headers: { cookie },
    });
    expect(res.statusCode).toBe(403);

    const withOrigin = await built.app.inject({
      method: "POST",
      url: "/api/poskos",
      payload: poskoBody,
      headers: { cookie, origin: ORIGIN },
    });
    expect(withOrigin.statusCode).toBe(201);
  });

  it("validasi posko menolak koordinat dan enum tidak valid", async () => {
    const token = bearerFor(built, "relawan@loka.local");
    const res = await built.app.inject({
      method: "POST",
      url: "/api/poskos",
      payload: { ...poskoBody, lat: 123, route_status: "hancur" },
      headers: { authorization: `Bearer ${token}` },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json().error.code).toBe("VALIDATION_ERROR");
  });

  it("logout menghapus cookie", async () => {
    const res = await built.app.inject({ method: "POST", url: "/api/auth/logout" });
    expect(res.statusCode).toBe(200);
    expect(String(res.headers["set-cookie"])).toContain("loka_token=;");
  });
});
