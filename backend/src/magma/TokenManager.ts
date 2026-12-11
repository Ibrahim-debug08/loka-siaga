/**
 * Menyimpan Bearer Token di server dan memakainya ulang.
 * Guard: maksimal satu login ke provider per `minIntervalMs`.
 * Token tidak pernah dikirim ke frontend maupun ditulis ke log.
 */
export interface TokenLoginFn {
  (): Promise<{ token: string; expiresInSeconds: number }>;
}

interface TokenState {
  token: string;
  obtainedAt: number;
  expiresAt: number;
}

export class TokenManager {
  private state: TokenState | null = null;
  private lastLoginAttemptAt = 0;
  private inflight: Promise<string> | null = null;

  constructor(
    private readonly login: TokenLoginFn,
    private readonly options: {
      minIntervalMs: number;
      /** Refresh lebih awal dari kedaluwarsa (detik). */
      refreshSkewSeconds?: number;
      now?: () => number;
    },
  ) {
    if (options.minIntervalMs < 60_000) throw new Error("Guard login minimum 60 detik");
  }

  private now(): number {
    return this.options.now?.() ?? Date.now();
  }

  /** Token valid saat ini, login bila perlu. */
  async getToken(): Promise<string> {
    const now = this.now();
    if (this.state && now < this.state.expiresAt) {
      return this.state.token;
    }
    return this.loginOnce(now);
  }

  private async loginOnce(now: number): Promise<string> {
    if (this.inflight) return this.inflight;

    const elapsed = now - this.lastLoginAttemptAt;
    if (this.lastLoginAttemptAt > 0 && elapsed < this.options.minIntervalMs) {
      throw new Error(
        `Login provider diblokir oleh rate-guard: tunggu ${Math.ceil((this.options.minIntervalMs - elapsed) / 1000)} detik lagi.`,
      );
    }

    this.lastLoginAttemptAt = now;
    this.inflight = (async () => {
      try {
        const { token, expiresInSeconds } = await this.login();
        if (!token || !Number.isFinite(expiresInSeconds) || expiresInSeconds <= 0) {
          throw new Error("Respons login provider tidak valid");
        }
        const skew = this.options.refreshSkewSeconds ?? 60;
        const lifetimeMs = Math.max(0, expiresInSeconds - skew) * 1000;
        this.state = {
          token,
          obtainedAt: this.now(),
          expiresAt: this.now() + lifetimeMs,
        };
        return token;
      } finally {
        this.inflight = null;
      }
    })();
    return this.inflight;
  }

  /** Untuk observabilitas tanpa membocorkan token. */
  snapshot(): { hasToken: boolean; obtainedAt: string | null; expiresAt: string | null } {
    return {
      hasToken: this.state !== null,
      obtainedAt: this.state ? new Date(this.state.obtainedAt).toISOString() : null,
      expiresAt: this.state ? new Date(this.state.expiresAt).toISOString() : null,
    };
  }

  /** Hanya untuk test. */
  reset(): void {
    this.state = null;
    this.lastLoginAttemptAt = 0;
    this.inflight = null;
  }
}
