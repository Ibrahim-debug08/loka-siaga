# LOKA-SIAGA Design System (Nusantara Civic)

## Visual World & Purpose
- **Mode:** Operate (everyday civic resilience and geological hazard monitoring for all Indonesian demographics: families, parents, seniors, students, and community volunteers).
- **Identity:** Warm, approachable Indonesian public wayfinding and neighborhood safety board. Replaces stark monochrome GIS tables with clear plain-Indonesian language, high-contrast traffic-light severity pills, and Deep Nusantara Teal (`#0F4C5C`) as the calm civic anchor.
- **Dials:** `ENERGY 2 / RHYTHM 2 / MOTION 2`.

## Color Tokens

### Light Mode (Default Daylight)
- `--loka-canvas`: `#F7F6F2` (Warm alabaster ground)
- `--loka-surface`: `#FFFFFF` (Elevated card surface)
- `--loka-inset`: `#F0EEE8` (Secondary inset surface)
- `--loka-line`: `#E2DFD7` (Warm border hairline)
- `--loka-ink`: `#142226` (Primary slate ink, 16.32:1 on surface)
- `--loka-ash`: `#495A60` (Secondary slate text, 7.20:1 on surface)
- `--loka-brand`: `#0F4C5C` (Deep Nusantara Teal primary action, 9.51:1 with `#FFFFFF`)
- `--loka-brand-soft`: `#EAF4F6` (Soft teal tint for active nav & recommendations)
- Semantic severity: Level I `#15803D`, Level II `#9A3412`, Level III `#C2410C`, Level IV `#B91C1C` (all >= 4.5:1 on paired tinted surfaces).

### Dark Mode (Warm Volcanic Basalt)
- `--loka-canvas`: `#161513` (Warm volcanic basalt ground, low glare)
- `--loka-surface`: `#1F1E1B` (Elevated warm stone card)
- `--loka-inset`: `#282622` (Nested warm tile surface)
- `--loka-line`: `#35332D` (Soft warm border)
- `--loka-ink`: `#EAE6DF` (Warm cream text, 13.40:1 on surface)
- `--loka-ash`: `#ABA59B` (Warm stone secondary text, 6.82:1 on surface)
- `--loka-brand`: `#7BAFA8` (Calm desaturated sage-teal, 7.42:1 with `#161513`; zero neon)
- Semantic severity (muted earth tones): Level I `#7BC48B`, Level II `#E5B869`, Level III `#E8925E`, Level IV `#E57A7A` (all >= 5.8:1).

## Typography
- **Headings:** `Plus Jakarta Sans` (friendly geometric humanist sans, `-0.02em` tracking).
- **Body & Controls:** `IBM Plex Sans` (`15.5px` base, `1.6` line-height for effortless readability across ages).
- **Numbers & Coordinates:** `IBM Plex Mono` (`tabular-nums`) used strictly for distances, coordinates, and counts.

## Shape & Elevation
- **Cards & Containers:** `14px` radius (`--radius-card`), `1px` warm border.
- **Buttons & Inputs:** `10px` radius, minimum `44px` touch height.
- **Filter Chips & Status Badges:** `999px` pill radius reserved strictly for toggleable filters and status pills.
- **Elevation:** Soft directional shadow (`--loka-shadow`) reserved for floating map controls, active detail card, modals, and mobile sheets.

## Motion & Accessibility
- `150–180ms` state transitions with exponential ease-out (`cubic-bezier(0.16, 1, 0.3, 1)`) on native `<dialog>` entry via `@starting-style`.
- Full keyboard support (`Ctrl+K` Command Palette, `[` / `]` hazard stepper, `1`..`4` + `Enter` in Simulator, `Esc` closes all dialogs), `prefers-reduced-motion: reduce` honored globally.
