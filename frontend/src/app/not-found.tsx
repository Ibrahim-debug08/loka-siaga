import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg py-12">
      <p className="eyebrow">404 · Halaman tidak ditemukan</p>
      <h1 className="mt-1 font-heading text-3xl font-extrabold">Jalan ini tidak ada di peta.</h1>
      <p className="mt-2 text-[13px] leading-relaxed text-ash">
        Tautan mungkin salah atau halaman sudah dipindahkan. Kembali ke peta multi-bahaya atau buka panduan mitigasi.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link href="/" className="inline-flex min-h-11 items-center border border-ink bg-ink px-3 text-xs font-semibold text-canvas">
          Kembali ke peta
        </Link>
        <Link href="/panduan" className="inline-flex min-h-11 items-center border border-line bg-surface px-3 text-xs font-semibold hover:border-ash">
          Buka panduan
        </Link>
      </div>
    </div>
  );
}
