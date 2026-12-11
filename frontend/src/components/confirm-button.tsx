"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { buttonClass } from "./ui";

export function ConfirmButton({
  label,
  confirmText,
  onConfirm,
  disabled = false,
}: {
  label: string;
  confirmText: string;
  onConfirm: () => void;
  disabled?: boolean;
}) {
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <button
        type="button"
        className={buttonClass("danger", "px-2 py-1 text-xs")}
        onClick={() => setConfirming(true)}
        disabled={disabled}
      >
        <Trash2 size={12} aria-hidden /> {label}
      </button>
    );
  }

  return (
    <span className="inline-flex max-w-[220px] flex-wrap items-center gap-1 border border-hazard-4 bg-[#fbf0f0] px-1 py-1">
      <span className="max-w-[140px] text-[10px] leading-tight text-hazard-4">{confirmText}</span>
      <button
        type="button"
        className="min-h-11 min-w-11 border border-hazard-4 bg-hazard-4 px-2 py-1 text-[10px] font-semibold text-white"
        onClick={() => {
          setConfirming(false);
          onConfirm();
        }}
        disabled={disabled}
      >
        Ya
      </button>
      <button
        type="button"
        className="min-h-11 min-w-11 border border-line bg-surface px-2 py-1 text-[10px] font-semibold"
        onClick={() => setConfirming(false)}
      >
        Batal
      </button>
    </span>
  );
}
