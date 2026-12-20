import type { Metadata, Viewport } from "next";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/500.css";
import "@fontsource/ibm-plex-sans/600.css";
import "@fontsource/ibm-plex-sans/700.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "maplibre-gl/dist/maplibre-gl.css";
import "./globals.css";
import { AuthProvider } from "@/lib/auth";
import { ThemeProvider } from "@/lib/theme";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { MobileNav } from "@/components/mobile-nav";
import { OfflineBanner } from "@/components/offline-banner";
import { ServiceWorkerRegister } from "@/components/service-worker-register";
import { CommandPalette } from "@/components/command-palette";

export const metadata: Metadata = {
  title: {
    default: "LOKA-SIAGA: Peta Multi-Bahaya Geologi",
    template: "%s | LOKA-SIAGA",
  },
  description:
    "Platform aksi dan ketangguhan komunitas multi-bahaya: gunungapi, gempabumi, tsunami, gerakan tanah, dan angin puting beliung. Data demonstrasi berbasis MAGMA Indonesia, PVMBG.",
  applicationName: "LOKA-SIAGA",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icons/loka-mark.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/icons/apple-touch-icon.png",
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f3ee" },
    { media: "(prefers-color-scheme: dark)", color: "#141412" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body className="flex min-h-[100dvh] flex-col bg-canvas pb-[calc(56px+env(safe-area-inset-bottom))] text-ink lg:pb-0">
        <a
          href="#konten-utama"
          className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:border focus:border-ink focus:bg-surface focus:px-3 focus:py-2 focus:text-ink"
        >
          Lewati ke konten utama
        </a>
        <ThemeProvider>
          <AuthProvider>
            <ServiceWorkerRegister />
            <SiteHeader />
            <OfflineBanner />
            <main id="konten-utama" className="mx-auto w-full max-w-[1500px] flex-1 px-3 py-3 sm:px-4 sm:py-4">
              {children}
            </main>
            <SiteFooter />
            <MobileNav />
            <CommandPalette />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
