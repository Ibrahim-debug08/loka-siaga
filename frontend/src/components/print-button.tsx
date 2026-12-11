"use client";

import { Printer } from "lucide-react";
import { buttonClass } from "./ui";

export function PrintButton({ label = "Cetak" }: { label?: string }) {
  return (
    <button type="button" className={buttonClass("secondary", "no-print px-2.5 py-1.5 text-xs")} onClick={() => window.print()}>
      <Printer size={13} aria-hidden /> {label}
    </button>
  );
}
