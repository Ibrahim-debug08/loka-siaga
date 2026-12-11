import { describe, expect, it, vi } from "vitest";
import { TokenManager } from "../src/magma/TokenManager.js";

describe("TokenManager", () => {
  it("login sekali lalu pakai ulang token", async () => {
    const login = vi.fn(async () => ({ token: "tok-1", expiresInSeconds: 3600 }));
    const manager = new TokenManager(login, { minIntervalMs: 3_600_000, now: () => 1_000_000 });

    expect(await manager.getToken()).toBe("tok-1");
    expect(await manager.getToken()).toBe("tok-1");
    expect(await manager.getToken()).toBe("tok-1");
    expect(login).toHaveBeenCalledTimes(1);
    expect(manager.snapshot().hasToken).toBe(true);
  });

  it("single-flight saat banyak permintaan bersamaan", async () => {
    let resolveLogin!: (v: { token: string; expiresInSeconds: number }) => void;
    const login = vi.fn(
      () =>
        new Promise<{ token: string; expiresInSeconds: number }>((resolve) => {
          resolveLogin = resolve;
        }),
    );
    const manager = new TokenManager(login, { minIntervalMs: 3_600_000 });
    const pending = Promise.all([manager.getToken(), manager.getToken(), manager.getToken()]);
    resolveLogin({ token: "tok-bersama", expiresInSeconds: 3600 });
    expect(await pending).toEqual(["tok-bersama", "tok-bersama", "tok-bersama"]);
    expect(login).toHaveBeenCalledTimes(1);
  });

  it("memblokir login kedua dalam satu jam", async () => {
    let now = 1_000_000;
    const login = vi
      .fn()
      .mockResolvedValueOnce({ token: "tok-1", expiresInSeconds: 30 })
      .mockResolvedValueOnce({ token: "tok-2", expiresInSeconds: 3600 });
    const manager = new TokenManager(login, { minIntervalMs: 3_600_000, refreshSkewSeconds: 0, now: () => now });

    await manager.getToken();
    now += 60_000; // token sudah kedaluwarsa, tetapi guard 1 jam masih aktif
    await expect(manager.getToken()).rejects.toThrow(/rate-guard/i);
    expect(login).toHaveBeenCalledTimes(1);

    now += 3_600_000;
    expect(await manager.getToken()).toBe("tok-2");
    expect(login).toHaveBeenCalledTimes(2);
  });

  it("menolak respons login tidak valid", async () => {
    const manager = new TokenManager(async () => ({ token: "", expiresInSeconds: 3600 }), {
      minIntervalMs: 3_600_000,
    });
    await expect(manager.getToken()).rejects.toThrow(/tidak valid/i);
  });
});
