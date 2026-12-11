import type { SVGProps } from "react";

/**
 * LOKA-SIAGA brand mark — original inline SVG.
 * Topographic contour rings inside a survey-sheet frame, with a solid summit
 * triangle and registration ticks. No PVMBG/ESDM imagery is referenced.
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
      <rect width="64" height="64" rx="2" fill="#171715" />
      <g fill="none" stroke="#F5F3EE" strokeWidth="2" strokeLinecap="square" strokeLinejoin="miter">
        <path d="M11 3H3V11" />
        <path d="M53 3H61V11" />
        <path d="M61 53V61H53" />
        <path d="M11 61H3V53" />
      </g>
      <g fill="none" stroke="#F5F3EE" strokeLinejoin="round">
        <path
          d="M32 12 45 16 52 27 49 41 39 51 24 50 13 39 14 24 22 14Z"
          strokeWidth="1.9"
          opacity="0.95"
        />
        <path
          d="M32 20 41 23 46 31 44 39 36 46 26 44 18 37 19 28 25 22Z"
          strokeWidth="1.7"
          opacity="0.72"
        />
        <path
          d="M32 28 37 32 39 37 34 42 28 40 24 35 26 30Z"
          strokeWidth="1.5"
          opacity="0.55"
        />
      </g>
      <path d="M32 31 37 40H27Z" fill="#F5F3EE" />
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
          className={`block whitespace-nowrap font-heading font-extrabold leading-none tracking-[0.14em] text-ink ${
            compact ? "text-[13px]" : "text-[15px]"
          }`}
        >
          LOKA-SIAGA
        </span>
        {!compact ? (
          <span
            className={`mt-1 block text-[8px] font-medium uppercase leading-none tracking-[0.22em] text-ash ${sublabelClassName}`}
          >
            Multi-Bahaya Geologi
          </span>
        ) : null}
      </span>
    </span>
  );
}
