"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogIn, ShieldAlert } from "lucide-react";
import { LoginSchema } from "@loka/shared";
import { useAuth } from "@/lib/auth";
import { ApiError } from "@/lib/api";
import { Field, TextInput, buttonClass, AlertNote } from "@/components/ui";

export default function MasukPage() {
  const router = useRouter();
  const { user, loading, login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && user) router.replace("/posko/kelola");
  }, [loading, user, router]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    const parsed = LoginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Data login tidak valid");
      return;
    }
    setSubmitting(true);
    try {
      await login(parsed.data.email, parsed.data.password);
      router.replace("/posko/kelola");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Login gagal");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md space-y-3 py-6">
      <header>
        <p className="eyebrow">Akses relawan</p>
        <h1 className="mt-1 font-heading text-2xl font-extrabold">Masuk ke Posko</h1>
        <p className="mt-1 text-[13px] text-ash">Kelola titik kumpul, jalur evakuasi, dan kebutuhan logistik desa.</p>
      </header>

      <form onSubmit={submit} className="panel space-y-3 p-4">
        <Field label="Email" htmlFor="email">
          <TextInput
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="relawan@loka-siaga.local"
          />
        </Field>
        <Field label="Password" htmlFor="password">
          <TextInput
            id="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={1}
          />
        </Field>
        {error ? <AlertNote tone="warning">{error}</AlertNote> : null}
        <button type="submit" className={buttonClass("primary", "w-full")} disabled={submitting}>
          <LogIn size={14} aria-hidden /> {submitting ? "Memeriksa…" : "Masuk"}
        </button>
        <p className="text-[11px] text-ash">
          Belum punya akun?{" "}
          <Link href="/daftar" className="font-semibold text-ink underline decoration-line underline-offset-2">
            Daftar sebagai relawan
          </Link>
          .
        </p>
      </form>

      <div className="border border-dashed border-line bg-surface p-3">
        <p className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-ash">
          <ShieldAlert size={12} aria-hidden /> Akun demo lokal
        </p>
        <dl className="mono-num mt-2 space-y-1 text-[11px]">
          <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between sm:gap-2">
            <dt className="text-ash">Relawan</dt>
            <dd className="break-all text-ink">relawan@loka-siaga.local / RelawanLoka#2026</dd>
          </div>
          <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between sm:gap-2">
            <dt className="text-ash">Admin</dt>
            <dd className="break-all text-ink">admin@loka-siaga.local / AdminLoka#2026</dd>
          </div>
        </dl>
        <p className="mt-2 text-[10px] leading-snug text-ash">
          Kredensial demo dari <code className="mono-num">.env</code> lokal. Ganti sebelum produksi. Jangan gunakan
          password ini di lingkungan nyata.
        </p>
      </div>
    </div>
  );
}
