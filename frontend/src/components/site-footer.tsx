import Link from "next/link";
import { LokaSiagaLogo } from "./logo";

export function SiteFooter() {
  return (
    <footer className="no-print mt-auto border-t border-line bg-surface">
      <div className="mx-auto grid max-w-[1520px] gap-6 px-4 py-8 sm:grid-cols-3 sm:px-5">
        <div>
          <LokaSiagaLogo variant="full" markClassName="h-9 w-9" />
          <p className="mt-3 max-w-xs text-[13.5px] leading-relaxed text-ash">
            Layanan informasi dan kesiapsiagaan keluarga untuk gunungapi, gempabumi, tsunami, tanah longsor, dan angin
            puting beliung.
          </p>
          <p className="mt-3 rounded-[10px] border border-line bg-inset px-3 py-2 text-[12px] leading-relaxed text-ash">
            Aplikasi ini bukan kanal peringatan resmi PVMBG. Selalu ikuti arahan pemerintah, BMKG, dan BPBD setempat.
          </p>
        </div>

        <div>
          <p className="text-[13px] font-bold text-ink">Sumber informasi</p>
          <ul className="mt-2.5 space-y-1.5 text-[13px] text-ash">
            <li>
              <span className="font-semibold text-ink">MAGMA Indonesia, PVMBG</span> (tingkat aktivitas gunungapi)
            </li>
            <li>
              <span className="font-semibold text-ink">BMKG Open Data</span> (gempabumi &amp; potensi tsunami)
            </li>
            <li>
              Peta:{" "}
              <a
                href="https://www.openstreetmap.org/copyright"
                target="_blank"
                rel="noreferrer noopener"
                className="underline hover:text-brand"
              >
                OpenStreetMap contributors
              </a>{" "}
              &amp;{" "}
              <a
                href="https://opentopomap.org/about"
                target="_blank"
                rel="noreferrer noopener"
                className="underline hover:text-brand"
              >
                OpenTopoMap
              </a>
            </li>
            <li>Data posko diisi oleh relawan LOKA-SIAGA</li>
          </ul>
        </div>

        <div>
          <p className="text-[13px] font-bold text-ink">Menu cepat</p>
          <ul className="mt-2 space-y-1 text-[13px] text-ash">
            {[
              ["/jarak", "Cek jarak dari rumah"],
              ["/panduan", "Panduan keselamatan & Tas Siaga"],
              ["/kartu-siaga", "Kartu Siaga Keluarga A5"],
              ["/simulator", "Latihan keputusan darurat"],
              ["/posko", "Direktori posko relawan"],
              ["/tentang", "Tentang, privasi & lisensi"],
            ].map(([href, label]) => (
              <li key={href}>
                <Link href={href} className="inline-flex min-h-10 items-center hover:text-brand lg:min-h-8">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-[1520px] flex-wrap items-center justify-between gap-2 px-4 py-3 text-[12px] text-ash sm:px-5">
          <span>© {new Date().getFullYear()} LOKA-SIAGA · Proyek terbuka (open source)</span>
          <span>Bukan kanal peringatan resmi PVMBG · Nomor darurat nasional: 112</span>
        </div>
      </div>
    </footer>
  );
}
