import type { Metadata } from "next";
import type { HazardKind } from "@loka/shared";
import { HAZARD_KIND_LABEL, HAZARD_KINDS } from "@loka/shared";
import { BAG_ITEMS, EMERGENCY_NUMBERS, HAZARD_SOP, SOP_DISCLAIMER } from "@/data/sop";
import { PrintButton } from "@/components/print-button";

export const metadata: Metadata = {
  title: "Panduan Mitigasi",
  description: "Panduan mitigasi umum untuk gunungapi, gempabumi, tsunami, gerakan tanah, dan angin puting beliung.",
};

const SECTIONS = [
  { key: "before", label: "Sebelum" },
  { key: "during", label: "Saat" },
  { key: "after", label: "Sesudah" },
] as const;

export default function PanduanPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-3">
        <div>
          <p className="eyebrow">Panduan mitigasi · offline-ready</p>
          <h1 className="mt-1 font-heading text-2xl font-extrabold leading-none sm:text-3xl">Panduan Aksi Multi-Bahaya</h1>
          <p className="mt-1.5 max-w-2xl text-[13px] leading-snug text-ash">
            Ringkasan tindakan sebelum, saat, dan sesudah bencana. Halaman ini disimpan oleh service worker agar tetap
            tersedia saat sinyal buruk.
          </p>
        </div>
        <PrintButton label="Cetak panduan" />
      </header>

      <div className="rounded-[3px] border border-line bg-[#faf9f5] px-3 py-2.5">
        <p className="text-[12px] leading-relaxed text-ash">
          <span className="font-semibold text-ink">Sumber data kebencanaan: MAGMA Indonesia, PVMBG.</span> Aplikasi ini
          bukan merupakan kanal peringatan resmi PVMBG. {SOP_DISCLAIMER}
        </p>
      </div>

      <nav aria-label="Daftar bahaya" className="flex flex-wrap gap-1.5">
        {HAZARD_KINDS.map((kind) => (
          <a key={kind} href={`#${kind}`} className="inline-flex min-h-11 items-center border border-line bg-surface px-3 text-xs font-medium text-ash hover:text-ink">
            {HAZARD_KIND_LABEL[kind]}
          </a>
        ))}
        <a href="#tas-siaga" className="inline-flex min-h-11 items-center border border-line bg-surface px-3 text-xs font-medium text-ash hover:text-ink">
          Tas Siaga
        </a>
      </nav>

      {(HAZARD_KINDS as readonly HazardKind[]).map((kind) => {
        const sop = HAZARD_SOP[kind];
        return (
          <section key={kind} id={kind} className="panel scroll-mt-32">
            <header className="border-b border-line px-3 py-2.5">
              <p className="eyebrow">Panduan · {HAZARD_KIND_LABEL[kind]}</p>
              <h2 className="mt-1 font-heading text-lg font-bold">{sop.title}</h2>
              <p className="mt-1 text-[12px] leading-relaxed text-ash">{sop.summary}</p>
            </header>
            <div className="grid gap-0 sm:grid-cols-3">
              {SECTIONS.map((section) => (
                <div key={section.key} className="border-t border-line p-3 first:border-t-0 sm:border-l sm:border-t-0 sm:first:border-l-0">
                  <p className="eyebrow">{section.label}</p>
                  <ol className="mt-1.5 space-y-2">
                    {sop.sections[section.key].map((item, index) => (
                      <li key={item} className="flex gap-2 text-[12px] leading-snug">
                        <span className="mono-num mt-0.5 shrink-0 text-[10px] font-semibold text-ash">{String(index + 1).padStart(2, "0")}</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>
          </section>
        );
      })}

      <section id="tas-siaga" className="panel scroll-mt-32">
        <header className="border-b border-line px-3 py-2.5">
          <p className="eyebrow">Kesiapan keluarga</p>
          <h2 className="mt-1 font-heading text-lg font-bold">Isi Tas Siaga</h2>
          <p className="mt-1 text-[12px] text-ash">Simpan di dekat pintu keluar. Periksa ulang setiap tiga bulan.</p>
        </header>
        <ul className="grid gap-x-5 gap-y-1.5 p-3 sm:grid-cols-2">
          {BAG_ITEMS.map((item) => (
            <li key={item} className="flex items-start gap-2 border-b border-line/70 pb-1.5 text-[12px]">
              <span aria-hidden className="mt-1 h-2 w-2 shrink-0 border border-ink bg-surface" />
              {item}
            </li>
          ))}
        </ul>
      </section>

      <section className="panel">
        <header className="border-b border-line px-3 py-2.5">
          <p className="eyebrow">Kontak</p>
          <h2 className="mt-1 font-heading text-lg font-bold">Nomor Darurat</h2>
        </header>
        <dl className="divide-y divide-line px-3">
          {EMERGENCY_NUMBERS.map((entry) => (
            <div key={entry.label} className="flex items-center justify-between gap-3 py-2">
              <dt className="text-[13px]">{entry.label}</dt>
              <dd className="mono-num text-sm font-semibold">{entry.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <p className="border-t border-line pt-3 text-[11px] leading-relaxed text-ash">
        Catatan: panduan ini disusun dari praktik kesiapsiagaan umum untuk edukasi. Bukan prosedur resmi dan bukan
        pengganti arahan pemerintah, BPBD, PVMBG, atau petugas lapangan.
      </p>
    </div>
  );
}
