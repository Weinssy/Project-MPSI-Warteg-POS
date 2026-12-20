import Link from "next/link";
import {
  ArrowRight,
  Calculator,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Database,
  FileBarChart2,
  GitBranch,
  Lock,
  Layers,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Week1WireframePreview } from "@/components/Week1WireframePreview";
import { requireAuthenticatedStaff } from "@/lib/auth";

export const dynamic = "force-dynamic";

const ROADMAP_WEEKS = [
  {
    week: "Minggu 1",
    wbs: "WBS 1.0 & 2.0",
    title: "Inisiasi, Arsitektur, DB/RLS & UI Shell",
    status: "Selesai",
    done: true,
    deliverables: [
      "Repo GitHub Public + 4 Milestones & 12 Issues WBS",
      "Proyek Supabase POS terisolasi (6 tabel + RLS + 5 RPC + 12 seed menu)",
      "Purwarupa layar Fast POS responsif + Unit test kalkulasi",
      "Dokumen Roadmap, Arsitektur, Change Log & Laporan Minggu 1 (.docx)",
    ],
  },
  {
    week: "Minggu 2",
    wbs: "WBS 3.0",
    title: "Autentikasi Owner/Kasir & Master Menu",
    status: "Selesai",
    done: true,
    deliverables: [
      "Halaman /login Supabase Auth + Middleware proteksi rute",
      "Pemisahan hak akses Owner vs Kasir sesuai kebijakan RLS",
      "CRUD Master Menu + tombol cepat status Tersedia / Habis (/menu)",
      "Deploy preview Vercel + Laporan Minggu 2 (.docx)",
    ],
  },
  {
    week: "Minggu 3",
    wbs: "WBS 4.0",
    title: "Fast POS Live, Cetak Struk & Shift Closing",
    status: "Selesai",
    done: true,
    deliverables: [
      "Transaksi POS live via RPC atomik anti-klik ganda (/pos)",
      "Cetak struk transaksi berbasis CSS @media print",
      "Modul Buka Shift (kas awal) & Tutup Kasir (deteksi selisih fisik) (/shift)",
      "Laporan Minggu 3 (.docx)",
    ],
  },
  {
    week: "Minggu 4",
    wbs: "WBS 5.0 & 6.0",
    title: "Pengeluaran, Arus Kas PDF, QA & Serah Terima",
    status: "Selesai",
    done: true,
    deliverables: [
      "Modul Pengeluaran belanja harian 5 kategori (/pengeluaran)",
      "Dasbor Laporan Arus Kas & Laba Bersih + cetak PDF (/laporan)",
      "Uji Black-Box, Audit Keamanan RLS lintas peran & panduan UAT Mitra",
      "User Manual 1 halaman + Laporan Final Minggu 4 (.docx)",
    ],
  },
];

export default async function HomePage() {
  const staff = await requireAuthenticatedStaff();

  return (
    <AppShell
      staff={{
        nama: staff.profile.nama,
        role: staff.profile.role,
        email: staff.email,
      }}
    >
      <div id="beranda" className="space-y-6">
        <header className="rounded-[10px] border border-rule bg-paper p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-ink-soft">
                <span className="rounded-[4px] bg-sand px-2 py-0.5 text-ink">
                  MPSI Kelompok 5
                </span>
                <span>·</span>
                <span>Dosen: Fahrul Razi, S.Kom., M.Kom.</span>
                <span>·</span>
                <span>Proyek Selesai (Minggu 4 / 4 — 100%)</span>
              </div>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
                Selamat Datang, {staff.profile.nama}
              </h2>
              <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-soft">
                Sesi terautentikasi sebagai{" "}
                <strong className="text-ink uppercase">
                  {staff.profile.role}
                </strong>
                . Seluruh modul inti (<strong className="text-ink">Master Menu</strong>,{" "}
                <strong className="text-ink">Fast POS</strong>,{" "}
                <strong className="text-ink">Tutup Kasir</strong>,{" "}
                <strong className="text-ink">Pengeluaran</strong>, dan{" "}
                <strong className="text-ink">Laporan Arus Kas PDF</strong>) sudah
                aktif 100%.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                href="/pos"
                className="inline-flex min-h-[46px] items-center gap-2 rounded-[6px] bg-accent px-4 py-2.5 text-sm font-bold text-paper transition-colors hover:bg-accent-deep"
              >
                <Calculator className="h-4 w-4" aria-hidden="true" />
                Buka Fast POS
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/laporan"
                className="inline-flex min-h-[46px] items-center gap-2 rounded-[6px] border border-rule bg-cream px-4 py-2.5 text-sm font-bold text-ink transition-colors hover:bg-sand"
              >
                <FileBarChart2 className="h-4 w-4" aria-hidden="true" />
                Laporan Arus Kas
              </Link>
              <Link
                href="/shift"
                className="inline-flex min-h-[46px] items-center gap-2 rounded-[6px] border border-rule bg-cream px-4 py-2.5 text-sm font-bold text-ink transition-colors hover:bg-sand"
              >
                <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                Shift Kasir
              </Link>
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-[8px] border border-rule bg-cream p-3.5">
              <div className="flex items-center gap-2 text-xs font-bold text-ink-soft">
                <Database className="h-4 w-4 text-accent" aria-hidden="true" />
                Skema PostgreSQL
              </div>
              <p className="mt-1.5 text-lg font-extrabold text-ink">
                6 Tabel + 5 RPC
              </p>
              <p className="text-xs text-ink-soft">
                Supabase ap-southeast-1
              </p>
            </div>
            <div className="rounded-[8px] border border-rule bg-cream p-3.5">
              <div className="flex items-center gap-2 text-xs font-bold text-ink-soft">
                <Lock className="h-4 w-4 text-ok" aria-hidden="true" />
                Proteksi Akses
              </div>
              <p className="mt-1.5 text-lg font-extrabold text-ink">
                Auth + RLS Aktif
              </p>
              <p className="text-xs text-ink-soft">
                Rute tertutup &amp; isolasi peran
              </p>
            </div>
            <div className="rounded-[8px] border border-rule bg-cream p-3.5">
              <div className="flex items-center gap-2 text-xs font-bold text-ink-soft">
                <Layers className="h-4 w-4 text-accent" aria-hidden="true" />
                Modul Aktif
              </div>
              <p className="mt-1.5 text-base font-extrabold text-ink">
                5 Modul Lengkap
              </p>
              <p className="text-xs text-ink-soft">
                /menu, /pos, /shift, /pengeluaran, /laporan
              </p>
            </div>
            <div className="rounded-[8px] border border-rule bg-cream p-3.5">
              <div className="flex items-center gap-2 text-xs font-bold text-ink-soft">
                <GitBranch className="h-4 w-4 text-ink" aria-hidden="true" />
                Progres Roadmap
              </div>
              <p className="mt-1.5 text-lg font-extrabold text-ink">
                Minggu 4 / 4
              </p>
              <p className="text-xs text-ink-soft">
                100% selesai (WBS 1.0–6.0)
              </p>
            </div>
          </div>
        </header>

        <section
          aria-labelledby="roadmap-heading"
          className="rounded-[10px] border border-rule bg-paper p-5 sm:p-6"
        >
          <div className="border-b border-rule pb-4">
            <h2
              id="roadmap-heading"
              className="text-xl font-extrabold tracking-tight text-ink"
            >
              Roadmap Progres Mingguan (Pemetaan WBS 1.0–6.0)
            </h2>
            <p className="mt-1 text-sm text-ink-soft">
              Setiap minggu menghasilkan pembaruan kode terukur di GitHub
              beserta dokumen laporan progres akademik (<code>.docx</code>)
              untuk dosen.
            </p>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {ROADMAP_WEEKS.map((item) => (
              <article
                key={item.week}
                className={`rounded-[10px] border p-4 ${
                  item.done
                    ? "border-ok/40 bg-ok-bg/30"
                    : "border-rule bg-cream"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold tracking-wider text-accent uppercase">
                    {item.week} · {item.wbs}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-[4px] px-2 py-0.5 text-xs font-bold ${
                      item.done
                        ? "bg-ok-bg text-ok"
                        : "bg-sand text-ink-soft"
                    }`}
                  >
                    {item.done ? (
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {item.status}
                  </span>
                </div>
                <h3 className="mt-1.5 text-base font-bold text-ink">
                  {item.title}
                </h3>
                <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-ink-soft">
                  {item.deliverables.map((deliv) => (
                    <li key={deliv} className="flex gap-2">
                      <span className="font-bold text-accent">•</span>
                      <span>{deliv}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>

        <Week1WireframePreview />
      </div>
    </AppShell>
  );
}
