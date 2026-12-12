import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink } from "lucide-react";

export const metadata: Metadata = {
  title: "Tentang & Atribusi",
  description: "Tentang LOKA-SIAGA, sumber data, lisensi, keamanan, dan privasi.",
};

export default function TentangPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <header className="border-b border-line pb-3">
        <p className="eyebrow">Tentang aplikasi</p>
        <h1 className="mt-1 font-heading text-2xl font-extrabold leading-none sm:text-3xl">LOKA-SIAGA</h1>
        <p className="mt-1.5 text-[13px] leading-snug text-ash">
          Platform Aksi &amp; Ketangguhan Komunitas Multi-Bahaya Geologi. Dibangun untuk demo hackathon kebencanaan
          geologi.
        </p>
      </header>

      <section className="panel p-4">
        <h2 className="font-heading text-base font-bold">Atribusi data</h2>
        <p className="mt-1.5 text-[13px] leading-relaxed">
          Data kebencanaan berasal dari <strong>MAGMA Indonesia, PVMBG</strong> melalui adapter backend yang dijalankan
          server-side. Versi demo memakai data demonstrasi lokal, bukan status terkini. Sumber:{" "}
          <a href="https://magma.esdm.go.id" target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-0.5 underline decoration-line underline-offset-2 hover:text-ink">
            magma.esdm.go.id <ExternalLink size={11} aria-hidden />
          </a>
        </p>
        <p className="mt-2 border-l-2 border-ink pl-2 text-[13px] font-medium">
          Aplikasi ini bukan merupakan kanal peringatan resmi PVMBG. Untuk peringatan resmi, ikuti kanal PVMBG, BMKG,
          BPBD, dan pemerintah daerah.
        </p>
        <p className="mt-2 text-[12px] text-ash">
          Aplikasi tidak menggunakan logo PVMBG, Badan Geologi, atau Kementerian ESDM. Status gunungapi ditampilkan apa
          adanya tanpa perubahan atau prakiraan. Lapisan angin puting beliung bersifat hidrometeorologis; rujukan resmi
          peringatan cuaca adalah BMKG dan data pada demo ini juga merupakan data demonstrasi.
        </p>
      </section>

      <section className="panel p-4">
        <h2 className="font-heading text-base font-bold">Cara kerja data</h2>
        <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-[13px] leading-relaxed text-ash">
          <li>Browser memanggil API LOKA-SIAGA di origin yang sama; tidak ada kredensial di frontend.</li>
          <li>Backend memakai adapter provider (saat ini mock) dan cache TTL minimal 60 detik.</li>
          <li>Respons membawa sumber, waktu terbit, waktu cache, dan disclaimer.</li>
          <li>Jika cache kedaluwarsa atau perangkat offline, aplikasi menampilkan peringatan dan waktu pembaruan terakhir.</li>
        </ol>
      </section>

      <section className="panel p-4">
        <h2 className="font-heading text-base font-bold">Privasi</h2>
        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[13px] leading-relaxed text-ash">
          <li>Lokasi rumah, ceklis, dan daftar pantauan disimpan di localStorage perangkat, tidak dikirim ke server.</li>
          <li>Geolokasi hanya diminta saat Anda menekan tombol; izin dapat ditolak.</li>
          <li>Tidak ada analytics, iklan, atau layanan pelacak pihak ketiga.</li>
          <li>Foto posko yang diunggah relawan dapat dilihat publik. Jangan unggah data pribadi sensitif.</li>
        </ul>
      </section>

      <section className="panel p-4">
        <h2 className="font-heading text-base font-bold">Lisensi open source</h2>
        <p className="mt-1.5 text-[13px] leading-relaxed text-ash">
          Aplikasi memakai Next.js, React, Fastify, Zod, better-sqlite3, MapLibre GL JS, Tailwind CSS, Lucide, qrcode,
          IBM Plex, dan Plus Jakarta Sans dengan lisensi MIT/ISC/BSD/Apache-2.0/OFL. Peta memakai tile OpenTopoMap dan
          OpenStreetMap (ODbL). Rincian lengkap ada di <code className="mono-num text-[11px] text-ink">docs/DEPENDENCIES.md</code>.
        </p>
        <p className="mt-2 text-[12px] text-ash">
          Tidak ada layanan berbayar, token Mapbox, Google Maps, atau API proprietary dalam aplikasi ini.
        </p>
      </section>

      <div className="flex flex-wrap gap-2">
        <Link href="/panduan" className="inline-flex min-h-11 items-center border border-line bg-surface px-3 text-xs font-semibold hover:border-ash">
          Buka panduan
        </Link>
        <Link href="/" className="inline-flex min-h-11 items-center border border-ink bg-ink px-3 text-xs font-semibold text-canvas">
          Kembali ke peta
        </Link>
      </div>
    </div>
  );
}
