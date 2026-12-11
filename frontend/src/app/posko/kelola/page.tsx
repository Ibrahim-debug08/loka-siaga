import type { Metadata } from "next";
import { KelolaDashboard } from "@/components/kelola-dashboard";

export const metadata: Metadata = {
  title: "Kelola Posko",
  description: "Panel relawan LOKA-SIAGA untuk mengelola posko dan foto kondisi.",
  robots: { index: false, follow: false },
};

export default function KelolaPage() {
  return <KelolaDashboard />;
}
