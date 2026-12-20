import type { Metadata } from "next";
import Link from "next/link";
import { PoskoDirectory } from "@/components/posko-directory";

export const metadata: Metadata = {
  title: "Direktori Posko",
  description: "Titik kumpul dan posko relawan LOKA-SIAGA.",
};

export default function PoskoPage() {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2 border-b border-line pb-3">
        <div>
          <h1 className="font-heading text-2xl font-extrabold leading-none sm:text-3xl">Direktori Posko</h1>
          <p className="mt-1.5 max-w-2xl text-[13px] leading-snug text-ash">
            Posko, jalur evakuasi, dan kebutuhan logistik yang diisi relawan. Data posko bukan data resmi PVMBG.
          </p>
        </div>
        <Link
          href="/posko/kelola"
          className="inline-flex min-h-11 items-center rounded-[10px] border border-brand bg-brand px-4 text-[13.5px] font-semibold text-brand-fg transition-colors hover:bg-brand-hover"
        >
          Kelola posko relawan
        </Link>
      </div>

      <PoskoDirectory />
    </div>
  );
}
