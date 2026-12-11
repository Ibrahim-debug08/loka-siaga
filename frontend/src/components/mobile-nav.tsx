"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Map as MapIcon, Printer, Radar, Tent } from "lucide-react";

const TABS = [
  { href: "/", label: "Peta", icon: MapIcon },
  { href: "/jarak", label: "Radar", icon: Radar },
  { href: "/posko", label: "Posko", icon: Tent },
  { href: "/panduan", label: "Panduan", icon: BookOpen },
  { href: "/kartu-siaga", label: "Kartu", icon: Printer },
];

export function MobileNav() {
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <nav
      aria-label="Navigasi utama seluler"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-surface lg:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = isActive(tab.href);
          return (
            <li key={tab.href} className="relative">
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 py-1.5 text-[10px] font-semibold tracking-[0.02em] ${
                  active ? "text-ink" : "text-ash hover:text-ink"
                }`}
              >
                <span
                  aria-hidden
                  className={`absolute inset-x-3 top-0 h-0.5 ${active ? "bg-ink" : "bg-transparent"}`}
                />
                <Icon size={20} strokeWidth={active ? 2.2 : 1.8} aria-hidden />
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
