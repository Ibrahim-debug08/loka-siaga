"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  ClipboardList,
  LogIn,
  LogOut,
  Map as MapIcon,
  Moon,
  Printer,
  Radar,
  Search,
  Sun,
  Tent,
  UserRound,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useTheme } from "@/lib/theme";
import { LokaSiagaLogo } from "./logo";
import { triggerCommandPalette } from "./command-palette";
import { ReadinessControl } from "./readiness-panel";
import { EmergencyHelper } from "./emergency-helper";
import { buttonClass } from "./ui";

const NAV = [
  { href: "/", label: "Peta", icon: MapIcon },
  { href: "/jarak", label: "Cek Rumah", icon: Radar },
  { href: "/posko", label: "Posko", icon: Tent },
  { href: "/panduan", label: "Panduan", icon: BookOpen },
  { href: "/simulator", label: "Latihan", icon: ClipboardList },
  { href: "/kartu-siaga", label: "Kartu Siaga", icon: Printer },
];

export function SiteHeader() {
  const pathname = usePathname();
  const { user, loading, logout } = useAuth();
  const { theme, toggle: toggleTheme } = useTheme();

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <header className="no-print sticky top-0 z-40 border-b border-line bg-surface/95 backdrop-blur-[4px]">
      <div className="mx-auto flex h-16 max-w-[1520px] items-center justify-between gap-3 px-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-5">
          <Link href="/" className="min-w-0 shrink-0" aria-label="LOKA-SIAGA: beranda peta">
            <span className="sm:hidden">
              <LokaSiagaLogo variant="compact" markClassName="h-8 w-8" />
            </span>
            <span className="hidden sm:inline">
              <LokaSiagaLogo variant="full" markClassName="h-9 w-9" />
            </span>
          </Link>

          <nav aria-label="Navigasi utama" className="hidden items-center gap-0.5 lg:flex">
            {NAV.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex min-h-10 shrink-0 items-center rounded-[10px] px-2.5 text-[13px] font-semibold transition-colors xl:px-3 ${
                    active
                      ? "bg-brand-soft text-brand"
                      : "text-ash hover:bg-inset hover:text-ink"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <ReadinessControl />

          <button
            type="button"
            onClick={triggerCommandPalette}
            aria-label="Cari cepat bahaya, posko, atau panduan (Ctrl+K)"
            className="inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-[10px] border border-line bg-canvas px-3 text-[13px] font-medium text-ash transition-colors hover:border-brand/50 hover:text-ink lg:h-10"
          >
            <Search size={15} aria-hidden />
            <span className="hidden xl:inline">Cari…</span>
            <kbd className="hidden xl:inline">Ctrl K</kbd>
          </button>

          <EmergencyHelper />

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Aktifkan mode terang" : "Aktifkan mode malam"}
            title={theme === "dark" ? "Mode terang" : "Mode malam"}
            className="inline-flex h-11 w-11 items-center justify-center rounded-[10px] border border-line bg-surface text-ink transition-colors hover:border-brand/50 hover:bg-inset lg:h-10 lg:w-10"
          >
            {theme === "dark" ? <Sun size={16} aria-hidden /> : <Moon size={16} aria-hidden />}
          </button>

          {loading ? null : user ? (
            <>
              <Link
                href="/posko/kelola"
                className="hidden min-h-10 items-center gap-1.5 rounded-[10px] border border-line bg-surface px-3 text-[13px] font-semibold hover:border-brand/50 lg:inline-flex"
              >
                <UserRound size={15} aria-hidden /> {user.name}
              </Link>
              <Link
                href="/posko/kelola"
                className="inline-flex h-11 w-11 items-center justify-center rounded-[10px] border border-line bg-surface text-ink lg:hidden"
                aria-label={`Kelola posko (${user.name})`}
              >
                <UserRound size={17} aria-hidden />
              </Link>
              <button
                type="button"
                onClick={() => void logout()}
                className={buttonClass("ghost", "hidden min-h-10 px-2.5 text-[13px] lg:inline-flex")}
                aria-label="Keluar dari sesi"
              >
                <LogOut size={15} aria-hidden /> Keluar
              </button>
            </>
          ) : (
            <span className="hidden sm:inline-flex">
              <Link
                href="/masuk"
                className={buttonClass("secondary", "min-h-10 px-3 text-[13px]")}
              >
                <LogIn size={15} aria-hidden /> Masuk
              </Link>
            </span>
          )}
        </div>
      </div>
    </header>
  );
}
