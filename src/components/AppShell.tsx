"use client";

import type { ReactNode } from "react";
import {
  BookOpen,
  Calculator,
  ClipboardCheck,
  FileBarChart2,
  LayoutDashboard,
  ShieldCheck,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";

interface NavItem {
  id: string;
  label: string;
  sprint: string;
  status: "ready" | "planned";
  icon: typeof LayoutDashboard;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: "beranda",
    label: "Ringkasan & Wireframe",
    sprint: "Minggu 1",
    status: "ready",
    icon: LayoutDashboard,
  },
  {
    id: "menu",
    label: "Master Menu & Habis",
    sprint: "Minggu 2",
    status: "planned",
    icon: UtensilsCrossed,
  },
  {
    id: "pos",
    label: "Fast POS Kasir",
    sprint: "Minggu 3",
    status: "planned",
    icon: Calculator,
  },
  {
    id: "shift",
    label: "Tutup Kasir (Shift)",
    sprint: "Minggu 3",
    status: "planned",
    icon: ClipboardCheck,
  },
  {
    id: "pengeluaran",
    label: "Pengeluaran Belanja",
    sprint: "Minggu 4",
    status: "planned",
    icon: Wallet,
  },
  {
    id: "laporan",
    label: "Laporan Arus Kas",
    sprint: "Minggu 4",
    status: "planned",
    icon: FileBarChart2,
  },
];

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-cream text-ink lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="no-print border-b border-rule bg-paper lg:border-r lg:border-b-0">
        <div className="flex items-center justify-between px-5 py-4 lg:block lg:py-6">
          <div>
            <p className="text-xs font-bold tracking-wider text-accent uppercase">
              Warteg Pak Sanam
            </p>
            <h1 className="mt-0.5 text-lg font-extrabold tracking-tight text-ink">
              POS Kasir &amp; Arus Kas
            </h1>
            <p className="mt-1 text-xs text-ink-soft">
              Jl. BDN 1, Cilandak Barat · 09.00–19.00 WIB
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-ok/30 bg-ok-bg px-2.5 py-1 text-xs font-semibold text-ok lg:mt-3">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Minggu 1 Aktif
          </span>
        </div>

        <nav
          aria-label="Navigasi Modul POS"
          className="hidden border-t border-rule px-3 py-4 lg:block"
        >
          <p className="px-2 pb-2 text-[11px] font-bold tracking-wider text-ink-soft uppercase">
            Peta Modul (Roadmap 4 Minggu)
          </p>
          <ul className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isReady = item.status === "ready";
              return (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    className={`flex items-center justify-between rounded-[6px] px-3 py-2.5 text-sm font-medium transition-colors ${
                      isReady
                        ? "bg-sand font-semibold text-ink"
                        : "text-ink-soft hover:bg-cream"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </span>
                    <span
                      className={`rounded-[4px] px-1.5 py-0.5 text-[10px] font-bold ${
                        isReady
                          ? "bg-accent text-paper"
                          : "bg-cream text-ink-soft"
                      }`}
                    >
                      {item.sprint}
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="hidden border-t border-rule px-5 py-4 text-xs text-ink-soft lg:block">
          <p className="flex items-center gap-1.5 font-semibold text-ink">
            <BookOpen className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
            MPSI Kelompok 5 — ITB AD
          </p>
          <p className="mt-1 leading-relaxed">
            Terisolasi penuh dari proyek RPL Katering Pre-Order (120 box).
          </p>
        </div>
      </aside>

      <main className="mx-auto w-full max-w-6xl px-4 py-6 pb-20 sm:px-6 lg:px-8 lg:py-8">
        {children}
      </main>
    </div>
  );
}
