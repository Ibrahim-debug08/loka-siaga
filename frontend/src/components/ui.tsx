import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";

const BASE =
  "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[10px] border px-4 py-2 text-[14px] font-semibold transition-colors active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50 disabled:active:translate-y-0";

const VARIANTS = {
  primary: "border-brand bg-brand text-brand-fg hover:bg-brand-hover",
  secondary: "border-line bg-surface text-ink hover:border-brand/50 hover:bg-inset active:bg-inset",
  ghost: "border-transparent bg-transparent text-ink hover:bg-inset",
  danger: "border-hazard-4 bg-hazard-4 text-white hover:opacity-90",
} as const;

export function buttonClass(variant: keyof typeof VARIANTS = "primary", extra = ""): string {
  return `${BASE} ${VARIANTS[variant]} ${extra}`;
}

export function Button({
  variant = "primary",
  className = "",
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof VARIANTS }) {
  return (
    <button className={buttonClass(variant, className)} {...props}>
      {children}
    </button>
  );
}

export function Field({
  label,
  hint,
  error,
  htmlFor,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  htmlFor?: string;
  children: ReactNode;
}) {
  return (
    <label htmlFor={htmlFor} className="block min-w-0">
      <span className="mb-1.5 block text-[13px] font-semibold text-ink">{label}</span>
      {children}
      {hint && !error ? <span className="mt-1 block text-[12px] leading-snug text-ash">{hint}</span> : null}
      {error ? (
        <span className="mt-1 block text-[12px] font-medium text-hazard-4" role="alert">
          {error}
        </span>
      ) : null}
    </label>
  );
}

const FIELD =
  "min-h-[44px] w-full rounded-[10px] border border-line bg-surface px-3.5 py-2.5 text-[14.5px] text-ink placeholder:text-ash/70 hover:border-ash/60 focus:border-brand focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand";

export function TextInput({ className = "", ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`${FIELD} ${className}`} {...props} />;
}

export function Select({ className = "", children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={`${FIELD} ${className}`} {...props}>
      {children}
    </select>
  );
}

export function Textarea({ className = "", ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={`${FIELD} min-h-24 ${className}`} {...props} />;
}

export function EmptyState({
  title,
  children,
  icon,
  action,
}: {
  title: string;
  children?: ReactNode;
  icon?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-[14px] border border-dashed border-line bg-surface px-5 py-8 text-center">
      {icon ? <div className="mb-3 text-ash" aria-hidden>{icon}</div> : null}
      <p className="font-heading text-[15px] font-bold text-ink">{title}</p>
      {children ? <div className="mt-1.5 max-w-sm text-[13px] leading-relaxed text-ash">{children}</div> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function AlertNote({
  tone = "neutral",
  children,
}: {
  tone?: "neutral" | "warning" | "danger" | "success";
  children: ReactNode;
}) {
  const toneClass =
    tone === "danger"
      ? "border-hazard-4/40 bg-tone-danger text-ink"
      : tone === "warning"
        ? "border-hazard-2/40 bg-tone-warning text-ink"
        : tone === "success"
          ? "border-hazard-1/40 bg-tone-success text-ink"
          : "border-line bg-inset text-ink";
  return <div className={`rounded-[12px] border px-3.5 py-2.5 text-[13px] leading-relaxed ${toneClass}`}>{children}</div>;
}

export function Skeleton({ className = "h-4 w-full" }: { className?: string }) {
  return <div className={`animate-pulse rounded-md bg-inset ${className}`} aria-hidden />;
}

export function LoadingPanel({
  label = "Memuat data",
  lines = 3,
  className = "",
}: {
  label?: string;
  lines?: number;
  className?: string;
}) {
  return (
    <div className={`panel space-y-2.5 p-4 ${className}`} role="status" aria-live="polite">
      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-3.5 w-28" />
        <Skeleton className="h-3.5 w-14" />
      </div>
      {Array.from({ length: lines }).map((_, index) => (
        <Skeleton key={index} className={`h-3.5 ${index === 0 ? "w-4/5" : index === 1 ? "w-full" : "w-2/3"}`} />
      ))}
      <p className="sr-only">{label}</p>
      <p className="text-[12px] font-medium text-ash">{label}…</p>
    </div>
  );
}
