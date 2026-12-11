import { describe, expect, it, vi } from "vitest";
import { CacheManager } from "../src/cache/CacheManager.js";

describe("CacheManager", () => {
  it("menolak TTL di bawah 60 detik", () => {
    expect(() => new CacheManager(59_000)).toThrow(/minimum 60/i);
  });

  it("memakai cache selama TTL dan single-flight", async () => {
    let now = 1_000_000;
    const cache = new CacheManager<{ n: number }>(60_000, () => now);
    const loader = vi.fn(async () => ({ n: 1 }));

    const results = await Promise.all([
      cache.getOrLoad("k", loader),
      cache.getOrLoad("k", loader),
      cache.getOrLoad("k", loader),
    ]);

    expect(loader).toHaveBeenCalledTimes(1);
    expect(results.every((r) => r.value.n === 1 && !r.isStale)).toBe(true);

    now += 59_999;
    await cache.getOrLoad("k", loader);
    expect(loader).toHaveBeenCalledTimes(1);
  });

  it("menyajikan data lama dengan is_stale=true saat refresh gagal", async () => {
    let now = 1_000_000;
    const cache = new CacheManager<string>(60_000, () => now);
    await cache.getOrLoad("k", async () => "lama");
    now += 61_000;

    const stale = await cache.getOrLoad("k", async () => {
      throw new Error("provider mati");
    });

    expect(stale.value).toBe("lama");
    expect(stale.isStale).toBe(true);
    expect(stale.cachedAt.getTime()).toBe(1_000_000);
  });

  it("gagal jelas bila tidak ada cache lama", async () => {
    const cache = new CacheManager<number>(60_000);
    await expect(
      cache.getOrLoad("kosong", async () => {
        throw new Error("gagal");
      }),
    ).rejects.toThrow("gagal");
  });
});
