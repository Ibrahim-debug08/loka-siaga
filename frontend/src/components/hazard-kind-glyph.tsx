import type { HazardKind } from "@loka/shared";

/**
 * Glyph kartografis per jenis bahaya untuk penanda peta, filter, dan detail.
 * Satu sumber path: dipakai sebagai komponen React dan sebagai markup penanda MapLibre.
 */
const GLYPHS: Record<HazardKind, string> = {
  volcano: `
    <path d="M3 19h18"/>
    <path d="M8.5 19 11 9h2l2.5 10"/>
    <path d="M10.2 13h3.6"/>
    <path d="M11 9c-.2-2 .8-3.4 2.2-4.6"/>
    <path d="M10.6 6.4C9.4 5.6 9.2 4.4 9.6 3"/>
    <path d="M14 5c1.2-.7 1.6-1.6 1.4-2.6"/>`,
  earthquake: `<path d="M2 12h4l2.2-6 3 14L14 8.5 16 15l2-3h4"/>`,
  tsunami: `
    <path d="M2 8c3.2 0 3.2-2 6.4-2S11.6 8 14.8 8 18 6 21.2 6"/>
    <path d="M2 13c3.2 0 3.2-2 6.4-2s3.2 2 6.4 2 3.2-2 6.4-2"/>
    <path d="M2 18c3.2 0 3.2-2 6.4-2s3.2 2 6.4 2 3.2-2 6.4-2"/>`,
  ground_movement: `
    <path d="M3 19h18"/>
    <path d="M5 15.5 9 11l3 3.2L18 6"/>
    <path d="M15 19c.8-1.4 2.4-2 3.8-1.6"/>
    <path d="M4.5 9.5c1.6.3 2.4 1.6 2.6 3"/>
    <path d="m16.8 6.2 1.2-.2.2-1.2"/>`,
  tornado: `
    <path d="M3 4h18"/>
    <path d="M5.5 8h13"/>
    <path d="M8.5 12h7"/>
    <path d="M10.5 16h3"/>
    <path d="M11.8 20h.4"/>
    <path d="M7 4c1.8 4 3 7.5 4 12"/>
    <path d="M17 4c-1.5 4-2.8 7.5-4 12"/>`,
};

/** Markup SVG untuk elemen penanda DOM MapLibre. */
export function hazardGlyphMarkup(kind: HazardKind, size = 18): string {
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${GLYPHS[kind]}</svg>`;
}

export function HazardKindGlyph({
  kind,
  size = 16,
  className = "",
}: {
  kind: HazardKind;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
      dangerouslySetInnerHTML={{ __html: GLYPHS[kind] }}
    />
  );
}
