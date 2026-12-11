import type { Metadata } from "next";
import { Simulator } from "@/components/simulator";

export const metadata: Metadata = {
  title: "Simulator Mitigasi",
  description: "Latihan literasi mitigasi empat skenario bahaya geologi.",
};

export default function SimulatorPage() {
  return <Simulator />;
}
