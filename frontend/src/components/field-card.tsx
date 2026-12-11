import type { ReactNode } from "react";

export function FieldCard({
  label,
  value,
  mono = false,
  hint,
}: {
  label: string;
  value: ReactNode;
  mono?: boolean;
  hint?: string;
}) {
  return (
    <div className="border-t border-line py-2 first:border-t-0">
      <dt className="eyebrow">{label}</dt>
      <dd className={`mt-0.5 text-[13px] leading-snug text-ink ${mono ? "mono-num" : ""}`}>{value}</dd>
      {hint ? <p className="mt-0.5 text-[11px] text-ash">{hint}</p> : null}
    </div>
  );
}

export function FieldGrid({ children, columns = 2 }: { children: ReactNode; columns?: 1 | 2 }) {
  return <dl className={`grid gap-x-5 ${columns === 2 ? "sm:grid-cols-2" : ""}`}>{children}</dl>;
}
