"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Edit3,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import {
  formatTanggalPendek,
  LABEL_PENGELUARAN_KATEGORI,
  PENGELUARAN_KATEGORI_OPTIONS,
  validatePengeluaranInput,
} from "@/lib/expense-validation";
import { formatRupiah } from "@/lib/pos-math";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { Pengeluaran, PengeluaranKategori, StaffRole } from "@/types/pos";

export interface PengeluaranWithStaff extends Pengeluaran {
  pencatat_nama?: string;
}

interface FormState {
  mode: "create" | "edit";
  editingId: number | null;
  tanggal: string;
  kategori: PengeluaranKategori;
  keterangan: string;
  nominal: string;
  kaitkanShift: boolean;
}

function mapExpenseError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("row-level security") || lower.includes("permission")) {
    return "Akses ditolak oleh kebijakan keamanan basis data (RLS).";
  }
  return message || "Gagal menyimpan data pengeluaran. Silakan coba lagi.";
}

export function ExpenseManager({
  initialExpenses,
  staffId,
  staffNama,
  staffRole,
  openShiftId,
  todayIso,
}: {
  initialExpenses: PengeluaranWithStaff[];
  staffId: string;
  staffNama: string;
  staffRole: StaffRole;
  openShiftId: number | null;
  todayIso: string;
}) {
  const router = useRouter();
  const isOwner = staffRole === "owner";

  const emptyForm: FormState = {
    mode: "create",
    editingId: null,
    tanggal: todayIso,
    kategori: "bahan_baku",
    keterangan: "",
    nominal: "",
    kaitkanShift: openShiftId !== null,
  };

  const [expenses, setExpenses] =
    useState<PengeluaranWithStaff[]>(initialExpenses);
  const [formOpen, setFormOpen] = useState(true);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const [search, setSearch] = useState("");
  const [kategoriFilter, setKategoriFilter] = useState<
    PengeluaranKategori | "semua"
  >("semua");
  const [tanggalFilter, setTanggalFilter] = useState<string>("");

  const [feedback, setFeedback] = useState<{
    type: "ok" | "error";
    text: string;
  } | null>(null);

  const filteredExpenses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return expenses.filter((item) => {
      if (kategoriFilter !== "semua" && item.kategori !== kategoriFilter) {
        return false;
      }
      if (tanggalFilter && item.tanggal !== tanggalFilter) {
        return false;
      }
      if (q) {
        const hay = `${item.keterangan} ${LABEL_PENGELUARAN_KATEGORI[item.kategori]} ${item.pencatat_nama ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [expenses, kategoriFilter, tanggalFilter, search]);

  const stats = useMemo(() => {
    let totalHariIni = 0;
    let totalTampil = 0;
    const byKat = new Map<PengeluaranKategori, number>();

    for (const item of expenses) {
      if (item.tanggal === todayIso) totalHariIni += item.nominal;
    }

    for (const item of filteredExpenses) {
      totalTampil += item.nominal;
      byKat.set(item.kategori, (byKat.get(item.kategori) ?? 0) + item.nominal);
    }

    let topKat: PengeluaranKategori | null = null;
    let topKatTotal = 0;
    for (const [k, v] of byKat.entries()) {
      if (v > topKatTotal) {
        topKat = k;
        topKatTotal = v;
      }
    }

    return {
      totalHariIni,
      totalTampil,
      countTampil: filteredExpenses.length,
      topKat,
      topKatTotal,
    };
  }, [expenses, filteredExpenses, todayIso]);

  function openCreateForm() {
    setFeedback(null);
    setForm(emptyForm);
    setFormOpen(true);
  }

  function openEditForm(item: PengeluaranWithStaff) {
    if (!isOwner) return;
    setFeedback(null);
    setForm({
      mode: "edit",
      editingId: item.id,
      tanggal: item.tanggal,
      kategori: item.kategori,
      keterangan: item.keterangan,
      nominal: String(item.nominal),
      kaitkanShift: item.shift_id !== null,
    });
    setFormOpen(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);

    const validated = validatePengeluaranInput({
      tanggal: form.tanggal,
      kategori: form.kategori,
      keterangan: form.keterangan,
      nominalRaw: form.nominal,
    });

    if (!validated.ok) {
      setFeedback({ type: "error", text: validated.error });
      return;
    }

    setSaving(true);
    try {
      const supabase = createSupabaseBrowserClient();

      if (form.mode === "create") {
        const shiftIdToSave =
          form.kaitkanShift && openShiftId !== null ? openShiftId : null;

        const { data, error } = await supabase
          .from("pengeluaran")
          .insert({
            shift_id: shiftIdToSave,
            dicatat_oleh: staffId,
            tanggal: validated.data.tanggal,
            kategori: validated.data.kategori,
            keterangan: validated.data.keterangan,
            nominal: validated.data.nominal,
          })
          .select(
            "id, shift_id, dicatat_oleh, tanggal, kategori, keterangan, nominal, created_at"
          )
          .single();

        if (error || !data) {
          setFeedback({
            type: "error",
            text: mapExpenseError(error?.message ?? ""),
          });
          return;
        }

        const inserted: PengeluaranWithStaff = {
          ...(data as Pengeluaran),
          pencatat_nama: staffNama,
        };
        setExpenses((prev) =>
          [inserted, ...prev].sort((a, b) =>
            b.tanggal === a.tanggal
              ? b.created_at.localeCompare(a.created_at)
              : b.tanggal.localeCompare(a.tanggal)
          )
        );
        setForm({ ...emptyForm, tanggal: validated.data.tanggal });
        setFeedback({
          type: "ok",
          text: `Pengeluaran "${inserted.keterangan}" (${formatRupiah(inserted.nominal)}) berhasil dicatat.`,
        });
        router.refresh();
      } else if (isOwner && form.editingId !== null) {
        const { data, error } = await supabase
          .from("pengeluaran")
          .update({
            tanggal: validated.data.tanggal,
            kategori: validated.data.kategori,
            keterangan: validated.data.keterangan,
            nominal: validated.data.nominal,
          })
          .eq("id", form.editingId)
          .select(
            "id, shift_id, dicatat_oleh, tanggal, kategori, keterangan, nominal, created_at"
          )
          .single();

        if (error || !data) {
          setFeedback({
            type: "error",
            text: mapExpenseError(error?.message ?? ""),
          });
          return;
        }

        setExpenses((prev) =>
          prev
            .map((item) =>
              item.id === data.id
                ? { ...(data as Pengeluaran), pencatat_nama: item.pencatat_nama }
                : item
            )
            .sort((a, b) =>
              b.tanggal === a.tanggal
                ? b.created_at.localeCompare(a.created_at)
                : b.tanggal.localeCompare(a.tanggal)
            )
        );
        setForm(emptyForm);
        setFeedback({
          type: "ok",
          text: `Perubahan pengeluaran "${data.keterangan}" berhasil disimpan.`,
        });
        router.refresh();
      }
    } catch {
      setFeedback({
        type: "error",
        text: "Gagal terhubung ke Supabase. Periksa koneksi lalu coba lagi.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(item: PengeluaranWithStaff) {
    if (!isOwner) return;
    setBusyId(item.id);
    setFeedback(null);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase
        .from("pengeluaran")
        .delete()
        .eq("id", item.id);

      if (error) {
        setFeedback({
          type: "error",
          text: mapExpenseError(error.message),
        });
        return;
      }

      setExpenses((prev) => prev.filter((e) => e.id !== item.id));
      setConfirmDeleteId(null);
      setFeedback({
        type: "ok",
        text: `Catatan "${item.keterangan}" telah dihapus.`,
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        text: "Gagal menghapus catatan pengeluaran.",
      });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      {/* Header & Ringkasan */}
      <section className="rounded-[10px] border border-rule bg-paper p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-rule pb-4">
          <div>
            <span className="inline-block rounded-[4px] bg-ok-bg px-2.5 py-0.5 text-xs font-bold text-ok">
              WBS 5.1 · Pencatatan Belanja &amp; Operasional Harian
            </span>
            <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-ink">
              Buku Pengeluaran Kas Warteg
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-ink-soft">
              Catat seluruh belanja bahan subuh, gas, kemasan, listrik/air, dan
              operasional harian agar perhitungan laba bersih harian selalu
              akurat.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[6px] bg-accent px-4 py-2.5 text-sm font-bold text-paper hover:bg-accent-deep"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Catat Pengeluaran
          </button>
        </div>

        <div
          className={`mt-4 flex items-start gap-2.5 rounded-[8px] border p-3 text-xs leading-relaxed ${
            isOwner
              ? "border-accent/25 bg-cream text-ink"
              : "border-rule bg-sand/70 text-ink"
          }`}
        >
          <ShieldAlert
            className="mt-0.5 h-4 w-4 shrink-0 text-accent"
            aria-hidden="true"
          />
          {isOwner ? (
            <p>
              <strong>Akses Owner:</strong> Anda dapat melihat, menambah,
              mengubah, dan menghapus seluruh catatan pengeluaran lintas staf.
            </p>
          ) : (
            <p>
              <strong>Akses Kasir:</strong> Anda dapat mencatat pengeluaran baru
              dan melihat riwayat catatan Anda sendiri. Perubahan atau
              penghapusan catatan historis dibatasi khusus <em>Owner</em> oleh
              kebijakan RLS basis data.
            </p>
          )}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-[8px] border border-rule bg-cream p-3.5">
            <p className="text-xs font-semibold text-ink-soft">
              Belanja Hari Ini
            </p>
            <p className="mt-1 text-xl font-extrabold tabular-nums text-accent">
              {formatRupiah(stats.totalHariIni)}
            </p>
          </div>
          <div className="rounded-[8px] border border-rule bg-cream p-3.5">
            <p className="text-xs font-semibold text-ink-soft">
              Total Sesuai Filter
            </p>
            <p className="mt-1 text-xl font-extrabold tabular-nums text-ink">
              {formatRupiah(stats.totalTampil)}
            </p>
          </div>
          <div className="rounded-[8px] border border-rule bg-cream p-3.5">
            <p className="text-xs font-semibold text-ink-soft">
              Jumlah Catatan
            </p>
            <p className="mt-1 text-xl font-extrabold tabular-nums text-ink">
              {stats.countTampil}
            </p>
          </div>
          <div className="rounded-[8px] border border-rule bg-cream p-3.5">
            <p className="text-xs font-semibold text-ink-soft">
              Kategori Terbesar
            </p>
            <p className="mt-1 truncate text-base font-extrabold text-ink">
              {stats.topKat ? LABEL_PENGELUARAN_KATEGORI[stats.topKat] : "—"}
            </p>
            {stats.topKat ? (
              <p className="text-[11px] tabular-nums text-ink-soft">
                {formatRupiah(stats.topKatTotal)}
              </p>
            ) : null}
          </div>
        </div>
      </section>

      {/* Notifikasi */}
      {feedback ? (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`flex items-center justify-between gap-3 rounded-[8px] border px-4 py-3 text-sm font-medium ${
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

      {/* Form Input / Edit Pengeluaran */}
      {formOpen ? (
        <section
          aria-labelledby="expense-form-title"
          className={`rounded-[10px] border bg-paper p-5 sm:p-6 ${
            form.mode === "edit" ? "border-2 border-accent" : "border-rule"
          }`}
        >
          <div className="flex items-center justify-between border-b border-rule pb-3">
            <h3
              id="expense-form-title"
              className="flex items-center gap-2 text-lg font-extrabold text-ink"
            >
              <Wallet className="h-4 w-4 text-accent" aria-hidden="true" />
              {form.mode === "create"
                ? "Catat Pengeluaran Baru"
                : "Edit Catatan Pengeluaran"}
            </h3>
            {form.mode === "edit" ? (
              <button
                type="button"
                onClick={openCreateForm}
                className="text-xs font-bold text-ink-soft underline hover:text-ink"
              >
                Batal Edit
              </button>
            ) : null}
          </div>

          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="exp-tanggal"
                  className="block text-xs font-bold text-ink"
                >
                  Tanggal
                </label>
                <input
                  id="exp-tanggal"
                  type="date"
                  required
                  value={form.tanggal}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, tanggal: e.target.value }))
                  }
                  className="mt-1 min-h-[44px] w-full rounded-[6px] border border-edge bg-paper px-3 text-sm text-ink"
                />
              </div>

              <div>
                <label
                  htmlFor="exp-kategori"
                  className="block text-xs font-bold text-ink"
                >
                  Kategori Pengeluaran
                </label>
                <select
                  id="exp-kategori"
                  value={form.kategori}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      kategori: e.target.value as PengeluaranKategori,
                    }))
                  }
                  className="mt-1 min-h-[44px] w-full rounded-[6px] border border-edge bg-paper px-3 text-sm text-ink"
                >
                  {PENGELUARAN_KATEGORI_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="exp-nominal"
                  className="block text-xs font-bold text-ink"
                >
                  Nominal (Rp)
                </label>
                <input
                  id="exp-nominal"
                  type="number"
                  min={100}
                  step={100}
                  required
                  placeholder="Contoh: 150000"
                  value={form.nominal}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, nominal: e.target.value }))
                  }
                  className="mt-1 min-h-[44px] w-full rounded-[6px] border border-edge bg-paper px-3 text-sm font-extrabold tabular-nums text-ink"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="exp-keterangan"
                className="block text-xs font-bold text-ink"
              >
                Rincian / Keterangan Belanja
              </label>
              <input
                id="exp-keterangan"
                type="text"
                required
                maxLength={200}
                placeholder="Contoh: Belanja ayam potong 5 kg & bumbu dapur pasar subuh"
                value={form.keterangan}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, keterangan: e.target.value }))
                }
                className="mt-1 min-h-[44px] w-full rounded-[6px] border border-edge bg-paper px-3 text-sm text-ink"
              />
              <p className="mt-1 text-[11px] text-ink-soft">
                Tips kategori{" "}
                <strong>{LABEL_PENGELUARAN_KATEGORI[form.kategori]}</strong>:{" "}
                {
                  PENGELUARAN_KATEGORI_OPTIONS.find(
                    (o) => o.value === form.kategori
                  )?.contoh
                }
                .
              </p>
            </div>

            {form.mode === "create" && openShiftId !== null ? (
              <label className="flex items-center gap-2 text-xs text-ink-soft">
                <input
                  type="checkbox"
                  checked={form.kaitkanShift}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      kaitkanShift: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 rounded border-edge accent-accent"
                />
                <span>
                  Tautkan dengan shift aktif Anda (
                  <strong className="text-ink">Shift #{openShiftId}</strong>)
                </span>
              </label>
            ) : null}

            <div className="flex flex-wrap justify-end gap-2 border-t border-rule pt-4">
              {form.mode === "edit" ? (
                <button
                  type="button"
                  onClick={openCreateForm}
                  className="min-h-[44px] rounded-[6px] border border-rule bg-cream px-4 text-sm font-semibold text-ink hover:bg-sand"
                >
                  Batal
                </button>
              ) : null}
              <button
                type="submit"
                disabled={saving}
                className="min-h-[44px] rounded-[6px] bg-accent px-5 text-sm font-bold text-paper hover:bg-accent-deep disabled:opacity-60"
              >
                {saving
                  ? "Menyimpan..."
                  : form.mode === "create"
                    ? "Simpan Pengeluaran"
                    : "Simpan Perubahan"}
              </button>
            </div>
          </form>
        </section>
      ) : null}

      {/* Filter & Tabel Riwayat Pengeluaran */}
      <section className="rounded-[10px] border border-rule bg-paper p-5 sm:p-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 lg:max-w-sm">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-soft"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Cari catatan pengeluaran"
              placeholder="Cari belanja ayam, gas, plastik..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="min-h-[42px] w-full rounded-[6px] border border-edge bg-cream pr-3 pl-9 text-sm text-ink placeholder:text-ink-soft"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              aria-label="Filter tanggal pengeluaran"
              value={tanggalFilter}
              onChange={(e) => setTanggalFilter(e.target.value)}
              className="min-h-[40px] rounded-[6px] border border-edge bg-cream px-2.5 text-xs text-ink"
            />
            {tanggalFilter ? (
              <button
                type="button"
                onClick={() => setTanggalFilter("")}
                className="min-h-[40px] rounded-[6px] border border-rule bg-paper px-2.5 text-xs font-semibold text-ink hover:bg-sand"
              >
                Semua Tanggal
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setTanggalFilter(todayIso)}
                className="min-h-[40px] rounded-[6px] border border-rule bg-paper px-2.5 text-xs font-semibold text-ink hover:bg-sand"
              >
                Hari Ini
              </button>
            )}
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Filter kategori pengeluaran"
          className="mt-3 flex flex-wrap gap-2 border-b border-rule pb-4"
        >
          <button
            type="button"
            role="tab"
            aria-selected={kategoriFilter === "semua"}
            onClick={() => setKategoriFilter("semua")}
            className={`min-h-[38px] rounded-[6px] border px-3 text-xs font-bold ${
              kategoriFilter === "semua"
                ? "border-accent bg-accent text-paper"
                : "border-rule bg-cream text-ink hover:bg-sand"
            }`}
          >
            Semua Kategori
          </button>
          {PENGELUARAN_KATEGORI_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              role="tab"
              aria-selected={kategoriFilter === opt.value}
              onClick={() => setKategoriFilter(opt.value)}
              className={`min-h-[38px] rounded-[6px] border px-3 text-xs font-bold ${
                kategoriFilter === opt.value
                  ? "border-accent bg-accent text-paper"
                  : "border-rule bg-cream text-ink hover:bg-sand"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {filteredExpenses.length === 0 ? (
          <p className="py-10 text-center text-sm text-ink-soft">
            Belum ada catatan pengeluaran yang sesuai filter.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-ink/20 text-xs font-bold tracking-wide text-ink-soft uppercase">
                  <th className="px-3 py-2.5">Tanggal</th>
                  <th className="px-3 py-2.5">Kategori</th>
                  <th className="px-3 py-2.5">Keterangan</th>
                  {isOwner ? <th className="px-3 py-2.5">Dicatat Oleh</th> : null}
                  <th className="px-3 py-2.5 text-right">Nominal</th>
                  {isOwner ? <th className="px-3 py-2.5 text-center">Aksi</th> : null}
                </tr>
              </thead>
              <tbody className="divide-y divide-rule">
                {filteredExpenses.map((item) => (
                  <tr key={item.id} className="hover:bg-cream/60">
                    <td className="px-3 py-3 text-xs whitespace-nowrap text-ink-soft">
                      {formatTanggalPendek(item.tanggal)}
                      {item.shift_id ? (
                        <span className="block text-[10px] font-semibold">
                          Shift #{item.shift_id}
                        </span>
                      ) : null}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <span className="rounded-[4px] bg-sand px-2 py-0.5 text-[11px] font-bold text-ink">
                        {LABEL_PENGELUARAN_KATEGORI[item.kategori]}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-sm font-medium text-ink">
                      {item.keterangan}
                    </td>
                    {isOwner ? (
                      <td className="px-3 py-3 text-xs text-ink-soft">
                        {item.pencatat_nama ?? "Staf"}
                      </td>
                    ) : null}
                    <td className="px-3 py-3 text-right font-extrabold tabular-nums whitespace-nowrap text-ink">
                      {formatRupiah(item.nominal)}
                    </td>
                    {isOwner ? (
                      <td className="px-3 py-3 text-center whitespace-nowrap">
                        {confirmDeleteId === item.id ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              disabled={busyId === item.id}
                              onClick={() => void handleDelete(item)}
                              className="min-h-[32px] rounded-[4px] bg-bad px-2 text-[11px] font-bold text-paper"
                            >
                              Hapus
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="min-h-[32px] rounded-[4px] border border-rule bg-paper px-2 text-[11px] font-bold text-ink"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              aria-label={`Edit ${item.keterangan}`}
                              onClick={() => openEditForm(item)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-rule bg-cream text-ink hover:bg-sand"
                            >
                              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Hapus ${item.keterangan}`}
                              onClick={() => setConfirmDeleteId(item.id)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-bad/30 bg-paper text-bad hover:bg-bad-bg"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        )}
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
