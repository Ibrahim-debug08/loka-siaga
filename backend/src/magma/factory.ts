import type { AppConfig } from "../env.js";
import { LivePublicProvider } from "./LivePublicProvider.js";
import { MockMagmaProvider } from "./MockMagmaProvider.js";
import { TokenManager } from "./TokenManager.js";
import { MagmaUpstreamError, type MagmaProvider } from "./types.js";

/**
 * Provider resmi belum diaktifkan karena endpoint publik MAGMA memerlukan
 * kredensial dan kontrak yang tidak tersedia di lingkungan demo ini.
 * Kelas ini sengaja gagal jelas, bukan placeholder yang diam-diam kosong.
 */
class NotConfiguredMagmaProvider implements MagmaProvider {
  readonly name = "magma" as const;
  async fetchHazards(): Promise<never> {
    throw new MagmaUpstreamError(
      "Provider MAGMA resmi belum dikonfigurasi pada build ini. Gunakan MAGMA_PROVIDER=mock.",
    );
  }
}

export interface ProviderBundle {
  provider: MagmaProvider;
  tokenManager?: TokenManager;
}

export function createProvider(config: AppConfig): ProviderBundle {
  if (config.MAGMA_PROVIDER === "mock") {
    return { provider: new MockMagmaProvider(40) };
  }
  if (config.MAGMA_PROVIDER === "live") {
    return { provider: new LivePublicProvider() };
  }

  // Struktur login siap dipakai saat endpoint resmi tersedia.
  // Guard 1 login/jam ditegakkan TokenManager.
  const tokenManager = new TokenManager(
    async () => {
      const res = await fetch(`${config.MAGMA_BASE_URL}/auth/login`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ app_id: config.MAGMA_APP_ID, secret_key: config.MAGMA_SECRET_KEY }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) throw new MagmaUpstreamError("Login provider MAGMA gagal", res.status);
      const body = (await res.json()) as { token?: unknown; expires_in?: unknown };
      if (typeof body.token !== "string" || typeof body.expires_in !== "number") {
        throw new MagmaUpstreamError("Respons login provider MAGMA tidak dikenali");
      }
      return { token: body.token, expiresInSeconds: body.expires_in };
    },
    { minIntervalMs: config.TOKEN_LOGIN_MIN_INTERVAL_SECONDS * 1000 },
  );

  return { provider: new NotConfiguredMagmaProvider(), tokenManager };
}
