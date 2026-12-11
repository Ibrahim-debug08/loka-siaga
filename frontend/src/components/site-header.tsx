"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  ClipboardList,
  LogIn,
  LogOut,
  Map as MapIcon,
  Printer,
  Radar,
  Tent,
  UserRound,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { ConnectionStatus } from "./connection-status";
import { LokaSiagaLogo } from "./logo";
import { buttonClass } from "./ui";

const NAV = [
  { href: "/", label: "Peta", icon: MapIcon },
  { href: "/jarak", label: "Radar Jarak", icon: Radar },
  { href: "/panduan", label: "Panduan", icon: BookOpen },
  { href: "/posko", label: "Posko", icon: Tent },
  { href: "/simulator", label: "Simulator", icon: ClipboardList },
  { href: "/kartu-siaga", label: "Kartu Siaga", icon: Printer },
];

export function SiteHeader() {
  const pathname = usePathname();
  const { user, loading, logout } = useAuth();

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas">
      <div className="mx-auto flex h-14 max-w-[1500px] items-center justify-between gap-2 px-3 sm:px-4 lg:h-[60px]">
        <Link href="/" className="min-w-0 shrink" aria-label="LOKA-SIAGA — beranda peta">
          <span className="lg:hidden">
            <LokaSiagaLogo variant="compact" markClassName="h-7 w-7" />
          </span>
          <span className="hidden lg:inline">
            <LokaSiagaLogo variant="full" markClassName="h-9 w-9" />
          </span>
        </Link>

        <div className="flex shrink-0 items-center gap-1.5">
          <ConnectionStatus />
          {loading ? (
            <span className="hidden font-mono text-[9px] uppercase tracking-wide text-ash sm:inline">Memeriksa…</span>
          ) : user ? (
            <>
              <Link
                href="/posko/kelola"
                className="hidden min-h-9 items-center gap-1.5 border border-line bg-surface px-2.5 text-[11px] font-semibold hover:border-ash lg:inline-flex"
              >
                <UserRound size={13} aria-hidden /> {user.name}
              </Link>
              <Link
                href="/posko/kelola"
                className="inline-flex h-11 w-11 items-center justify-center border border-line bg-surface text-ink lg:hidden"
                aria-label={`Kelola posko — ${user.name}`}
              >
                <UserRound size={17} aria-hidden />
              </Link>
              <span className="hidden lg:inline-flex">
                <button
                  type="button"
                  onClick={() => void logout()}
                  className={buttonClass("ghost", "min-h-9 px-2.5 text-[11px]")}
                  aria-label="Keluar dari sesi"
                >
                  <LogOut size={13} aria-hidden /> Keluar
                </button>
              </span>
            </>
          ) : (
            <Link
              href="/masuk"
              className={buttonClass("secondary", "min-h-11 min-w-11 px-2.5 text-[11px]")}
            >
              <LogIn size={14} aria-hidden /> <span className="hidden sm:inline">Masuk</span>
            </Link>
          )}
        </div>
      </div>

      <nav aria-label="Navigasi utama" className="hidden border-t border-line/80 lg:block">
        <div className="mx-auto flex max-w-[1500px] gap-0 px-1 sm:px-3">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`relative inline-flex min-h-11 shrink-0 items-center gap-1.5 px-2.5 py-2 text-[12px] font-medium sm:px-3 ${
                  active ? "text-ink" : "text-ash hover:text-ink"
                }`}
              >
                <Icon size={13} aria-hidden /> {item.label}
                <span
                  aria-hidden
                  className={`absolute inset-x-2 bottom-0 h-0.5 ${active ? "bg-ink" : "bg-transparent"}`}
                />
              </Link>
            );
          })}
        </div>
      </nav>
    </header>
  );
}
