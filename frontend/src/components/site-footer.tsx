import Link from "next/link";
import { LokaSiagaLogo } from "./logo";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-line bg-surface">
      <div className="mx-auto grid max-w-[1500px] gap-6 px-4 py-8 sm:grid-cols-3">
        <div>
          <LokaSiagaLogo variant="full" markClassName="h-9 w-9" />
          <p className="mt-3 max-w-xs text-[12px] leading-relaxed text-ash">
            Platform aksi dan ketangguhan komunitas untuk menghadapi bahaya geologi dan cuaca ekstrem: gunungapi,
            gempabumi, tsunami, gerakan tanah, dan angin puting beliung.
          </p>
          <p className="mt-3 border-l-2 border-ink pl-2 text-[11px] leading-relaxed text-ash">
            Aplikasi ini bukan merupakan kanal peringatan resmi PVMBG. Selalu ikuti arahan pemerintah dan kanal resmi.
          </p>
        </div>

        <div>
          <p className="eyebrow">Sumber data</p>
          <ul className="mt-2 space-y-1.5 text-[12px] text-ash">
            <li>
              <span className="font-semibold text-ink">MAGMA Indonesia, PVMBG</span> — data demonstrasi
            </li>
            <li>
              <span className="font-semibold text-ink">BMKG</span> — rujukan cuaca untuk puting beliung
            </li>
            <li>
              Peta:{" "}
              <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer noopener" className="underline decoration-line underline-offset-2 hover:text-ink">
                © OpenStreetMap contributors
              </a>{" "}
              (ODbL)
            </li>
            <li>
              Kartografi:{" "}
              <a href="https://opentopomap.org/about" target="_blank" rel="noreferrer noopener" className="underline decoration-line underline-offset-2 hover:text-ink">
                © OpenTopoMap
              </a>{" "}
              (CC-BY-SA)
            </li>
            <li>Data posko: relawan LOKA-SIAGA</li>
          </ul>
        </div>

        <div>
          <p className="eyebrow">Informasi</p>
          <ul className="mt-2 space-y-1 text-[12px] text-ash">
            {[
              ["/panduan", "Panduan mitigasi"],
              ["/kartu-siaga", "Kartu siaga keluarga"],
              ["/simulator", "Simulator literasi"],
              ["/posko", "Direktori posko"],
              ["/tentang", "Tentang, atribusi & lisensi"],
            ].map(([href, label]) => (
              <li key={href}>
                <Link href={href} className="inline-flex min-h-11 items-center hover:text-ink lg:min-h-7">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-2 font-mono text-[10px] uppercase tracking-wide text-ash">
            Darurat: <span className="font-semibold text-ink">112</span>
          </p>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-2 px-4 py-3 font-mono text-[9px] uppercase leading-relaxed tracking-wide text-ash sm:text-[10px]">
          <span>© {new Date().getFullYear()} LOKA-SIAGA · Open source</span>
          <span>Bukan kanal peringatan resmi · Data demonstrasi kecuali dinyatakan lain</span>
        </div>
      </div>
    </footer>
  );
}
