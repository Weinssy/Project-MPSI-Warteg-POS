"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  Calculator,
  ClipboardCheck,
  FileBarChart2,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  UserCheck,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { StaffRole } from "@/types/pos";

interface NavItem {
  id: string;
  href: string | null;
  label: string;
  sprint: string;
  status: "ready" | "planned";
  icon: typeof LayoutDashboard;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: "beranda",
    href: "/",
    label: "Ringkasan & Wireframe",
    sprint: "Minggu 1",
    status: "ready",
    icon: LayoutDashboard,
  },
  {
    id: "menu",
    href: "/menu",
    label: "Master Menu & Habis",
    sprint: "Minggu 2",
    status: "ready",
    icon: UtensilsCrossed,
  },
  {
    id: "pos",
    href: "/pos",
    label: "Fast POS Kasir",
    sprint: "Minggu 3",
    status: "ready",
    icon: Calculator,
  },
  {
    id: "shift",
    href: "/shift",
    label: "Tutup Kasir (Shift)",
    sprint: "Minggu 3",
    status: "ready",
    icon: ClipboardCheck,
  },
  {
    id: "pengeluaran",
    href: "/pengeluaran",
    label: "Pengeluaran Belanja",
    sprint: "Minggu 4",
    status: "ready",
    icon: Wallet,
  },
  {
    id: "laporan",
    href: "/laporan",
    label: "Laporan Arus Kas",
    sprint: "Minggu 4",
    status: "ready",
    icon: FileBarChart2,
  },
];

export interface ShellStaffInfo {
  nama: string;
  role: StaffRole;
  email?: string;
}

export function AppShell({
  children,
  staff,
}: {
  children: ReactNode;
  staff: ShellStaffInfo;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  async function handleLogout() {
    setSigningOut(true);
    try {
      const supabase = createSupabaseBrowserClient();
      await supabase.auth.signOut();
      router.replace("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="min-h-screen bg-cream text-ink lg:grid lg:grid-cols-[292px_1fr]">
      <aside className="no-print flex flex-col justify-between border-b border-rule bg-paper lg:border-r lg:border-b-0">
        <div>
          <div className="flex items-start justify-between gap-3 px-5 py-4 lg:block lg:py-6">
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
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-[6px] border border-ok/30 bg-ok-bg px-2.5 py-1 text-xs font-semibold text-ok lg:mt-3">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Minggu 4 (100%)
            </span>
          </div>

          {/* Informasi Staf Terautentikasi */}
          <div className="border-t border-rule bg-cream/70 px-5 py-3">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 truncate text-xs font-bold text-ink">
                  <UserCheck
                    className="h-3.5 w-3.5 shrink-0 text-ok"
                    aria-hidden="true"
                  />
                  <span className="truncate">{staff.nama}</span>
                </p>
                {staff.email ? (
                  <p className="truncate text-[11px] text-ink-soft">
                    {staff.email}
                  </p>
                ) : null}
              </div>
              <span
                className={`shrink-0 rounded-[4px] px-2 py-0.5 text-[11px] font-bold uppercase ${
                  staff.role === "owner"
                    ? "bg-accent text-paper"
                    : "bg-sand text-ink"
                }`}
              >
                {staff.role}
              </span>
            </div>
          </div>

          {/* Navigasi Desktop */}
          <nav
            aria-label="Navigasi Modul POS"
            className="hidden border-t border-rule px-3 py-4 lg:block"
          >
            <p className="px-2 pb-2 text-[11px] font-bold tracking-wider text-ink-soft uppercase">
              Menu Navigasi
            </p>
            <ul className="space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isCurrent = item.href !== null && pathname === item.href;

                if (item.href) {
                  return (
                    <li key={item.id}>
                      <Link
                        href={item.href}
                        className={`flex min-h-[42px] items-center justify-between gap-2 rounded-[6px] px-3 py-2 text-sm font-medium transition-colors ${
                          isCurrent
                            ? "bg-sand font-bold text-ink"
                            : "text-ink hover:bg-cream"
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <Icon
                            className={`h-4 w-4 shrink-0 ${
                              isCurrent ? "text-accent" : "text-ink-soft"
                            }`}
                            aria-hidden="true"
                          />
                          <span className="truncate">{item.label}</span>
                        </span>
                        <span
                          className={`shrink-0 whitespace-nowrap rounded-[4px] px-1.5 py-0.5 text-[10px] font-bold ${
                            isCurrent
                              ? "bg-accent text-paper"
                              : "bg-ok-bg text-ok"
                          }`}
                        >
                          {item.sprint}
                        </span>
                      </Link>
                    </li>
                  );
                }

                return (
                  <li key={item.id}>
                    <div
                      aria-disabled="true"
                      title={`Dijadwalkan pada ${item.sprint}`}
                      className="flex min-h-[42px] items-center justify-between gap-2 rounded-[6px] px-3 py-2 text-sm text-ink-soft/75"
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span className="truncate">{item.label}</span>
                      </span>
                      <span className="shrink-0 whitespace-nowrap rounded-[4px] bg-cream px-1.5 py-0.5 text-[10px] font-bold text-ink-soft">
                        {item.sprint}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Navigasi Ringkas Mobile/Tablet */}
          <nav
            aria-label="Navigasi Cepat Mobile"
            className="flex items-center gap-1.5 overflow-x-auto border-t border-rule px-4 py-2.5 lg:hidden"
          >
            <Link
              href="/"
              className={`inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-[6px] px-2.5 text-xs font-bold ${
                pathname === "/"
                  ? "bg-accent text-paper"
                  : "border border-rule bg-cream text-ink"
              }`}
            >
              <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
              Ringkasan
            </Link>
            <Link
              href="/menu"
              className={`inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-[6px] px-2.5 text-xs font-bold ${
                pathname === "/menu"
                  ? "bg-accent text-paper"
                  : "border border-rule bg-cream text-ink"
              }`}
            >
              <UtensilsCrossed className="h-3.5 w-3.5" aria-hidden="true" />
              Menu
            </Link>
            <Link
              href="/pos"
              className={`inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-[6px] px-2.5 text-xs font-bold ${
                pathname === "/pos"
                  ? "bg-accent text-paper"
                  : "border border-rule bg-cream text-ink"
              }`}
            >
              <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
              POS
            </Link>
            <Link
              href="/shift"
              className={`inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-[6px] px-2.5 text-xs font-bold ${
                pathname === "/shift"
                  ? "bg-accent text-paper"
                  : "border border-rule bg-cream text-ink"
              }`}
            >
              <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Shift
            </Link>
            <Link
              href="/pengeluaran"
              className={`inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-[6px] px-2.5 text-xs font-bold ${
                pathname === "/pengeluaran"
                  ? "bg-accent text-paper"
                  : "border border-rule bg-cream text-ink"
              }`}
            >
              <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
              Biaya
            </Link>
            <Link
              href="/laporan"
              className={`inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-[6px] px-2.5 text-xs font-bold ${
                pathname === "/laporan"
                  ? "bg-accent text-paper"
                  : "border border-rule bg-cream text-ink"
              }`}
            >
              <FileBarChart2 className="h-3.5 w-3.5" aria-hidden="true" />
              Laporan
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              disabled={signingOut}
              className="ml-auto inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-[6px] border border-rule bg-paper px-2.5 text-xs font-bold text-ink hover:bg-sand disabled:opacity-60"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              {signingOut ? "..." : "Keluar"}
            </button>
          </nav>
        </div>

        <div className="hidden border-t border-rule px-5 py-4 lg:block">
          <button
            type="button"
            onClick={handleLogout}
            disabled={signingOut}
            className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-[6px] border border-rule bg-cream px-3 py-2 text-xs font-bold text-ink transition-colors hover:bg-sand disabled:opacity-60"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            {signingOut ? "Mengakhiri Sesi..." : "Keluar Akun Staf"}
          </button>

          <div className="mt-4 border-t border-rule pt-3 text-xs text-ink-soft">
            <p className="flex items-center gap-1.5 font-semibold text-ink">
              <BookOpen className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              MPSI Kelompok 5 — ITB AD
            </p>
            <p className="mt-1 leading-relaxed">
              Terisolasi penuh dari proyek RPL Katering Pre-Order (120 box).
            </p>
          </div>
        </div>
      </aside>

      <main className="mx-auto w-full max-w-6xl px-4 py-6 pb-20 sm:px-6 lg:px-8 lg:py-8">
        {children}
      </main>
    </div>
  );
}
