"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  Archive,
  CheckCircle2,
  Edit3,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  X,
  XCircle,
} from "lucide-react";
import {
  MENU_KATEGORI_OPTIONS,
  validateMenuFormInput,
} from "@/lib/menu-validation";
import { formatRupiah } from "@/lib/pos-math";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { MenuKategori, MenuPos, StaffRole } from "@/types/pos";

type StatusFilter = "aktif" | "tersedia" | "habis" | "nonaktif" | "semua";

interface FormState {
  mode: "create" | "edit";
  editingId: number | null;
  nama: string;
  kategori: MenuKategori;
  harga: string;
  deskripsi: string;
}

const EMPTY_FORM: FormState = {
  mode: "create",
  editingId: null,
  nama: "",
  kategori: "lauk",
  harga: "",
  deskripsi: "",
};

function mapDbError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("duplicate") || lower.includes("unique")) {
    return "Nama menu sudah terdaftar. Gunakan nama menu lain.";
  }
  if (lower.includes("row-level security") || lower.includes("permission")) {
    return "Akses ditolak oleh kebijakan keamanan basis data (RLS).";
  }
  return message || "Operasi basis data gagal. Silakan coba lagi.";
}

export function MenuManager({
  initialMenus,
  staffRole,
}: {
  initialMenus: MenuPos[];
  staffRole: StaffRole;
}) {
  const isOwner = staffRole === "owner";

  const [menus, setMenus] = useState<MenuPos[]>(initialMenus);
  const [search, setSearch] = useState("");
  const [kategoriFilter, setKategoriFilter] = useState<MenuKategori | "semua">(
    "semua"
  );
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("aktif");

  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [savingForm, setSavingForm] = useState(false);
  const [busyMenuId, setBusyMenuId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "error";
    text: string;
  } | null>(null);

  const stats = useMemo(() => {
    const aktifList = menus.filter((m) => m.aktif);
    return {
      aktif: aktifList.length,
      tersedia: aktifList.filter((m) => m.tersedia).length,
      habis: aktifList.filter((m) => !m.tersedia).length,
      nonaktif: menus.filter((m) => !m.aktif).length,
    };
  }, [menus]);

  const filteredMenus = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menus.filter((menu) => {
      if (!isOwner && !menu.aktif) return false;

      if (statusFilter === "aktif" && !menu.aktif) return false;
      if (statusFilter === "tersedia" && (!menu.aktif || !menu.tersedia))
        return false;
      if (statusFilter === "habis" && (!menu.aktif || menu.tersedia))
        return false;
      if (statusFilter === "nonaktif" && menu.aktif) return false;

      if (kategoriFilter !== "semua" && menu.kategori !== kategoriFilter) {
        return false;
      }

      if (q) {
        const haystack = `${menu.nama} ${menu.deskripsi ?? ""}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [menus, isOwner, statusFilter, kategoriFilter, search]);

  function openCreateForm() {
    if (!isOwner) return;
    setFeedback(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
  }

  function openEditForm(menu: MenuPos) {
    if (!isOwner) return;
    setFeedback(null);
    setForm({
      mode: "edit",
      editingId: menu.id,
      nama: menu.nama,
      kategori: menu.kategori,
      harga: String(menu.harga),
      deskripsi: menu.deskripsi ?? "",
    });
    setFormOpen(true);
  }

  async function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isOwner) return;

    const validated = validateMenuFormInput({
      nama: form.nama,
      kategori: form.kategori,
      hargaRaw: form.harga,
      deskripsi: form.deskripsi,
    });

    if (!validated.ok) {
      setFeedback({ type: "error", text: validated.error });
      return;
    }

    setSavingForm(true);
    setFeedback(null);
    try {
      const supabase = createSupabaseBrowserClient();

      if (form.mode === "create") {
        const { data, error } = await supabase
          .from("menu_pos")
          .insert({
            nama: validated.data.nama,
            kategori: validated.data.kategori,
            harga: validated.data.harga,
            deskripsi: validated.data.deskripsi,
            tersedia: true,
            aktif: true,
          })
          .select("id, nama, deskripsi, kategori, harga, tersedia, aktif")
          .single();

        if (error || !data) {
          setFeedback({
            type: "error",
            text: mapDbError(error?.message ?? ""),
          });
          return;
        }

        setMenus((prev) =>
          [...prev, data as MenuPos].sort((a, b) => a.nama.localeCompare(b.nama))
        );
        setFormOpen(false);
        setForm(EMPTY_FORM);
        setFeedback({
          type: "ok",
          text: `Menu "${data.nama}" berhasil ditambahkan.`,
        });
      } else if (form.editingId !== null) {
        const { data, error } = await supabase
          .from("menu_pos")
          .update({
            nama: validated.data.nama,
            kategori: validated.data.kategori,
            harga: validated.data.harga,
            deskripsi: validated.data.deskripsi,
          })
          .eq("id", form.editingId)
          .select("id, nama, deskripsi, kategori, harga, tersedia, aktif")
          .single();

        if (error || !data) {
          setFeedback({
            type: "error",
            text: mapDbError(error?.message ?? ""),
          });
          return;
        }

        setMenus((prev) =>
          prev.map((m) => (m.id === data.id ? (data as MenuPos) : m))
        );
        setFormOpen(false);
        setForm(EMPTY_FORM);
        setFeedback({
          type: "ok",
          text: `Perubahan menu "${data.nama}" berhasil disimpan.`,
        });
      }
    } catch {
      setFeedback({
        type: "error",
        text: "Gagal terhubung ke Supabase. Periksa koneksi internet Anda.",
      });
    } finally {
      setSavingForm(false);
    }
  }

  async function handleToggleHabis(menu: MenuPos) {
    if (!menu.aktif) return;
    setBusyMenuId(menu.id);
    setFeedback(null);
    try {
      const supabase = createSupabaseBrowserClient();
      const nextTersedia = !menu.tersedia;
      const { data, error } = await supabase.rpc("toggle_status_menu", {
        p_menu_id: menu.id,
        p_tersedia: nextTersedia,
      });

      if (error || !data) {
        setFeedback({
          type: "error",
          text: mapDbError(error?.message ?? "Gagal memperbarui status menu."),
        });
        return;
      }

      const updated = data as MenuPos;
      setMenus((prev) =>
        prev.map((m) => (m.id === updated.id ? { ...m, tersedia: updated.tersedia } : m))
      );
      setFeedback({
        type: "ok",
        text: `Menu "${menu.nama}" ditandai ${updated.tersedia ? "Tersedia" : "Habis"}.`,
      });
    } catch {
      setFeedback({
        type: "error",
        text: "Kendala koneksi saat memperbarui status ketersediaan menu.",
      });
    } finally {
      setBusyMenuId(null);
    }
  }

  async function handleToggleAktif(menu: MenuPos) {
    if (!isOwner) return;
    setBusyMenuId(menu.id);
    setFeedback(null);
    try {
      const supabase = createSupabaseBrowserClient();
      const nextAktif = !menu.aktif;
      const { data, error } = await supabase
        .from("menu_pos")
        .update({ aktif: nextAktif })
        .eq("id", menu.id)
        .select("id, nama, deskripsi, kategori, harga, tersedia, aktif")
        .single();

      if (error || !data) {
        setFeedback({
          type: "error",
          text: mapDbError(error?.message ?? ""),
        });
        return;
      }

      setMenus((prev) =>
        prev.map((m) => (m.id === data.id ? (data as MenuPos) : m))
      );
      setFeedback({
        type: "ok",
        text: nextAktif
          ? `Menu "${menu.nama}" diaktifkan kembali.`
          : `Menu "${menu.nama}" dinonaktifkan (arsip aman).`,
      });
    } catch {
      setFeedback({
        type: "error",
        text: "Gagal memperbarui status aktif menu.",
      });
    } finally {
      setBusyMenuId(null);
    }
  }

  return (
    <div className="space-y-5">
      {/* Header & Ringkasan */}
      <section className="rounded-[10px] border border-rule bg-paper p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-rule pb-4">
          <div>
            <span className="inline-block rounded-[4px] bg-ok-bg px-2.5 py-0.5 text-xs font-bold text-ok">
              WBS 3.2–3.3 · Master Menu Satuan &amp; Status Habis
            </span>
            <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-ink">
              Katalog Menu Harian Warteg
            </h2>
            <p className="mt-1 text-sm text-ink-soft">
              Terisolasi penuh dari kuota katering H-1 (120 box). Ketuk tombol
              status untuk menandai menu{" "}
              <strong className="text-ink">Tersedia</strong> atau{" "}
              <strong className="text-ink">Habis</strong> secara instan.
            </p>
          </div>

          {isOwner ? (
            <button
              type="button"
              onClick={openCreateForm}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-[6px] bg-accent px-4 py-2.5 text-sm font-bold text-paper transition-colors hover:bg-accent-deep"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Tambah Menu Baru
            </button>
          ) : null}
        </div>

        {/* Banner Informasi Peran */}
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
              <strong>Akses Owner:</strong> Anda dapat menambah menu baru,
              mengubah nama/harga satuan, menonaktifkan menu, dan mengubah
              status <em>Tersedia / Habis</em>.
            </p>
          ) : (
            <p>
              <strong>Akses Kasir:</strong> Anda dapat menandai menu{" "}
              <em>Tersedia / Habis</em> via RPC <code>toggle_status_menu</code>.
              Penambahan menu dan perubahan harga dibatasi hanya untuk{" "}
              <em>Owner</em> oleh kebijakan RLS basis data.
            </p>
          )}
        </div>

        {/* Kartu Statistik */}
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-[8px] border border-rule bg-cream p-3">
            <p className="text-xs font-semibold text-ink-soft">Menu Aktif</p>
            <p className="mt-1 text-xl font-extrabold text-ink">
              {stats.aktif}
            </p>
          </div>
          <div className="rounded-[8px] border border-ok/30 bg-ok-bg/50 p-3">
            <p className="text-xs font-semibold text-ok">Tersedia</p>
            <p className="mt-1 text-xl font-extrabold text-ok">
              {stats.tersedia}
            </p>
          </div>
          <div className="rounded-[8px] border border-bad/30 bg-bad-bg/50 p-3">
            <p className="text-xs font-semibold text-bad">Habis</p>
            <p className="mt-1 text-xl font-extrabold text-bad">
              {stats.habis}
            </p>
          </div>
          <div className="rounded-[8px] border border-rule bg-cream p-3">
            <p className="text-xs font-semibold text-ink-soft">
              {isOwner ? "Arsip Nonaktif" : "Peran Aktif"}
            </p>
            <p className="mt-1 text-xl font-extrabold text-ink">
              {isOwner ? stats.nonaktif : "Kasir"}
            </p>
          </div>
        </div>
      </section>

      {/* Notifikasi Aksi */}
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

      {/* Form Tambah / Edit Menu (Khusus Owner) */}
      {isOwner && formOpen ? (
        <section
          aria-labelledby="menu-form-title"
          className="rounded-[10px] border-2 border-accent bg-paper p-5 sm:p-6"
        >
          <div className="flex items-center justify-between border-b border-rule pb-3">
            <h3
              id="menu-form-title"
              className="text-lg font-extrabold text-ink"
            >
              {form.mode === "create"
                ? "Tambah Menu Baru"
                : `Edit Menu: ${form.nama}`}
            </h3>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-[6px] border border-rule bg-cream text-ink hover:bg-sand"
              aria-label="Tutup formulir menu"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <form onSubmit={handleFormSubmit} className="mt-4 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="menu-nama"
                  className="block text-xs font-bold text-ink"
                >
                  Nama Menu Satuan
                </label>
                <input
                  id="menu-nama"
                  type="text"
                  required
                  value={form.nama}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, nama: e.target.value }))
                  }
                  placeholder="Contoh: Rendang Daging Sapi"
                  className="mt-1 min-h-[44px] w-full rounded-[6px] border border-edge bg-paper px-3 py-2 text-sm text-ink"
                />
              </div>

              <div>
                <label
                  htmlFor="menu-kategori"
                  className="block text-xs font-bold text-ink"
                >
                  Kategori
                </label>
                <select
                  id="menu-kategori"
                  value={form.kategori}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      kategori: e.target.value as MenuKategori,
                    }))
                  }
                  className="mt-1 min-h-[44px] w-full rounded-[6px] border border-edge bg-paper px-3 py-2 text-sm text-ink"
                >
                  {MENU_KATEGORI_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="menu-harga"
                  className="block text-xs font-bold text-ink"
                >
                  Harga Satuan (Rp)
                </label>
                <input
                  id="menu-harga"
                  type="number"
                  min={100}
                  step={100}
                  required
                  value={form.harga}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, harga: e.target.value }))
                  }
                  placeholder="Contoh: 15000"
                  className="mt-1 min-h-[44px] w-full rounded-[6px] border border-edge bg-paper px-3 py-2 text-sm font-bold text-ink"
                />
              </div>

              <div>
                <label
                  htmlFor="menu-deskripsi"
                  className="block text-xs font-bold text-ink"
                >
                  Keterangan Singkat (Opsional)
                </label>
                <input
                  id="menu-deskripsi"
                  type="text"
                  value={form.deskripsi}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, deskripsi: e.target.value }))
                  }
                  placeholder="Contoh: Porsi reguler hangat"
                  className="mt-1 min-h-[44px] w-full rounded-[6px] border border-edge bg-paper px-3 py-2 text-sm text-ink"
                />
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2 border-t border-rule pt-4">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="min-h-[44px] rounded-[6px] border border-rule bg-cream px-4 py-2 text-sm font-semibold text-ink hover:bg-sand"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingForm}
                className="min-h-[44px] rounded-[6px] bg-accent px-5 py-2 text-sm font-bold text-paper hover:bg-accent-deep disabled:opacity-60"
              >
                {savingForm
                  ? "Menyimpan..."
                  : form.mode === "create"
                    ? "Simpan Menu Baru"
                    : "Simpan Perubahan"}
              </button>
            </div>
          </form>
        </section>
      ) : null}

      {/* Filter & Daftar Menu */}
      <section className="rounded-[10px] border border-rule bg-paper p-5 sm:p-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 lg:max-w-sm">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-soft"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Cari menu"
              placeholder="Cari nama lauk, paket, atau minuman..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="min-h-[44px] w-full rounded-[6px] border border-edge bg-cream pr-3 pl-9 text-sm text-ink placeholder:text-ink-soft"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { value: "aktif", label: "Aktif" },
                { value: "tersedia", label: "Tersedia" },
                { value: "habis", label: "Habis" },
                ...(isOwner
                  ? [{ value: "nonaktif" as const, label: "Nonaktif" }]
                  : []),
              ] satisfies Array<{ value: StatusFilter; label: string }>
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setStatusFilter(opt.value)}
                className={`min-h-[38px] rounded-[6px] border px-3 text-xs font-bold ${
                  statusFilter === opt.value
                    ? "border-ink bg-ink text-paper"
                    : "border-rule bg-cream text-ink hover:bg-sand"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Filter kategori menu"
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
          {MENU_KATEGORI_OPTIONS.map((kat) => (
            <button
              key={kat.value}
              type="button"
              role="tab"
              aria-selected={kategoriFilter === kat.value}
              onClick={() => setKategoriFilter(kat.value)}
              className={`min-h-[38px] rounded-[6px] border px-3 text-xs font-bold ${
                kategoriFilter === kat.value
                  ? "border-accent bg-accent text-paper"
                  : "border-rule bg-cream text-ink hover:bg-sand"
              }`}
            >
              {kat.label}
            </button>
          ))}
        </div>

        {filteredMenus.length === 0 ? (
          <div className="py-12 text-center text-sm text-ink-soft">
            Tidak ada menu yang cocok dengan filter pencarian saat ini.
          </div>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {filteredMenus.map((menu) => {
              const isBusy = busyMenuId === menu.id;
              return (
                <article
                  key={menu.id}
                  className={`flex flex-col justify-between rounded-[10px] border p-4 transition-colors ${
                    !menu.aktif
                      ? "border-rule bg-sand/40 opacity-75"
                      : menu.tersedia
                        ? "border-rule bg-cream"
                        : "border-bad/30 bg-bad-bg/25"
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="rounded-[4px] bg-paper px-2 py-0.5 text-[11px] font-bold tracking-wide text-ink-soft uppercase">
                        {menu.kategori}
                      </span>
                      {!menu.aktif ? (
                        <span className="rounded-[4px] bg-sand px-2 py-0.5 text-[11px] font-bold text-ink-soft">
                          Nonaktif
                        </span>
                      ) : menu.tersedia ? (
                        <span className="inline-flex items-center gap-1 rounded-[4px] bg-ok-bg px-2 py-0.5 text-[11px] font-bold text-ok">
                          <CheckCircle2
                            className="h-3 w-3"
                            aria-hidden="true"
                          />
                          Tersedia
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-[4px] bg-bad-bg px-2 py-0.5 text-[11px] font-bold text-bad">
                          <XCircle className="h-3 w-3" aria-hidden="true" />
                          Habis
                        </span>
                      )}
                    </div>

                    <h3 className="mt-2 text-base font-extrabold text-ink">
                      {menu.nama}
                    </h3>
                    <p className="mt-0.5 text-lg font-extrabold text-accent">
                      {formatRupiah(menu.harga)}
                    </p>
                    {menu.deskripsi ? (
                      <p className="mt-1.5 text-xs leading-relaxed text-ink-soft">
                        {menu.deskripsi}
                      </p>
                    ) : null}
                  </div>

                  <div className="nota-rule mt-4 flex flex-wrap items-center gap-2 pt-3">
                    {menu.aktif ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleToggleHabis(menu)}
                        className={`min-h-[42px] flex-1 rounded-[6px] border px-3 text-xs font-bold transition-colors disabled:opacity-60 ${
                          menu.tersedia
                            ? "border-bad/40 bg-paper text-bad hover:bg-bad-bg"
                            : "border-ok/40 bg-ok text-paper hover:bg-ok/90"
                        }`}
                      >
                        {isBusy
                          ? "Memproses..."
                          : menu.tersedia
                            ? "Tandai Habis"
                            : "Tandai Tersedia"}
                      </button>
                    ) : null}

                    {isOwner ? (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => openEditForm(menu)}
                          aria-label={`Edit ${menu.nama}`}
                          className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-[6px] border border-rule bg-paper px-3 text-xs font-bold text-ink hover:bg-sand disabled:opacity-60"
                        >
                          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleToggleAktif(menu)}
                          title={
                            menu.aktif
                              ? "Nonaktifkan dari daftar aktif"
                              : "Aktifkan kembali"
                          }
                          aria-label={
                            menu.aktif
                              ? `Nonaktifkan ${menu.nama}`
                              : `Aktifkan ${menu.nama}`
                          }
                          className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-[6px] border border-rule bg-paper px-3 text-xs font-bold text-ink-soft hover:bg-sand hover:text-ink disabled:opacity-60"
                        >
                          {menu.aktif ? (
                            <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <RotateCcw
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          )}
                          {menu.aktif ? "Arsip" : "Aktifkan"}
                        </button>
                      </>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
