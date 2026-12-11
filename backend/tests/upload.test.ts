import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { bearerFor, makeApp, type BuiltApp } from "./helpers.js";

function multipartBody(input: { filename: string; contentType: string; bytes: Buffer }) {
  const boundary = `----loka${randomUUID()}`;
  const head = Buffer.from(
    `--${boundary}\r\nContent-Disposition: form-data; name="photo"; filename="${input.filename}"\r\nContent-Type: ${input.contentType}\r\n\r\n`,
  );
  const tail = Buffer.from(`\r\n--${boundary}--\r\n`);
  return {
    boundary,
    body: Buffer.concat([head, input.bytes, tail]),
  };
}

const PNG_SIGNATURE = Buffer.from("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c489", "hex");

describe("Upload foto posko", () => {
  let built: BuiltApp;
  let poskoId: string;
  let token: string;

  beforeAll(async () => {
    built = await makeApp();
    token = bearerFor(built, "relawan@loka.local");
    const create = await built.app.inject({
      method: "POST",
      url: "/api/poskos",
      payload: {
        name: "Posko Upload",
        village: "Desa Upload",
        lat: -7.1,
        lng: 110.1,
        capacity: 20,
        route_status: "terbuka",
        logistics_needs: "",
        contact: "",
      },
      headers: { authorization: `Bearer ${token}` },
    });
    poskoId = create.json().data.id;
  });

  afterAll(async () => {
    await built.close();
  });

  it("menerima PNG valid", async () => {
    const { boundary, body } = multipartBody({
      filename: "foto.png",
      contentType: "image/png",
      bytes: PNG_SIGNATURE,
    });
    const res = await built.app.inject({
      method: "POST",
      url: `/api/poskos/${poskoId}/photos`,
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": `multipart/form-data; boundary=${boundary}`,
      },
      body,
    });
    expect(res.statusCode).toBe(201);
    expect(res.json().data.mime).toBe("image/png");
    expect(res.json().data.url).toMatch(/^\/uploads\/[0-9a-f-]{36}\.png$/);
  });

  it("menolak berkas teks yang menyamar sebagai PNG", async () => {
    const { boundary, body } = multipartBody({
      filename: "palsu.png",
      contentType: "image/png",
      bytes: Buffer.from("bukan gambar sama sekali, ini teks biasa"),
    });
    const res = await built.app.inject({
      method: "POST",
      url: `/api/poskos/${poskoId}/photos`,
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": `multipart/form-data; boundary=${boundary}`,
      },
      body,
    });
    expect(res.statusCode).toBe(415);
    expect(res.json().error.code).toBe("UNSUPPORTED_MEDIA_TYPE");
  });

  it("menolak foto lebih dari 2 MB", async () => {
    const big = Buffer.concat([PNG_SIGNATURE, Buffer.alloc(2 * 1024 * 1024 + 1024, 0)]);
    const { boundary, body } = multipartBody({
      filename: "besar.png",
      contentType: "image/png",
      bytes: big,
    });
    const res = await built.app.inject({
      method: "POST",
      url: `/api/poskos/${poskoId}/photos`,
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": `multipart/form-data; boundary=${boundary}`,
      },
      body,
    });
    expect(res.statusCode).toBe(413);
  });

  it("menolak unggah tanpa auth", async () => {
    const { boundary, body } = multipartBody({
      filename: "foto.png",
      contentType: "image/png",
      bytes: PNG_SIGNATURE,
    });
    const res = await built.app.inject({
      method: "POST",
      url: `/api/poskos/${poskoId}/photos`,
      headers: { "content-type": `multipart/form-data; boundary=${boundary}` },
      body,
    });
    expect(res.statusCode).toBe(401);
  });

  it("menolak foto pada posko orang lain", async () => {
    const other = await built.app.inject({
      method: "POST",
      url: "/api/auth/register",
      payload: { email: "upload-lain@loka.local", name: "Lain", password: "PasswordLain#2026" },
    });
    expect(other.statusCode).toBe(201);
    const otherToken = bearerFor(built, "upload-lain@loka.local");
    const { boundary, body } = multipartBody({
      filename: "foto.png",
      contentType: "image/png",
      bytes: PNG_SIGNATURE,
    });
    const res = await built.app.inject({
      method: "POST",
      url: `/api/poskos/${poskoId}/photos`,
      headers: {
        authorization: `Bearer ${otherToken}`,
        "content-type": `multipart/form-data; boundary=${boundary}`,
      },
      body,
    });
    expect(res.statusCode).toBe(403);
  });
});
