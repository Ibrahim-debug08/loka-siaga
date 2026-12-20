import type { SVGProps } from "react";

/**
 * LOKA-SIAGA brand mark: original inline SVG.
 * Rounded civic shield-contour badge in Nusantara Teal with summit silhouette.
 */
export function LokaSiagaMark({ className = "h-9 w-9", ...props }: SVGProps<SVGSVGElement> & { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      role="img"
      aria-hidden="true"
      focusable="false"
      className={className}
      {...props}
    >
      <rect width="64" height="64" rx="14" fill="var(--loka-brand)" />
      <g fill="none" stroke="var(--loka-brand-fg)" strokeLinejoin="round">
        <circle cx="32" cy="32" r="21" strokeWidth="2" opacity="0.35" />
        <circle cx="32" cy="32" r="14" strokeWidth="2" opacity="0.65" />
      </g>
      <path d="M32 19 44 41H20Z" fill="var(--loka-brand-fg)" />
      <path d="M32 29 37 38H27Z" fill="var(--loka-brand)" />
    </svg>
  );
}

export function LokaSiagaLogo({
  variant = "full",
  className = "",
  markClassName,
  sublabelClassName = "",
}: {
  variant?: "full" | "compact";
  className?: string;
  markClassName?: string;
  sublabelClassName?: string;
}) {
  const compact = variant === "compact";
  return (
    <span className={`inline-flex min-w-0 items-center gap-2.5 ${className}`}>
      <LokaSiagaMark className={markClassName ?? (compact ? "h-8 w-8" : "h-9 w-9")} />
      <span className="min-w-0">
        <span
          className={`block whitespace-nowrap font-heading font-extrabold leading-none tracking-[-0.01em] text-ink ${
            compact ? "text-[15px]" : "text-[16px]"
          }`}
        >
          LOKA-SIAGA
        </span>
        {!compact ? (
          <span
            className={`mt-0.5 block text-[11px] font-medium leading-none text-ash ${sublabelClassName}`}
          >
            Info &amp; Siaga Bencana
          </span>
        ) : null}
      </span>
    </span>
  );
}
