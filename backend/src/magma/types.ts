import type { HazardData } from "@loka/shared";

export interface ProviderHazardSnapshot {
  data: HazardData;
  /** Waktu penerbitan data oleh sumber. */
  publishedAt: Date;
}

/**
 * Kontrak adapter. Mock dan implementasi resmi kelak wajib memenuhi ini,
 * sehingga route/frontend tidak berubah.
 */
export interface MagmaProvider {
  readonly name: "mock" | "magma";
  /** Mengambil snapshot semua bahaya geologi. */
  fetchHazards(): Promise<ProviderHazardSnapshot>;
}

export class MagmaUpstreamError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message);
    this.name = "MagmaUpstreamError";
  }
}
