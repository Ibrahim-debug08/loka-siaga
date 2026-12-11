import { buildHazardMeta, HazardDataSchema, type HazardMeta, type HazardResponse } from "@loka/shared";
import type { CacheManager } from "../cache/CacheManager.js";
import { MagmaUpstreamError, type MagmaProvider } from "./types.js";
import { TokenManager } from "./TokenManager.js";

export interface CachedSnapshot {
  data: import("@loka/shared").HazardData;
  publishedAt: string;
}

export interface MagmaApiAdapterOptions {
  provider: MagmaProvider;
  ttlSeconds: number;
  cache: CacheManager<CachedSnapshot>;
  /** Opsional: dipakai provider resmi kelak. Mock tidak memanggilnya. */
  tokenManager?: TokenManager;
}

/**
 * Adapter Pattern: route hanya berbicara dengan kelas ini.
 * Mengganti MockMagmaProvider ke klien API resmi tidak mengubah respons HTTP.
 */
export class MagmaApiAdapter {
  constructor(private readonly options: MagmaApiAdapterOptions) {}

  get providerName(): "mock" | "magma" {
    return this.options.provider.name;
  }

  async getHazards(): Promise<HazardResponse> {
    const loaded = await this.options.cache.getOrLoad("magma:hazards:v1", async () => {
      const snapshot = await this.options.provider.fetchHazards();
      const parsed = HazardDataSchema.safeParse(snapshot.data);
      if (!parsed.success) {
        throw new MagmaUpstreamError("Bentuk data provider tidak sesuai kontrak");
      }
      return {
        data: parsed.data,
        publishedAt: snapshot.publishedAt.toISOString(),
      };
    });

    const meta: HazardMeta = buildHazardMeta({
      publishedAt: loaded.value.publishedAt,
      cachedAt: loaded.cachedAt.toISOString(),
      isStale: loaded.isStale,
      provider: this.providerName,
      ttlSeconds: this.options.ttlSeconds,
    });

    return { data: loaded.value.data, meta };
  }

  /** Status token tanpa membocorkan nilainya. */
  tokenStatus() {
    return this.options.tokenManager?.snapshot() ?? null;
  }
}
