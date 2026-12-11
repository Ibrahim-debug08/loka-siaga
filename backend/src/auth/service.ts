import bcrypt from "bcryptjs";
import { RegisterSchema, type PublicUser, type RegisterInput } from "@loka/shared";
import type { Repositories } from "../db/repositories.js";
import type { AppConfig } from "../env.js";

const BCRYPT_COST = 12;

export class AuthService {
  constructor(
    private readonly repos: Repositories,
    private readonly config: AppConfig,
  ) {}

  async register(input: RegisterInput): Promise<PublicUser> {
    const parsed = RegisterSchema.parse(input);
    if (this.repos.users.findByEmail(parsed.email)) {
      const err = new Error("Email sudah terdaftar");
      Object.assign(err, { code: "CONFLICT" });
      throw err;
    }
    // Role selalu relawan dari endpoint publik; admin hanya lewat seeder.
    const passwordHash = await bcrypt.hash(parsed.password, BCRYPT_COST);
    return this.repos.users.create({
      email: parsed.email,
      passwordHash,
      name: parsed.name,
      role: "relawan",
    });
  }

  async verifyLogin(email: string, password: string): Promise<PublicUser | null> {
    const user = this.repos.users.findByEmail(email);
    // Bandingkan tetap walau user tidak ada, agar waktu respons tidak membocorkan email.
    const hash = user?.password_hash ?? "$2b$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalidinvalid";
    const ok = await bcrypt.compare(password, hash);
    if (!user || !ok) return null;
    return { id: user.id, email: user.email, name: user.name, role: user.role, created_at: user.created_at };
  }

  async seedDemoUsers(): Promise<void> {
    const demos = [
      { email: this.config.DEMO_ADMIN_EMAIL, password: this.config.DEMO_ADMIN_PASSWORD, name: "Admin Posko Demo", role: "admin" as const },
      { email: this.config.DEMO_RELAWAN_EMAIL, password: this.config.DEMO_RELAWAN_PASSWORD, name: "Relawan Demo", role: "relawan" as const },
    ];
    for (const demo of demos) {
      if (this.repos.users.findByEmail(demo.email)) continue;
      const passwordHash = await bcrypt.hash(demo.password, BCRYPT_COST);
      this.repos.users.create({ email: demo.email, passwordHash, name: demo.name, role: demo.role });
    }
  }
}
