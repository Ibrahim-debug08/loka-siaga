import type { Metadata } from "next";
import { SOP_DISCLAIMER } from "@/data/sop";
import { PrintButton } from "@/components/print-button";
import { PanduanInteractive } from "@/components/panduan-interactive";

export const metadata: Metadata = {
  title: "Panduan Keselamatan & Tas Siaga",
  description: "Panduan keselamatan dan pelacak Tas Siaga untuk gunungapi, gempabumi, tsunami, tanah longsor, dan angin puting beliung.",
};

export default function PanduanPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-4">
        <div>
          <h1 className="font-heading text-2xl font-extrabold leading-tight sm:text-3xl">Panduan Keselamatan Keluarga</h1>
          <p className="mt-1.5 max-w-2xl text-[14px] leading-relaxed text-ash">
            Langkah praktis sebelum, saat, dan sesudah bencana beserta daftar Tas Siaga. Halaman ini dapat tetap dibuka
            meski sinyal internet melemah.
          </p>
        </div>
        <PrintButton label="Cetak panduan" />
      </header>

      <div className="rounded-[12px] border border-line bg-inset/70 px-4 py-3">
        <p className="text-[12.5px] leading-relaxed text-ash">
          <span className="font-semibold text-ink">Sumber data kebencanaan: MAGMA Indonesia, PVMBG.</span> Aplikasi ini
          bukan kanal peringatan resmi PVMBG. {SOP_DISCLAIMER}
        </p>
      </div>

      <PanduanInteractive />

      <p className="border-t border-line pt-3 text-[12px] leading-relaxed text-ash">
        Catatan: panduan ini disusun untuk edukasi kesiapsiagaan keluarga. Selalu ikuti arahan pemerintah, BPBD, PVMBG,
        dan petugas lapangan saat kondisi darurat.
      </p>
    </div>
  );
}
