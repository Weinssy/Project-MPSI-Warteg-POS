"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarRange,
  FileBarChart2,
  Printer,
  ShieldAlert,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import {
  formatTanggalPendek,
  LABEL_PENGELUARAN_KATEGORI,
  shiftDateISO,
} from "@/lib/expense-validation";
import { formatRupiah } from "@/lib/pos-math";
import { formatWaktuJakarta, labelMetodeBayar } from "@/lib/shift-validation";
import type {
  Pengeluaran,
  RingkasanArusKas,
  StaffRole,
  TransaksiPos,
} from "@/types/pos";

export function CashFlowReport({
  summary,
  transactions,
  expenses,
  staffRole,
  staffNama,
  todayIso,
  monthStartIso,
}: {
  summary: RingkasanArusKas;
  transactions: Pick<
    TransaksiPos,
    | "id"
    | "kode_struk"
    | "jenis_layanan"
    | "metode_bayar"
    | "total_tagihan"
    | "created_at"
  >[];
  expenses: Pick<
    Pengeluaran,
    "id" | "tanggal" | "kategori" | "keterangan" | "nominal"
  >[];
  staffRole: StaffRole;
  staffNama: string;
  todayIso: string;
  monthStartIso: string;
}) {
  const router = useRouter();
  const isOwner = staffRole === "owner";

  const [mulai, setMulai] = useState(summary.tanggal_mulai);
  const [selesai, setSelesai] = useState(summary.tanggal_selesai);

  const tunaiShare =
    summary.total_pemasukan > 0
      ? Math.round((summary.pemasukan_tunai / summary.total_pemasukan) * 100)
      : 0;
  const qrisShare =
    summary.total_pemasukan > 0 ? Math.max(0, 100 - tunaiShare) : 0;

  function navigateRange(nextStart: string, nextEnd: string) {
    setMulai(nextStart);
    setSelesai(nextEnd);
    router.push(`/laporan?mulai=${nextStart}&selesai=${nextEnd}`);
  }

  function handleFilterSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isOwner) return;
    if (mulai > selesai) {
      navigateRange(selesai, mulai);
    } else {
      navigateRange(mulai, selesai);
    }
  }

  const labaPositif = summary.laba_bersih >= 0;

  return (
    <div className="print-report-box space-y-5">
      {/* Header Khusus Cetak PDF (A4) */}
      <div className="hidden border-b-2 border-black pb-3 print:block">
        <p className="text-base font-bold tracking-wide uppercase">
          Warteg Pak Sanam — Laporan Arus Kas &amp; Laba Bersih
        </p>
        <p className="text-xs">
          Jl. BDN 1, Cilandak Barat, Jakarta Selatan · WA 0857-8342-3626
        </p>
        <p className="mt-1 text-xs">
          Periode:{" "}
          <strong>
            {formatTanggalPendek(summary.tanggal_mulai)} s.d.{" "}
            {formatTanggalPendek(summary.tanggal_selesai)}
          </strong>{" "}
          · Dicetak oleh: {staffNama} ({staffRole.toUpperCase()})
        </p>
      </div>

      {/* Header Layar */}
      <section className="no-print rounded-[10px] border border-rule bg-paper p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-rule pb-4">
          <div>
            <span className="inline-block rounded-[4px] bg-ok-bg px-2.5 py-0.5 text-xs font-bold text-ok">
              WBS 5.2–5.3 · Laporan Arus Kas, Laba Bersih &amp; Ekspor PDF
            </span>
            <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-ink">
              Ringkasan Arus Kas Harian &amp; Periodik
            </h2>
            <p className="mt-1 text-sm text-ink-soft">
              Periode aktif:{" "}
              <strong className="text-ink">
                {formatTanggalPendek(summary.tanggal_mulai)}
              </strong>{" "}
              s.d.{" "}
              <strong className="text-ink">
                {formatTanggalPendek(summary.tanggal_selesai)}
              </strong>{" "}
              · Terisolasi penuh dari sistem katering H-1 (120 box).
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[6px] bg-ink px-4 py-2.5 text-sm font-bold text-paper hover:bg-ink/90"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            Cetak / Simpan PDF
          </button>
        </div>

        {/* Filter Tanggal (Owner bebas rentang, Kasir dikunci hari ini) */}
        {isOwner ? (
          <form
            onSubmit={handleFilterSubmit}
            className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between"
          >
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label
                  htmlFor="lap-mulai"
                  className="block text-xs font-bold text-ink"
                >
                  Tanggal Mulai
                </label>
                <input
                  id="lap-mulai"
                  type="date"
                  value={mulai}
                  onChange={(e) => setMulai(e.target.value)}
                  className="mt-1 min-h-[42px] rounded-[6px] border border-edge bg-cream px-3 text-sm text-ink"
                />
              </div>
              <div>
                <label
                  htmlFor="lap-selesai"
                  className="block text-xs font-bold text-ink"
                >
                  Tanggal Selesai
                </label>
                <input
                  id="lap-selesai"
                  type="date"
                  value={selesai}
                  onChange={(e) => setSelesai(e.target.value)}
                  className="mt-1 min-h-[42px] rounded-[6px] border border-edge bg-cream px-3 text-sm text-ink"
                />
              </div>
              <button
                type="submit"
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-[6px] bg-accent px-4 text-xs font-bold text-paper hover:bg-accent-deep"
              >
                <CalendarRange className="h-4 w-4" aria-hidden="true" />
                Terapkan Filter
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => navigateRange(todayIso, todayIso)}
                className="min-h-[38px] rounded-[6px] border border-rule bg-cream px-3 text-xs font-bold text-ink hover:bg-sand"
              >
                Hari Ini
              </button>
              <button
                type="button"
                onClick={() =>
                  navigateRange(shiftDateISO(todayIso, -6), todayIso)
                }
                className="min-h-[38px] rounded-[6px] border border-rule bg-cream px-3 text-xs font-bold text-ink hover:bg-sand"
              >
                7 Hari Terakhir
              </button>
              <button
                type="button"
                onClick={() => navigateRange(monthStartIso, todayIso)}
                className="min-h-[38px] rounded-[6px] border border-rule bg-cream px-3 text-xs font-bold text-ink hover:bg-sand"
              >
                Bulan Ini
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-4 flex items-start gap-2.5 rounded-[8px] border border-rule bg-sand/70 p-3 text-xs leading-relaxed text-ink">
            <ShieldAlert
              className="mt-0.5 h-4 w-4 shrink-0 text-accent"
              aria-hidden="true"
            />
            <p>
              <strong>Ringkasan Hari Ini (Dibatasi RLS):</strong> Akun{" "}
              <em>Kasir</em> hanya dapat melihat ringkasan arus kas hari
              berjalan ({formatTanggalPendek(todayIso)}). Filter rentang tanggal
              dan laporan historis hanya tersedia bagi <em>Owner</em>.
            </p>
          </div>
        )}
      </section>

      {/* Kartu Ringkasan KPI */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-5 print:grid-cols-5 print:gap-2">
        <div className="rounded-[10px] border border-rule bg-paper p-4 print:rounded-none print:border-black/40 print:p-2.5">
          <p className="text-xs font-semibold text-ink-soft">Pemasukan Tunai</p>
          <p className="mt-1 text-lg font-extrabold tabular-nums text-ink print:text-sm">
            {formatRupiah(summary.pemasukan_tunai)}
          </p>
        </div>
        <div className="rounded-[10px] border border-rule bg-paper p-4 print:rounded-none print:border-black/40 print:p-2.5">
          <p className="text-xs font-semibold text-ink-soft">Pemasukan QRIS</p>
          <p className="mt-1 text-lg font-extrabold tabular-nums text-ink print:text-sm">
            {formatRupiah(summary.pemasukan_qris)}
          </p>
        </div>
        <div className="rounded-[10px] border border-rule bg-paper p-4 print:rounded-none print:border-black/40 print:p-2.5">
          <p className="text-xs font-semibold text-ink-soft">Total Pemasukan</p>
          <p className="mt-1 text-lg font-extrabold tabular-nums text-ok print:text-sm print:text-black">
            {formatRupiah(summary.total_pemasukan)}
          </p>
          <p className="text-[11px] text-ink-soft">
            {summary.jumlah_transaksi} transaksi
          </p>
        </div>
        <div className="rounded-[10px] border border-rule bg-paper p-4 print:rounded-none print:border-black/40 print:p-2.5">
          <p className="text-xs font-semibold text-ink-soft">
            Total Pengeluaran
          </p>
          <p className="mt-1 text-lg font-extrabold tabular-nums text-bad print:text-sm print:text-black">
            {formatRupiah(summary.total_pengeluaran)}
          </p>
          <p className="text-[11px] text-ink-soft">
            {expenses.length} catatan
          </p>
        </div>
        <div
          className={`col-span-2 rounded-[10px] border-2 p-4 lg:col-span-1 print:col-span-1 print:rounded-none print:border-black print:p-2.5 ${
            labaPositif
              ? "border-ok/40 bg-ok-bg/40 print:bg-white"
              : "border-bad/40 bg-bad-bg/40 print:bg-white"
          }`}
        >
          <p className="flex items-center gap-1 text-xs font-bold text-ink">
            {labaPositif ? (
              <TrendingUp className="h-3.5 w-3.5 text-ok print:hidden" />
            ) : (
              <TrendingDown className="h-3.5 w-3.5 text-bad print:hidden" />
            )}
            Laba Bersih
          </p>
          <p
            className={`mt-1 text-xl font-extrabold tabular-nums print:text-sm print:text-black ${
              labaPositif ? "text-ok" : "text-bad"
            }`}
          >
            {formatRupiah(summary.laba_bersih)}
          </p>
        </div>
      </section>

      {/* Grafik Proporsi Pemasukan & Pengeluaran */}
      <div className="grid gap-5 lg:grid-cols-2 print:grid-cols-2 print:gap-3">
        <section className="rounded-[10px] border border-rule bg-paper p-5 print:rounded-none print:border-black/40 print:p-3">
          <h3 className="flex items-center gap-2 text-base font-extrabold text-ink print:text-sm">
            <FileBarChart2 className="h-4 w-4 text-accent print:hidden" />
            Komposisi Pemasukan (Tunai vs QRIS)
          </h3>

          {summary.total_pemasukan === 0 ? (
            <p className="py-6 text-sm text-ink-soft">
              Belum ada pemasukan pada periode ini.
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              <div>
                <div className="flex justify-between text-xs font-bold">
                  <span>Tunai ({tunaiShare}%)</span>
                  <span className="tabular-nums">
                    {formatRupiah(summary.pemasukan_tunai)}
                  </span>
                </div>
                <div className="mt-1.5 h-3.5 w-full overflow-hidden rounded-[4px] bg-sand">
                  <div
                    className="h-full rounded-[4px] bg-accent print:bg-black"
                    style={{ width: `${tunaiShare}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs font-bold">
                  <span>QRIS Statis ({qrisShare}%)</span>
                  <span className="tabular-nums">
                    {formatRupiah(summary.pemasukan_qris)}
                  </span>
                </div>
                <div className="mt-1.5 h-3.5 w-full overflow-hidden rounded-[4px] bg-sand">
                  <div
                    className="h-full rounded-[4px] bg-ok print:bg-gray-600"
                    style={{ width: `${qrisShare}%` }}
                  />
                </div>
              </div>
            </div>
          )}
        </section>

        <section className="rounded-[10px] border border-rule bg-paper p-5 print:rounded-none print:border-black/40 print:p-3">
          <h3 className="text-base font-extrabold text-ink print:text-sm">
            Rincian Pengeluaran per Kategori
          </h3>

          {summary.rincian_pengeluaran.length === 0 ? (
            <p className="py-6 text-sm text-ink-soft">
              Belum ada pengeluaran tercatat pada periode ini.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {summary.rincian_pengeluaran.map((row) => {
                const pct =
                  summary.total_pengeluaran > 0
                    ? Math.round((row.total / summary.total_pengeluaran) * 100)
                    : 0;
                return (
                  <li key={row.kategori}>
                    <div className="flex justify-between text-xs font-bold">
                      <span>
                        {LABEL_PENGELUARAN_KATEGORI[row.kategori] ??
                          row.kategori}{" "}
                        ({pct}%)
                      </span>
                      <span className="tabular-nums">
                        {formatRupiah(row.total)}
                      </span>
                    </div>
                    <div className="mt-1 h-2.5 w-full overflow-hidden rounded-[4px] bg-sand">
                      <div
                        className="h-full rounded-[4px] bg-ink print:bg-black"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* Tabel Detail Pengeluaran */}
      <section className="rounded-[10px] border border-rule bg-paper p-5 print:rounded-none print:border-black/40 print:p-3">
        <div className="flex items-center justify-between border-b border-rule pb-2.5">
          <h3 className="text-base font-extrabold text-ink print:text-sm">
            Rincian Pengeluaran Periode
          </h3>
          <span className="text-xs font-bold text-ink-soft">
            {expenses.length} baris
          </span>
        </div>

        {expenses.length === 0 ? (
          <p className="py-6 text-center text-xs text-ink-soft">
            Tidak ada data pengeluaran pada periode ini.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-black/30 font-bold uppercase text-ink-soft print:text-black">
                  <th className="px-2.5 py-2">Tanggal</th>
                  <th className="px-2.5 py-2">Kategori</th>
                  <th className="px-2.5 py-2">Keterangan</th>
                  <th className="px-2.5 py-2 text-right">Nominal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule">
                {expenses.map((item) => (
                  <tr key={item.id}>
                    <td className="px-2.5 py-2 whitespace-nowrap">
                      {formatTanggalPendek(item.tanggal)}
                    </td>
                    <td className="px-2.5 py-2 whitespace-nowrap font-semibold">
                      {LABEL_PENGELUARAN_KATEGORI[item.kategori]}
                    </td>
                    <td className="px-2.5 py-2">{item.keterangan}</td>
                    <td className="px-2.5 py-2 text-right font-bold tabular-nums whitespace-nowrap">
                      {formatRupiah(item.nominal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Tabel Detail Transaksi Penjualan */}
      <section className="rounded-[10px] border border-rule bg-paper p-5 print:rounded-none print:border-black/40 print:p-3">
        <div className="flex items-center justify-between border-b border-rule pb-2.5">
          <h3 className="text-base font-extrabold text-ink print:text-sm">
            Rincian Transaksi Penjualan Periode
          </h3>
          <span className="text-xs font-bold text-ink-soft">
            {transactions.length} baris
          </span>
        </div>

        {transactions.length === 0 ? (
          <p className="py-6 text-center text-xs text-ink-soft">
            Tidak ada transaksi penjualan pada periode ini.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-black/30 font-bold uppercase text-ink-soft print:text-black">
                  <th className="px-2.5 py-2">Kode Struk</th>
                  <th className="px-2.5 py-2">Waktu</th>
                  <th className="px-2.5 py-2">Layanan</th>
                  <th className="px-2.5 py-2">Metode</th>
                  <th className="px-2.5 py-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule">
                {transactions.map((trx) => (
                  <tr key={trx.id}>
                    <td className="px-2.5 py-2 font-mono font-bold">
                      {trx.kode_struk}
                    </td>
                    <td className="px-2.5 py-2 whitespace-nowrap">
                      {formatWaktuJakarta(trx.created_at)}
                    </td>
                    <td className="px-2.5 py-2">
                      {trx.jenis_layanan === "dine_in"
                        ? "Dine-In"
                        : "Take-Away"}
                    </td>
                    <td className="px-2.5 py-2 font-semibold">
                      {labelMetodeBayar(trx.metode_bayar)}
                    </td>
                    <td className="px-2.5 py-2 text-right font-bold tabular-nums whitespace-nowrap">
                      {formatRupiah(trx.total_tagihan)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Blok Tanda Tangan Khusus Cetak PDF */}
      <div className="hidden pt-8 text-xs print:block">
        <div className="flex justify-end">
          <div className="w-56 text-center">
            <p>Jakarta Selatan, {formatTanggalPendek(todayIso)}</p>
            <p className="mt-1 font-bold">Pemilik Warteg Pak Sanam</p>
            <div className="mt-14 border-b border-black" />
            <p className="mt-1">({staffNama})</p>
          </div>
        </div>
      </div>
    </div>
  );
}
