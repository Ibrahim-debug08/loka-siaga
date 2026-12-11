import type { Metadata } from "next";
import { KartuSiaga } from "@/components/kartu-siaga";

export const metadata: Metadata = {
  title: "Kartu Siaga Keluarga",
  description: "Kartu darurat keluarga A5 siap cetak dengan QR berisi ringkasan rencana siaga.",
};

export default function KartuSiagaPage() {
  return <KartuSiaga />;
}
