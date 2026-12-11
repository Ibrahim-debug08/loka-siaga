export interface CacheEntry<T> {
  value: T;
  /** epoch ms saat nilai dimuat */
  storedAt: number;
}

export interface LoadedValue<T> {
  value: T;
  cachedAt: Date;
  isStale: boolean;
}

interface CacheOptions {
  /** TTL dalam milidetik. */
  ttlMs: number;
  /** true bila entri lama masih boleh dipakai saat loader gagal. */
  allowStaleOnError?: boolean;
  /** Dipanggil saat loader gagal dan stale dipakai (untuk logging). */
  onStaleFallback?: (error: unknown) => void;
}

/**
 * Cache in-memory dengan TTL, single-flight, dan fallback stale yang jujur.
 * Interface sengaja minimal agar bisa diganti Redis tanpa mengubah pemanggil.
 */
export class CacheManager<T> {
  private readonly entries = new Map<string, CacheEntry<T>>();
  private readonly inflight = new Map<string, Promise<LoadedValue<T>>>();
  private readonly ttlMs: number;
  private readonly clock: () => number;

  constructor(ttlMs: number, clock: () => number = () => Date.now()) {
    if (ttlMs < 60_000) throw new Error("TTL cache minimum 60 detik");
    this.ttlMs = ttlMs;
    this.clock = clock;
  }

  peek(key: string): CacheEntry<T> | undefined {
    return this.entries.get(key);
  }

  isFresh(entry: CacheEntry<T>, now = this.clock()): boolean {
    return now - entry.storedAt < this.ttlMs;
  }

  async getOrLoad(key: string, loader: () => Promise<T>, options?: Partial<CacheOptions>): Promise<LoadedValue<T>> {
    const now = this.clock();
    const existing = this.entries.get(key);
    if (existing && this.isFresh(existing, now)) {
      return { value: existing.value, cachedAt: new Date(existing.storedAt), isStale: false };
    }

    const pending = this.inflight.get(key);
    if (pending) return pending;

    const allowStale = options?.allowStaleOnError ?? true;
    const promise = (async () => {
      try {
        const value = await loader();
        const storedAt = this.clock();
        this.entries.set(key, { value, storedAt });
        return { value, cachedAt: new Date(storedAt), isStale: false };
      } catch (error) {
        const fallback = this.entries.get(key);
        if (fallback && allowStale) {
          options?.onStaleFallback?.(error);
          return { value: fallback.value, cachedAt: new Date(fallback.storedAt), isStale: true };
        }
        throw error;
      } finally {
        this.inflight.delete(key);
      }
    })();
    this.inflight.set(key, promise);
    return promise;
  }

  clear(): void {
    this.entries.clear();
    this.inflight.clear();
  }
}
