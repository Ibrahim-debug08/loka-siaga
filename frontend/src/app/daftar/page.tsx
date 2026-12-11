"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserPlus } from "lucide-react";
import { RegisterSchema } from "@loka/shared";
import { useAuth } from "@/lib/auth";
import { ApiError } from "@/lib/api";
import { Field, TextInput, buttonClass, AlertNote } from "@/components/ui";

export default function DaftarPage() {
  const router = useRouter();
  const { user, loading, register } = useAuth();
  const [name, setName] = useState("");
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
    const parsed = RegisterSchema.safeParse({ name, email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Data pendaftaran tidak valid");
      return;
    }
    setSubmitting(true);
    try {
      await register(parsed.data.name, parsed.data.email, parsed.data.password);
      router.replace("/posko/kelola");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Pendaftaran gagal");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md space-y-3 py-6">
      <header>
        <p className="eyebrow">Registrasi relawan</p>
        <h1 className="mt-1 font-heading text-2xl font-extrabold">Daftar Akun Posko</h1>
        <p className="mt-1 text-[13px] text-ash">
          Akun publik selalu berperan sebagai relawan. Peran admin hanya dibuat melalui seeder lokal.
        </p>
      </header>

      <form onSubmit={submit} className="panel space-y-3 p-4">
        <Field label="Nama lengkap" htmlFor="name">
          <TextInput id="name" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={60} autoComplete="name" />
        </Field>
        <Field label="Email" htmlFor="email">
          <TextInput id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
        </Field>
        <Field label="Password" hint="Minimal 10 karakter, maksimal 72 karakter." htmlFor="password">
          <TextInput
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={10}
            maxLength={72}
            autoComplete="new-password"
          />
        </Field>
        {error ? <AlertNote tone="warning">{error}</AlertNote> : null}
        <button type="submit" className={buttonClass("primary", "w-full")} disabled={submitting}>
          <UserPlus size={14} aria-hidden /> {submitting ? "Mendaftar…" : "Daftar"}
        </button>
        <p className="text-[11px] text-ash">
          Sudah punya akun?{" "}
          <Link href="/masuk" className="font-semibold text-ink underline decoration-line underline-offset-2">
            Masuk
          </Link>
          .
        </p>
      </form>
    </div>
  );
}
