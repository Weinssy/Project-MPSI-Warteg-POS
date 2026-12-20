"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Calculator,
  CheckCircle2,
  ClipboardCheck,
  Lock,
  Printer,
  RotateCcw,
  Wallet,
  X,
} from "lucide-react";
import { formatRupiah, hitungRekonsiliasiShift } from "@/lib/pos-math";
import {
  formatWaktuJakarta,
  validateBukaShiftInput,
  validateTutupShiftInput,
} from "@/lib/shift-validation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type {
  ShiftKasirSummary,
  StaffRole,
  TutupShiftResult,
} from "@/types/pos";

function mapShiftError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("terbuka")) {
    return "Masih ada shift kasir terbuka. Tutup shift sebelumnya terlebih dahulu.";
  }
  if (lower.includes("sudah ditutup")) {
    return "Shift ini sudah ditutup sebelumnya.";
  }
  if (lower.includes("akses ditolak") || lower.includes("izin")) {
    return "Anda tidak memiliki izin menjalankan tindakan ini pada shift tersebut.";
  }
  return message || "Operasi shift gagal. Periksa koneksi lalu coba lagi.";
}

interface ActiveShiftMetrics {
  jumlahTransaksi: number;
  tunaiLive: number;
  qrisLive: number;
}

export function ShiftManager({
  initialActiveShift,
  initialActiveMetrics,
  initialClosedShifts,
  staffRole,
  staffNama,
}: {
  initialActiveShift: ShiftKasirSummary | null;
  initialActiveMetrics: ActiveShiftMetrics;
  initialClosedShifts: ShiftKasirSummary[];
  staffRole: StaffRole;
  staffNama: string;
}) {
  const router = useRouter();
  const isOwner = staffRole === "owner";

  const [activeShift, setActiveShift] = useState<ShiftKasirSummary | null>(
    initialActiveShift
  );
  const [activeMetrics, setActiveMetrics] = useState<ActiveShiftMetrics>(
    initialActiveMetrics
  );
  const [closedShifts, setClosedShifts] =
    useState<ShiftKasirSummary[]>(initialClosedShifts);

  // Buka Shift form
  const [kasAwalInput, setKasAwalInput] = useState("200000");
  const [catatanBuka, setCatatanBuka] = useState("");
  const [opening, setOpening] = useState(false);

  // Tutup Shift form
  const [kasFisikInput, setKasFisikInput] = useState("");
  const [catatanTutup, setCatatanTutup] = useState("");
  const [confirmCloseOpen, setConfirmCloseOpen] = useState(false);
  const [closing, setClosing] = useState(false);

  // Rekap Shift yang baru ditutup atau dipilih untuk dicetak
  const [printedSummary, setPrintedSummary] = useState<{
    result: TutupShiftResult;
    kasirNama: string;
    waktuBuka: string;
    waktuTutup: string;
    catatan: string | null;
  } | null>(null);

  const [feedback, setFeedback] = useState<{
    type: "ok" | "error";
    text: string;
  } | null>(null);

  const liveKasFisik = useMemo(() => {
    const cleaned = kasFisikInput.replace(/[^\d]/g, "");
    if (!cleaned) return null;
    return Number(cleaned);
  }, [kasFisikInput]);

  const previewRekon = useMemo(() => {
    if (!activeShift || liveKasFisik === null) return null;
    return hitungRekonsiliasiShift({
      kasAwal: activeShift.kas_awal,
      totalTunaiSistem: activeMetrics.tunaiLive,
      totalQrisSistem: activeMetrics.qrisLive,
      kasFisikAkhir: liveKasFisik,
    });
  }, [activeShift, activeMetrics, liveKasFisik]);

  const ekspektasiKasAktif = activeShift
    ? activeShift.kas_awal + activeMetrics.tunaiLive
    : 0;
  const totalOmzetAktif = activeMetrics.tunaiLive + activeMetrics.qrisLive;

  async function handleBukaShift(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);

    const validated = validateBukaShiftInput({
      kasAwalRaw: kasAwalInput,
      catatan: catatanBuka,
    });

    if (!validated.ok) {
      setFeedback({ type: "error", text: validated.error });
      return;
    }

    setOpening(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { data, error } = await supabase.rpc("buka_shift_kasir", {
        p_kas_awal: validated.data.kasAwal,
        p_catatan: validated.data.catatan,
      });

      if (error || !data) {
        setFeedback({
          type: "error",
          text: mapShiftError(error?.message ?? ""),
        });
        return;
      }

      const newShift = {
        ...(data as ShiftKasirSummary),
        kasir_nama: staffNama,
      };
      setActiveShift(newShift);
      setActiveMetrics({ jumlahTransaksi: 0, tunaiLive: 0, qrisLive: 0 });
      setKasFisikInput(String(newShift.kas_awal));
      setCatatanTutup("");
      setPrintedSummary(null);
      setFeedback({
        type: "ok",
        text: `Shift #${newShift.id} dibuka dengan modal kas awal ${formatRupiah(newShift.kas_awal)}.`,
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        text: "Kendala koneksi saat membuka shift. Silakan coba lagi.",
      });
    } finally {
      setOpening(false);
    }
  }

  function handlePrepareClose(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);
    const validated = validateTutupShiftInput({
      kasFisikRaw: kasFisikInput,
      catatan: catatanTutup,
    });
    if (!validated.ok) {
      setFeedback({ type: "error", text: validated.error });
      return;
    }
    setConfirmCloseOpen(true);
  }

  async function handleConfirmTutupShift() {
    if (!activeShift) return;
    const validated = validateTutupShiftInput({
      kasFisikRaw: kasFisikInput,
      catatan: catatanTutup,
    });
    if (!validated.ok) {
      setFeedback({ type: "error", text: validated.error });
      setConfirmCloseOpen(false);
      return;
    }

    setClosing(true);
    setFeedback(null);
    try {
      const supabase = createSupabaseBrowserClient();
      const { data, error } = await supabase.rpc("tutup_shift_kasir", {
        p_shift_id: activeShift.id,
        p_kas_fisik_akhir: validated.data.kasFisikAkhir,
        p_catatan: validated.data.catatan,
      });

      if (error || !data) {
        setFeedback({
          type: "error",
          text: mapShiftError(error?.message ?? ""),
        });
        return;
      }

      const result = data as TutupShiftResult;
      const nowIso = new Date().toISOString();
      const closedRecord: ShiftKasirSummary = {
        ...activeShift,
        waktu_tutup: nowIso,
        total_tunai_sistem: result.total_tunai_sistem,
        total_qris_sistem: result.total_qris_sistem,
        kas_fisik_akhir: result.kas_fisik_akhir,
        selisih_kas: result.selisih_kas,
        catatan: validated.data.catatan ?? activeShift.catatan,
        status: "tertutup",
        kasir_nama: activeShift.kasir_nama ?? staffNama,
      };

      setPrintedSummary({
        result,
        kasirNama: closedRecord.kasir_nama ?? staffNama,
        waktuBuka: closedRecord.waktu_buka,
        waktuTutup: nowIso,
        catatan: closedRecord.catatan,
      });
      setClosedShifts((prev) => [closedRecord, ...prev]);
      setActiveShift(null);
      setActiveMetrics({ jumlahTransaksi: 0, tunaiLive: 0, qrisLive: 0 });
      setConfirmCloseOpen(false);
      setKasFisikInput("");
      setCatatanTutup("");
      setFeedback({
        type: "ok",
        text: `Shift #${result.shift_id} berhasil ditutup dan dikunci. Selisih kas: ${formatRupiah(result.selisih_kas)}.`,
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        text: "Gagal terhubung saat menutup shift. Periksa koneksi lalu ulangi.",
      });
    } finally {
      setClosing(false);
    }
  }

  function handleInspectClosed(shift: ShiftKasirSummary) {
    const kasFisik = shift.kas_fisik_akhir ?? 0;
    const ekspektasi = shift.kas_awal + shift.total_tunai_sistem;
    setPrintedSummary({
      result: {
        shift_id: shift.id,
        jumlah_transaksi: -1,
        kas_awal: shift.kas_awal,
        total_tunai_sistem: shift.total_tunai_sistem,
        total_qris_sistem: shift.total_qris_sistem,
        total_omzet: shift.total_tunai_sistem + shift.total_qris_sistem,
        ekspektasi_kas_laci: ekspektasi,
        kas_fisik_akhir: kasFisik,
        selisih_kas: shift.selisih_kas ?? kasFisik - ekspektasi,
        status: shift.status,
      },
      kasirNama: shift.kasir_nama ?? staffNama,
      waktuBuka: shift.waktu_buka,
      waktuTutup: shift.waktu_tutup ?? shift.waktu_buka,
      catatan: shift.catatan,
    });
  }

  return (
    <div className="space-y-5">
      {/* Header Halaman */}
      <section className="no-print rounded-[10px] border border-rule bg-paper p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-block rounded-[4px] bg-ok-bg px-2.5 py-0.5 text-xs font-bold text-ok">
              WBS 4.3 · Buka Shift &amp; Tutup Kasir (Shift Closing)
            </span>
            <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-ink">
              Manajemen Shift &amp; Rekonsiliasi Kas
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-ink-soft">
              Pisahkan penerimaan <strong className="text-ink">Tunai</strong>{" "}
              dan <strong className="text-ink">QRIS</strong> secara otomatis.
              Saat tutup kasir, sistem menghitung ulang total transaksi dan
              mengunci selisih uang fisik laci secara atomik.
            </p>
          </div>
          <Link
            href="/pos"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[6px] bg-accent px-4 py-2.5 text-sm font-bold text-paper transition-colors hover:bg-accent-deep"
          >
            <Calculator className="h-4 w-4" aria-hidden="true" />
            Buka Fast POS
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* Notifikasi */}
      {feedback ? (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`no-print flex items-center justify-between gap-3 rounded-[8px] border px-4 py-3 text-sm font-medium ${
            feedback.type === "ok"
              ? "border-ok/30 bg-ok-bg text-ok"
              : "border-bad/30 bg-bad-bg text-bad"
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            aria-label="Tutup pesan"
            onClick={() => setFeedback(null)}
            className="rounded-[4px] p-1 hover:bg-black/5"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {/* Rekap Tutup Shift (Siap Cetak) */}
      {printedSummary ? (
        <section
          aria-labelledby="rekap-shift-title"
          className="print-shift-box rounded-[10px] border-2 border-ink bg-paper p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-rule pb-4">
            <div>
              <p className="text-xs font-bold tracking-wider text-accent uppercase">
                Warteg Pak Sanam · Rekap Tutup Kasir
              </p>
              <h3
                id="rekap-shift-title"
                className="mt-1 text-xl font-extrabold text-ink"
              >
                Berita Acara Shift #{printedSummary.result.shift_id}
              </h3>
              <p className="mt-0.5 text-xs text-ink-soft">
                Kasir: <strong className="text-ink">{printedSummary.kasirNama}</strong>{" "}
                · Buka: {formatWaktuJakarta(printedSummary.waktuBuka)} · Tutup:{" "}
                {formatWaktuJakarta(printedSummary.waktuTutup)}
              </p>
            </div>
            <div className="no-print flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-[6px] bg-ink px-4 text-xs font-bold text-paper hover:bg-ink/90"
              >
                <Printer className="h-4 w-4" aria-hidden="true" />
                Cetak Rekap Shift
              </button>
              <button
                type="button"
                onClick={() => setPrintedSummary(null)}
                className="inline-flex min-h-[42px] items-center gap-1 rounded-[6px] border border-rule bg-cream px-3 text-xs font-bold text-ink hover:bg-sand"
              >
                Tutup
              </button>
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-[8px] border border-rule bg-cream p-3">
              <p className="text-xs text-ink-soft">Modal Kas Awal</p>
              <p className="mt-1 text-lg font-extrabold tabular-nums text-ink">
                {formatRupiah(printedSummary.result.kas_awal)}
              </p>
            </div>
            <div className="rounded-[8px] border border-rule bg-cream p-3">
              <p className="text-xs text-ink-soft">Penjualan Tunai</p>
              <p className="mt-1 text-lg font-extrabold tabular-nums text-ink">
                {formatRupiah(printedSummary.result.total_tunai_sistem)}
              </p>
            </div>
            <div className="rounded-[8px] border border-rule bg-cream p-3">
              <p className="text-xs text-ink-soft">Penjualan QRIS</p>
              <p className="mt-1 text-lg font-extrabold tabular-nums text-ink">
                {formatRupiah(printedSummary.result.total_qris_sistem)}
              </p>
            </div>
            <div className="rounded-[8px] border border-rule bg-cream p-3">
              <p className="text-xs text-ink-soft">Total Omzet Shift</p>
              <p className="mt-1 text-lg font-extrabold tabular-nums text-accent">
                {formatRupiah(printedSummary.result.total_omzet)}
              </p>
            </div>
          </div>

          <div className="nota-rule mt-4 grid gap-3 pt-4 sm:grid-cols-3">
            <div>
              <p className="text-xs text-ink-soft">
                Ekspektasi Kas Laci (Modal + Tunai)
              </p>
              <p className="mt-0.5 text-lg font-extrabold tabular-nums text-ink">
                {formatRupiah(printedSummary.result.ekspektasi_kas_laci)}
              </p>
            </div>
            <div>
              <p className="text-xs text-ink-soft">Kas Fisik Akhir (Diinput)</p>
              <p className="mt-0.5 text-lg font-extrabold tabular-nums text-ink">
                {formatRupiah(printedSummary.result.kas_fisik_akhir)}
              </p>
            </div>
            <div>
              <p className="text-xs text-ink-soft">Selisih Kas Fisik</p>
              <p
                className={`mt-0.5 text-lg font-extrabold tabular-nums ${
                  printedSummary.result.selisih_kas === 0
                    ? "text-ok"
                    : printedSummary.result.selisih_kas > 0
                      ? "text-warn"
                      : "text-bad"
                }`}
              >
                {printedSummary.result.selisih_kas > 0 ? "+" : ""}
                {formatRupiah(printedSummary.result.selisih_kas)}{" "}
                <span className="text-xs font-bold uppercase">
                  (
                  {printedSummary.result.selisih_kas === 0
                    ? "Pas"
                    : printedSummary.result.selisih_kas > 0
                      ? "Lebih"
                      : "Kurang"}
                  )
                </span>
              </p>
            </div>
          </div>

          {printedSummary.catatan ? (
            <p className="mt-3 rounded-[6px] border border-rule bg-cream px-3 py-2 text-xs text-ink-soft">
              Catatan: <span className="text-ink">{printedSummary.catatan}</span>
            </p>
          ) : null}
          {printedSummary.result.jumlah_transaksi >= 0 ? (
            <p className="mt-2 text-xs text-ink-soft">
              Total transaksi terverifikasi pada shift ini:{" "}
              <strong className="text-ink">
                {printedSummary.result.jumlah_transaksi} transaksi
              </strong>
              .
            </p>
          ) : null}
        </section>
      ) : null}

      {/* Panel Shift Aktif atau Form Buka Shift */}
      {!activeShift ? (
        <section className="no-print rounded-[10px] border border-rule bg-paper p-5 sm:p-6">
          <div className="flex items-start gap-3 border-b border-rule pb-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] bg-sand text-accent">
              <Wallet className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold text-ink">
                Buka Shift Kasir Baru
              </h3>
              <p className="mt-0.5 text-sm text-ink-soft">
                Belum ada shift terbuka untuk akun{" "}
                <strong className="text-ink">{staffNama}</strong>. Masukkan
                modal uang kembalian awal di laci kasir sebelum mencatat
                transaksi Fast POS.
              </p>
            </div>
          </div>

          <form onSubmit={handleBukaShift} className="mt-5 max-w-xl space-y-4">
            <div>
              <label
                htmlFor="kas-awal-input"
                className="block text-sm font-bold text-ink"
              >
                Modal Kas Awal di Laci (Rp)
              </label>
              <input
                id="kas-awal-input"
                type="number"
                min={0}
                step={1000}
                required
                value={kasAwalInput}
                onChange={(e) => setKasAwalInput(e.target.value)}
                className="mt-1.5 min-h-[48px] w-full rounded-[6px] border border-edge bg-paper px-3.5 text-lg font-extrabold tabular-nums text-ink"
              />
              <div className="mt-2 flex flex-wrap gap-2">
                {[0, 100000, 200000, 300000, 500000].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setKasAwalInput(String(val))}
                    className="min-h-[38px] rounded-[6px] border border-rule bg-cream px-3 text-xs font-bold text-ink hover:bg-sand"
                  >
                    {formatRupiah(val)}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="catatan-buka-input"
                className="block text-sm font-bold text-ink"
              >
                Catatan Pembukaan (Opsional)
              </label>
              <input
                id="catatan-buka-input"
                type="text"
                maxLength={200}
                placeholder="Contoh: Shift pagi 09.00 WIB, uang pecahan kecil lengkap"
                value={catatanBuka}
                onChange={(e) => setCatatanBuka(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-[6px] border border-edge bg-paper px-3.5 text-sm text-ink"
              />
            </div>

            <button
              type="submit"
              disabled={opening}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[6px] bg-accent px-5 py-3 text-sm font-bold text-paper transition-colors hover:bg-accent-deep disabled:opacity-60"
            >
              <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
              {opening ? "Membuka Shift..." : "Buka Shift Sekarang"}
            </button>
          </form>
        </section>
      ) : (
        <div className="no-print grid gap-5 lg:grid-cols-[1.15fr_1fr]">
          {/* Ringkasan Shift Berjalan */}
          <section className="rounded-[10px] border border-ok/40 bg-paper p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-rule pb-4">
              <div>
                <span className="inline-flex items-center gap-1 rounded-[4px] bg-ok-bg px-2.5 py-0.5 text-xs font-bold text-ok">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Shift #{activeShift.id} Sedang Terbuka
                </span>
                <h3 className="mt-1.5 text-xl font-extrabold text-ink">
                  Rekap Berjalan — {activeShift.kasir_nama ?? staffNama}
                </h3>
                <p className="mt-0.5 text-xs text-ink-soft">
                  Dibuka pada {formatWaktuJakarta(activeShift.waktu_buka)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => router.refresh()}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[6px] border border-rule bg-cream px-3 text-xs font-bold text-ink hover:bg-sand"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Segarkan
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-[8px] border border-rule bg-cream p-3.5">
                <p className="text-xs font-semibold text-ink-soft">
                  Modal Kas Awal
                </p>
                <p className="mt-1 text-xl font-extrabold tabular-nums text-ink">
                  {formatRupiah(activeShift.kas_awal)}
                </p>
              </div>
              <div className="rounded-[8px] border border-rule bg-cream p-3.5">
                <p className="text-xs font-semibold text-ink-soft">
                  Jumlah Transaksi
                </p>
                <p className="mt-1 text-xl font-extrabold tabular-nums text-ink">
                  {activeMetrics.jumlahTransaksi}
                </p>
              </div>
              <div className="rounded-[8px] border border-rule bg-cream p-3.5">
                <p className="text-xs font-semibold text-ink-soft">
                  Penjualan Tunai
                </p>
                <p className="mt-1 text-xl font-extrabold tabular-nums text-ink">
                  {formatRupiah(activeMetrics.tunaiLive)}
                </p>
              </div>
              <div className="rounded-[8px] border border-rule bg-cream p-3.5">
                <p className="text-xs font-semibold text-ink-soft">
                  Penjualan QRIS Statis
                </p>
                <p className="mt-1 text-xl font-extrabold tabular-nums text-ink">
                  {formatRupiah(activeMetrics.qrisLive)}
                </p>
              </div>
            </div>

            <div className="mt-4 rounded-[8px] border border-accent/30 bg-sand/50 p-4">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-bold text-ink-soft">
                  Total Omzet Shift (Tunai + QRIS)
                </span>
                <span className="text-lg font-extrabold tabular-nums text-accent">
                  {formatRupiah(totalOmzetAktif)}
                </span>
              </div>
              <div className="nota-rule mt-3 flex items-baseline justify-between gap-2 pt-3">
                <span className="text-xs font-bold text-ink">
                  Ekspektasi Uang Tunai di Laci
                </span>
                <span className="text-2xl font-extrabold tabular-nums text-ink">
                  {formatRupiah(ekspektasiKasAktif)}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-ink-soft">
                Rumus: Modal Kas Awal ({formatRupiah(activeShift.kas_awal)}) +
                Penjualan Tunai ({formatRupiah(activeMetrics.tunaiLive)}).
                Transaksi QRIS masuk ke saldo rekening/merchant, bukan laci
                tunai.
              </p>
            </div>
          </section>

          {/* Form Tutup Kasir / Shift Closing */}
          <section className="rounded-[10px] border border-rule bg-paper p-5 sm:p-6">
            <div className="border-b border-rule pb-4">
              <h3 className="flex items-center gap-2 text-lg font-extrabold text-ink">
                <Lock className="h-4 w-4 text-accent" aria-hidden="true" />
                Tutup Kasir (Shift Closing)
              </h3>
              <p className="mt-1 text-xs text-ink-soft">
                Hitung seluruh uang tunai fisik di laci (termasuk modal awal),
                lalu masukkan angkanya di bawah ini.
              </p>
            </div>

            <form onSubmit={handlePrepareClose} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="kas-fisik-input"
                  className="block text-sm font-bold text-ink"
                >
                  Kas Fisik Akhir di Laci (Rp)
                </label>
                <input
                  id="kas-fisik-input"
                  type="number"
                  min={0}
                  step={1000}
                  required
                  placeholder={`Ekspektasi: ${ekspektasiKasAktif}`}
                  value={kasFisikInput}
                  onChange={(e) => {
                    setKasFisikInput(e.target.value);
                    setConfirmCloseOpen(false);
                  }}
                  className="mt-1.5 min-h-[48px] w-full rounded-[6px] border border-edge bg-paper px-3.5 text-lg font-extrabold tabular-nums text-ink"
                />
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setKasFisikInput(String(ekspektasiKasAktif));
                      setConfirmCloseOpen(false);
                    }}
                    className="min-h-[36px] rounded-[6px] border border-ok/40 bg-ok-bg px-3 text-xs font-bold text-ok hover:bg-ok/15"
                  >
                    Sesuai Ekspektasi ({formatRupiah(ekspektasiKasAktif)})
                  </button>
                </div>
              </div>

              {/* Pratinjau Selisih Otomatis */}
              {previewRekon ? (
                <div
                  className={`rounded-[8px] border p-3.5 text-sm ${
                    previewRekon.statusSelisih === "pas"
                      ? "border-ok/30 bg-ok-bg text-ok"
                      : previewRekon.statusSelisih === "lebih"
                        ? "border-warn/30 bg-warn-bg text-warn"
                        : "border-bad/30 bg-bad-bg text-bad"
                  }`}
                >
                  <div className="flex items-center justify-between font-extrabold tabular-nums">
                    <span>
                      Pratinjau Selisih ({previewRekon.statusSelisih.toUpperCase()})
                    </span>
                    <span>
                      {previewRekon.selisihKas > 0 ? "+" : ""}
                      {formatRupiah(previewRekon.selisihKas)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs opacity-90">
                    {previewRekon.statusSelisih === "pas"
                      ? "Uang fisik di laci cocok persis dengan perhitungan sistem."
                      : previewRekon.statusSelisih === "lebih"
                        ? "Uang fisik lebih besar dari ekspektasi sistem. Catat penyebabnya."
                        : "Uang fisik kurang dari ekspektasi sistem. Mohon periksa ulang atau catat alasannya."}
                  </p>
                </div>
              ) : null}

              <div>
                <label
                  htmlFor="catatan-tutup-input"
                  className="block text-sm font-bold text-ink"
                >
                  Catatan Penutupan Shift (Opsional)
                </label>
                <textarea
                  id="catatan-tutup-input"
                  rows={2}
                  maxLength={200}
                  placeholder="Misalnya: keterangan jika ada selisih kas atau serah terima ke pemilik"
                  value={catatanTutup}
                  onChange={(e) => setCatatanTutup(e.target.value)}
                  className="mt-1.5 w-full rounded-[6px] border border-edge bg-paper px-3.5 py-2.5 text-sm text-ink"
                />
              </div>

              {!confirmCloseOpen ? (
                <button
                  type="submit"
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[6px] bg-ink px-4 py-3 text-sm font-bold text-paper transition-colors hover:bg-ink/90"
                >
                  <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                  Lanjut Tutup Kasir
                </button>
              ) : (
                <div className="space-y-3 rounded-[8px] border-2 border-bad bg-bad-bg/40 p-3.5">
                  <p className="flex items-start gap-2 text-xs font-semibold text-bad">
                    <AlertTriangle
                      className="mt-0.5 h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                    Setelah dikunci, shift #{activeShift.id} tidak dapat
                    menerima transaksi baru lagi. Pastikan nominal kas fisik{" "}
                    <strong>{formatRupiah(liveKasFisik ?? 0)}</strong> sudah
                    benar.
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={closing}
                      onClick={() => setConfirmCloseOpen(false)}
                      className="min-h-[44px] flex-1 rounded-[6px] border border-rule bg-paper px-3 text-xs font-bold text-ink"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      disabled={closing}
                      onClick={handleConfirmTutupShift}
                      className="min-h-[44px] flex-1 rounded-[6px] bg-bad px-3 text-xs font-bold text-paper hover:bg-bad/90 disabled:opacity-60"
                    >
                      {closing ? "Mengunci Shift..." : "Konfirmasi & Kunci"}
                    </button>
                  </div>
                </div>
              )}
            </form>
          </section>
        </div>
      )}

      {/* Riwayat Shift Tertutup */}
      <section className="no-print rounded-[10px] border border-rule bg-paper p-5 sm:p-6">
        <div className="border-b border-rule pb-3">
          <h3 className="text-lg font-extrabold text-ink">
            Riwayat Shift Tertutup
          </h3>
          <p className="mt-0.5 text-xs text-ink-soft">
            {isOwner
              ? "Menampilkan seluruh riwayat shift kasir lintas staf (hak akses Owner)."
              : "Menampilkan riwayat shift yang pernah Anda tutup (dibatasi kebijakan RLS)."}
          </p>
        </div>

        {closedShifts.length === 0 ? (
          <p className="py-10 text-center text-sm text-ink-soft">
            Belum ada riwayat shift yang ditutup.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[740px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-ink/20 text-xs font-bold tracking-wide text-ink-soft uppercase">
                  <th className="px-3 py-2.5">Shift</th>
                  {isOwner ? <th className="px-3 py-2.5">Kasir</th> : null}
                  <th className="px-3 py-2.5 text-right">Kas Awal</th>
                  <th className="px-3 py-2.5 text-right">Tunai</th>
                  <th className="px-3 py-2.5 text-right">QRIS</th>
                  <th className="px-3 py-2.5 text-right">Kas Fisik</th>
                  <th className="px-3 py-2.5 text-right">Selisih</th>
                  <th className="px-3 py-2.5 text-center">Rekap</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule">
                {closedShifts.map((s) => {
                  const selisih = s.selisih_kas ?? 0;
                  return (
                    <tr key={s.id} className="hover:bg-cream/60">
                      <td className="px-3 py-3">
                        <p className="font-bold text-ink">#{s.id}</p>
                        <p className="text-[11px] text-ink-soft">
                          {formatWaktuJakarta(s.waktu_tutup ?? s.waktu_buka)}
                        </p>
                      </td>
                      {isOwner ? (
                        <td className="px-3 py-3 text-xs font-medium text-ink">
                          {s.kasir_nama ?? "Staf"}
                        </td>
                      ) : null}
                      <td className="px-3 py-3 text-right tabular-nums text-ink">
                        {formatRupiah(s.kas_awal)}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums text-ink">
                        {formatRupiah(s.total_tunai_sistem)}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums text-ink">
                        {formatRupiah(s.total_qris_sistem)}
                      </td>
                      <td className="px-3 py-3 text-right font-semibold tabular-nums text-ink">
                        {formatRupiah(s.kas_fisik_akhir ?? 0)}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">
                        <span
                          className={`inline-block rounded-[4px] px-2 py-0.5 text-xs font-bold ${
                            selisih === 0
                              ? "bg-ok-bg text-ok"
                              : selisih > 0
                                ? "bg-warn-bg text-warn"
                                : "bg-bad-bg text-bad"
                          }`}
                        >
                          {selisih > 0 ? "+" : ""}
                          {formatRupiah(selisih)}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-center">
                        <button
                          type="button"
                          onClick={() => handleInspectClosed(s)}
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-[6px] border border-rule bg-cream px-2.5 text-xs font-bold text-ink hover:bg-sand"
                        >
                          <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                          Lihat
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
