"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ClipboardCheck,
  Minus,
  Plus,
  Printer,
  QrCode,
  RefreshCw,
  RotateCcw,
  Search,
  ShoppingBag,
  Store,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import { ReceiptModal } from "@/components/ReceiptModal";
import { MENU_KATEGORI_OPTIONS } from "@/lib/menu-validation";
import {
  formatRupiah,
  hitungPembayaran,
  hitungTotalKeranjang,
} from "@/lib/pos-math";
import {
  buildRpcCartItems,
  formatJamJakarta,
  labelMetodeBayar,
  validateBukaShiftInput,
} from "@/lib/shift-validation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type {
  JenisLayanan,
  MenuKategori,
  MenuPos,
  MetodeBayar,
  ShiftKasir,
  SimpanTransaksiResult,
  TransaksiReceiptData,
} from "@/types/pos";

function mapPosError(message: string): { text: string; isNetworkLike: boolean } {
  const lower = message.toLowerCase();
  if (lower.includes("habis")) {
    return { text: message, isNetworkLike: false };
  }
  if (lower.includes("kurang dari total")) {
    return { text: message, isNetworkLike: false };
  }
  if (lower.includes("shift kasir tidak ditemukan") || lower.includes("sudah ditutup")) {
    return {
      text: "Shift kasir sudah ditutup atau tidak aktif. Silakan buka shift baru.",
      isNetworkLike: false,
    };
  }
  if (
    lower.includes("failed to fetch") ||
    lower.includes("network") ||
    lower.includes("timeout") ||
    lower.includes("fetch")
  ) {
    return {
      text: "Koneksi internet terputus saat menyimpan transaksi. Tekan Coba Lagi agar aman tanpa duplikasi.",
      isNetworkLike: true,
    };
  }
  return {
    text: message || "Gagal menyimpan transaksi. Silakan coba lagi.",
    isNetworkLike: false,
  };
}

function generateRequestId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function FastPosTerminal({
  initialMenus,
  initialShift,
  initialRecentReceipts,
  staffNama,
}: {
  initialMenus: MenuPos[];
  initialShift: ShiftKasir | null;
  initialRecentReceipts: TransaksiReceiptData[];
  staffNama: string;
}) {
  const router = useRouter();

  const [menus, setMenus] = useState<MenuPos[]>(initialMenus);
  const [activeShift, setActiveShift] = useState<ShiftKasir | null>(initialShift);
  const [recentReceipts, setRecentReceipts] =
    useState<TransaksiReceiptData[]>(initialRecentReceipts);

  // Filter menu
  const [kategori, setKategori] = useState<MenuKategori | "semua">("semua");
  const [search, setSearch] = useState("");
  const [refreshingMenus, setRefreshingMenus] = useState(false);
  const [busyMenuId, setBusyMenuId] = useState<number | null>(null);

  // Keranjang & pembayaran
  const [qtyMap, setQtyMap] = useState<Record<number, number>>({});
  const [layanan, setLayanan] = useState<JenisLayanan>("dine_in");
  const [metodeBayar, setMetodeBayar] = useState<MetodeBayar>("tunai");
  const [uangDiterimaInput, setUangDiterimaInput] = useState("");
  const [catatanOrder, setCatatanOrder] = useState("");

  // State pengiriman transaksi + guard idempotensi
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const pendingRequestIdRef = useRef<string | null>(null);
  const [retryAvailable, setRetryAvailable] = useState(false);

  // Quick open shift state
  const [kasAwalQuick, setKasAwalQuick] = useState("200000");
  const [openingShift, setOpeningShift] = useState(false);

  // UI feedback & modal struk
  const [feedback, setFeedback] = useState<{
    type: "ok" | "error";
    text: string;
  } | null>(null);
  const [activeReceipt, setActiveReceipt] = useState<TransaksiReceiptData | null>(
    null
  );

  function invalidatePendingRequest() {
    pendingRequestIdRef.current = null;
    setRetryAvailable(false);
  }

  const visibleMenus = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menus.filter((m) => {
      if (!m.aktif) return false;
      if (kategori !== "semua" && m.kategori !== kategori) return false;
      if (q && !m.nama.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [menus, kategori, search]);

  const cartItems = useMemo(
    () =>
      menus
        .filter((menu) => (qtyMap[menu.id] ?? 0) > 0 && menu.aktif)
        .map((menu) => ({ menu, qty: qtyMap[menu.id] })),
    [menus, qtyMap]
  );

  const hasUnavailableInCart = useMemo(
    () => cartItems.some((item) => !item.menu.tersedia),
    [cartItems]
  );

  const totalTagihan = useMemo(() => {
    if (hasUnavailableInCart) return 0;
    try {
      return hitungTotalKeranjang(
        cartItems.map((item) => ({
          harga: item.menu.harga,
          qty: item.qty,
          tersedia: item.menu.tersedia,
        }))
      );
    } catch {
      return 0;
    }
  }, [cartItems, hasUnavailableInCart]);

  const totalItemCount = useMemo(
    () => cartItems.reduce((acc, item) => acc + item.qty, 0),
    [cartItems]
  );

  const uangDiterimaNumber = useMemo(() => {
    const cleaned = uangDiterimaInput.replace(/[^\d]/g, "");
    return cleaned ? Number(cleaned) : 0;
  }, [uangDiterimaInput]);

  const payment = useMemo(
    () => hitungPembayaran(totalTagihan, metodeBayar, uangDiterimaNumber),
    [totalTagihan, metodeBayar, uangDiterimaNumber]
  );

  function addMenuItem(menu: MenuPos) {
    if (!menu.tersedia || !menu.aktif) return;
    invalidatePendingRequest();
    setFeedback(null);
    setQtyMap((prev) => ({ ...prev, [menu.id]: (prev[menu.id] ?? 0) + 1 }));
  }

  function updateCartQty(menuId: number, delta: number) {
    invalidatePendingRequest();
    setFeedback(null);
    setQtyMap((prev) => {
      const next = (prev[menuId] ?? 0) + delta;
      if (next <= 0) {
        const copy = { ...prev };
        delete copy[menuId];
        return copy;
      }
      return { ...prev, [menuId]: next };
    });
  }

  function clearCart() {
    invalidatePendingRequest();
    setQtyMap({});
    setUangDiterimaInput("");
    setCatatanOrder("");
    setFeedback(null);
  }

  async function refreshMenus() {
    setRefreshingMenus(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { data, error } = await supabase
        .from("menu_pos")
        .select("id, nama, deskripsi, kategori, harga, tersedia, aktif")
        .eq("aktif", true)
        .order("kategori", { ascending: true })
        .order("nama", { ascending: true });

      if (!error && data) {
        setMenus(data as MenuPos[]);
      }
    } finally {
      setRefreshingMenus(false);
    }
  }

  async function handleToggleHabis(menu: MenuPos) {
    setBusyMenuId(menu.id);
    setFeedback(null);
    try {
      const supabase = createSupabaseBrowserClient();
      const { data, error } = await supabase.rpc("toggle_status_menu", {
        p_menu_id: menu.id,
        p_tersedia: !menu.tersedia,
      });
      if (error || !data) {
        setFeedback({
          type: "error",
          text: error?.message ?? "Gagal mengubah status menu.",
        });
        return;
      }
      const updated = data as MenuPos;
      setMenus((prev) =>
        prev.map((m) =>
          m.id === updated.id ? { ...m, tersedia: updated.tersedia } : m
        )
      );
      if (!updated.tersedia) {
        invalidatePendingRequest();
        setQtyMap((prev) => {
          if (!prev[updated.id]) return prev;
          const copy = { ...prev };
          delete copy[updated.id];
          return copy;
        });
      }
      setFeedback({
        type: "ok",
        text: `"${menu.nama}" ditandai ${updated.tersedia ? "Tersedia" : "Habis"}.`,
      });
    } finally {
      setBusyMenuId(null);
    }
  }

  async function handleQuickOpenShift(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);
    const validated = validateBukaShiftInput({ kasAwalRaw: kasAwalQuick });
    if (!validated.ok) {
      setFeedback({ type: "error", text: validated.error });
      return;
    }

    setOpeningShift(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { data, error } = await supabase.rpc("buka_shift_kasir", {
        p_kas_awal: validated.data.kasAwal,
        p_catatan: "Dibuka langsung dari layar Fast POS",
      });
      if (error || !data) {
        setFeedback({
          type: "error",
          text: error?.message ?? "Gagal membuka shift kasir.",
        });
        return;
      }
      setActiveShift(data as ShiftKasir);
      setFeedback({
        type: "ok",
        text: `Shift #${(data as ShiftKasir).id} dibuka. Layar Fast POS siap digunakan.`,
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        text: "Kendala jaringan saat membuka shift. Coba lagi.",
      });
    } finally {
      setOpeningShift(false);
    }
  }

  async function handleCheckout() {
    if (!activeShift || submittingRef.current) return;
    setFeedback(null);

    const payloadCheck = buildRpcCartItems(qtyMap, menus);
    if (!payloadCheck.ok) {
      setFeedback({ type: "error", text: payloadCheck.error });
      return;
    }

    if (!payment.valid) {
      setFeedback({
        type: "error",
        text: payment.error ?? "Nominal pembayaran belum valid.",
      });
      return;
    }

    // Pakai ulang UUID jika user sedang retry jaringan agar tidak terjadi duplikasi
    const requestId = pendingRequestIdRef.current ?? generateRequestId();
    pendingRequestIdRef.current = requestId;

    submittingRef.current = true;
    setSubmitting(true);

    try {
      const supabase = createSupabaseBrowserClient();
      const snapshotItems = cartItems.map((c) => ({
        nama_menu_snapshot: c.menu.nama,
        harga_satuan: c.menu.harga,
        qty: c.qty,
        subtotal: c.menu.harga * c.qty,
      }));

      const { data, error } = await supabase.rpc("simpan_transaksi_pos", {
        p_shift_id: activeShift.id,
        p_jenis_layanan: layanan,
        p_metode_bayar: metodeBayar,
        p_uang_diterima:
          metodeBayar === "tunai" ? uangDiterimaNumber : totalTagihan,
        p_items: payloadCheck.items,
        p_client_request_id: requestId,
        p_catatan: catatanOrder.trim() || null,
      });

      if (error || !data) {
        const mapped = mapPosError(error?.message ?? "");
        setFeedback({ type: "error", text: mapped.text });
        setRetryAvailable(mapped.isNetworkLike);
        if (error?.message?.toLowerCase().includes("habis")) {
          void refreshMenus();
        }
        return;
      }

      const result = data as SimpanTransaksiResult;
      const receiptData: TransaksiReceiptData = {
        id: result.transaksi_id,
        kode_struk: result.kode_struk,
        shift_id: activeShift.id,
        kasir_nama: staffNama,
        jenis_layanan: layanan,
        metode_bayar: metodeBayar,
        total_tagihan: result.total_tagihan,
        uang_diterima: result.uang_diterima,
        uang_kembalian: result.uang_kembalian,
        catatan: catatanOrder.trim() || null,
        created_at: new Date().toISOString(),
        idempotent_replay: result.idempotent_replay,
        items: snapshotItems,
      };

      // Update total shift di state lokal jika bukan idempotent replay
      if (!result.idempotent_replay) {
        setActiveShift((prev) => {
          if (!prev) return prev;
          return metodeBayar === "tunai"
            ? {
                ...prev,
                total_tunai_sistem:
                  prev.total_tunai_sistem + result.total_tagihan,
              }
            : {
                ...prev,
                total_qris_sistem: prev.total_qris_sistem + result.total_tagihan,
              };
        });
        setRecentReceipts((prev) => [receiptData, ...prev].slice(0, 12));
      }

      setActiveReceipt(receiptData);
      invalidatePendingRequest();
      setQtyMap({});
      setUangDiterimaInput("");
      setCatatanOrder("");
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        text: "Koneksi terputus saat menghubungi server. Gunakan tombol Coba Lagi (aman tanpa duplikasi).",
      });
      setRetryAvailable(true);
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <>
      <div className="print-scope-hide space-y-5">
        {/* Header & Status Shift */}
        <section className="rounded-[10px] border border-rule bg-paper p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="inline-block rounded-[4px] bg-ok-bg px-2.5 py-0.5 text-xs font-bold text-ok">
                WBS 4.1–4.2 · Layar Fast POS Kasir Live
              </span>
              <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-ink">
                Kasir Harian Warteg Pak Sanam
              </h2>
            </div>

            {activeShift ? (
              <div className="flex flex-wrap items-center gap-3">
                <div className="rounded-[8px] border border-rule bg-cream px-3.5 py-2 text-xs">
                  <p className="font-bold text-ok">
                    Shift #{activeShift.id} Aktif
                  </p>
                  <p className="tabular-nums text-ink-soft">
                    Tunai{" "}
                    <strong className="text-ink">
                      {formatRupiah(activeShift.total_tunai_sistem)}
                    </strong>{" "}
                    · QRIS{" "}
                    <strong className="text-ink">
                      {formatRupiah(activeShift.total_qris_sistem)}
                    </strong>
                  </p>
                </div>
                <Link
                  href="/shift"
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-[6px] border border-rule bg-cream px-3.5 text-xs font-bold text-ink hover:bg-sand"
                >
                  <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                  Tutup Kasir
                </Link>
              </div>
            ) : null}
          </div>
        </section>

        {/* Notifikasi */}
        {feedback ? (
          <div
            role={feedback.type === "error" ? "alert" : "status"}
            className={`flex flex-wrap items-center justify-between gap-3 rounded-[8px] border px-4 py-3 text-sm font-medium ${
              feedback.type === "ok"
                ? "border-ok/30 bg-ok-bg text-ok"
                : "border-bad/30 bg-bad-bg text-bad"
            }`}
          >
            <span>{feedback.text}</span>
            <div className="flex items-center gap-2">
              {retryAvailable ? (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleCheckout()}
                  className="min-h-[36px] rounded-[6px] bg-bad px-3 text-xs font-bold text-paper hover:bg-bad/90 disabled:opacity-60"
                >
                  Coba Lagi (Aman)
                </button>
              ) : null}
              <button
                type="button"
                aria-label="Tutup pesan"
                onClick={() => setFeedback(null)}
                className="rounded-[4px] p-1 hover:bg-black/5"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : null}

        {/* Jika Belum Ada Shift Terbuka */}
        {!activeShift ? (
          <section className="rounded-[10px] border-2 border-accent/40 bg-paper p-6">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[8px] bg-warn-bg text-warn">
                <Wallet className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-lg font-extrabold text-ink">
                  Shift Kasir Belum Dibuka
                </h3>
                <p className="mt-1 max-w-xl text-sm text-ink-soft">
                  Sebelum mencatat transaksi Fast POS, masukkan modal uang
                  kembalian awal di laci kasir terlebih dahulu.
                </p>
              </div>
            </div>

            <form
              onSubmit={handleQuickOpenShift}
              className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end"
            >
              <div className="flex-1 sm:max-w-xs">
                <label
                  htmlFor="quick-kas-awal"
                  className="block text-xs font-bold text-ink"
                >
                  Modal Kas Awal (Rp)
                </label>
                <input
                  id="quick-kas-awal"
                  type="number"
                  min={0}
                  step={1000}
                  required
                  value={kasAwalQuick}
                  onChange={(e) => setKasAwalQuick(e.target.value)}
                  className="mt-1 min-h-[46px] w-full rounded-[6px] border border-edge bg-paper px-3.5 text-base font-extrabold tabular-nums text-ink"
                />
              </div>
              <button
                type="submit"
                disabled={openingShift}
                className="min-h-[46px] rounded-[6px] bg-accent px-5 text-sm font-bold text-paper hover:bg-accent-deep disabled:opacity-60"
              >
                {openingShift ? "Membuka..." : "Buka Shift & Mulai Kasir"}
              </button>
              <Link
                href="/shift"
                className="inline-flex min-h-[46px] items-center justify-center rounded-[6px] border border-rule bg-cream px-4 text-sm font-semibold text-ink hover:bg-sand"
              >
                Halaman Shift Lengkap
              </Link>
            </form>
          </section>
        ) : (
          /* Layar Utama Fast POS (Grid Menu + Panel Pembayaran) */
          <div className="grid gap-5 xl:grid-cols-[1fr_360px]">
            {/* Kiri: Katalog Menu Cepat */}
            <section className="rounded-[10px] border border-rule bg-paper p-4 sm:p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-soft"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    aria-label="Cari menu di layar kasir"
                    placeholder="Cari nama menu cepat..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="min-h-[44px] w-full rounded-[6px] border border-edge bg-cream pr-3 pl-9 text-sm text-ink placeholder:text-ink-soft"
                  />
                </div>
                <button
                  type="button"
                  disabled={refreshingMenus}
                  onClick={() => void refreshMenus()}
                  className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-[6px] border border-rule bg-cream px-3.5 text-xs font-bold text-ink hover:bg-sand disabled:opacity-60"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${refreshingMenus ? "animate-spin" : ""}`}
                    aria-hidden="true"
                  />
                  Segarkan Menu
                </button>
              </div>

              <div
                role="tablist"
                aria-label="Filter kategori POS"
                className="mt-3 flex flex-wrap gap-2 border-b border-rule pb-3"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={kategori === "semua"}
                  onClick={() => setKategori("semua")}
                  className={`min-h-[40px] rounded-[6px] border px-3.5 text-xs font-bold ${
                    kategori === "semua"
                      ? "border-accent bg-accent text-paper"
                      : "border-rule bg-cream text-ink hover:bg-sand"
                  }`}
                >
                  Semua
                </button>
                {MENU_KATEGORI_OPTIONS.map((kat) => (
                  <button
                    key={kat.value}
                    type="button"
                    role="tab"
                    aria-selected={kategori === kat.value}
                    onClick={() => setKategori(kat.value)}
                    className={`min-h-[40px] rounded-[6px] border px-3.5 text-xs font-bold ${
                      kategori === kat.value
                        ? "border-accent bg-accent text-paper"
                        : "border-rule bg-cream text-ink hover:bg-sand"
                    }`}
                  >
                    {kat.label}
                  </button>
                ))}
              </div>

              {visibleMenus.length === 0 ? (
                <p className="py-12 text-center text-sm text-ink-soft">
                  Tidak ada menu pada filter ini.
                </p>
              ) : (
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {visibleMenus.map((menu) => {
                    const qty = qtyMap[menu.id] ?? 0;
                    const isToggling = busyMenuId === menu.id;
                    return (
                      <div
                        key={menu.id}
                        className={`flex flex-col justify-between rounded-[10px] border p-3.5 transition-colors ${
                          !menu.tersedia
                            ? "border-rule bg-sand/60 opacity-80"
                            : qty > 0
                              ? "border-accent bg-cream"
                              : "border-rule bg-paper hover:border-edge"
                        }`}
                      >
                        <button
                          type="button"
                          disabled={!menu.tersedia}
                          onClick={() => addMenuItem(menu)}
                          className="min-h-[76px] text-left disabled:cursor-not-allowed"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-[11px] font-bold tracking-wide text-ink-soft uppercase">
                              {menu.kategori}
                            </span>
                            {!menu.tersedia ? (
                              <span className="rounded-[4px] bg-bad-bg px-2 py-0.5 text-[11px] font-bold text-bad">
                                Habis
                              </span>
                            ) : qty > 0 ? (
                              <span className="rounded-[4px] bg-accent px-2 py-0.5 text-[11px] font-bold tabular-nums text-paper">
                                {qty}×
                              </span>
                            ) : null}
                          </div>
                          <p className="mt-1 text-sm font-bold leading-snug text-ink">
                            {menu.nama}
                          </p>
                          <p className="mt-1 text-base font-extrabold tabular-nums text-accent">
                            {formatRupiah(menu.harga)}
                          </p>
                        </button>

                        <div className="mt-3 flex items-center justify-between border-t border-rule pt-2">
                          <button
                            type="button"
                            disabled={isToggling}
                            onClick={() => void handleToggleHabis(menu)}
                            className="text-[11px] font-semibold text-ink-soft underline decoration-edge underline-offset-2 hover:text-ink disabled:opacity-50"
                          >
                            {isToggling
                              ? "Memproses..."
                              : menu.tersedia
                                ? "Tandai Habis"
                                : "Aktifkan Lagi"}
                          </button>
                          <span
                            className={`text-[11px] font-medium ${
                              menu.tersedia ? "text-ink-soft" : "text-bad"
                            }`}
                          >
                            {menu.tersedia ? "Ketuk +1" : "Terkunci"}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Kanan: Keranjang & Pembayaran */}
            <aside className="flex flex-col justify-between rounded-[10px] border border-rule bg-paper p-4 sm:p-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-lg font-extrabold text-ink">
                    Ringkasan Tagihan
                  </h3>
                  {totalItemCount > 0 ? (
                    <button
                      type="button"
                      onClick={clearCart}
                      className="inline-flex items-center gap-1 text-xs font-bold text-bad hover:underline"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      Kosongkan
                    </button>
                  ) : null}
                </div>

                {/* Pilihan Layanan */}
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      invalidatePendingRequest();
                      setLayanan("dine_in");
                    }}
                    className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-[6px] border text-xs font-bold ${
                      layanan === "dine_in"
                        ? "border-ink bg-ink text-paper"
                        : "border-rule bg-cream text-ink hover:bg-sand"
                    }`}
                  >
                    <Store className="h-4 w-4" aria-hidden="true" />
                    Dine-In
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      invalidatePendingRequest();
                      setLayanan("take_away");
                    }}
                    className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-[6px] border text-xs font-bold ${
                      layanan === "take_away"
                        ? "border-ink bg-ink text-paper"
                        : "border-rule bg-cream text-ink hover:bg-sand"
                    }`}
                  >
                    <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                    Take-Away
                  </button>
                </div>

                {/* Daftar Item Keranjang */}
                <div className="nota-rule mt-4 pt-3">
                  {cartItems.length === 0 ? (
                    <p className="py-8 text-center text-sm text-ink-soft">
                      Keranjang masih kosong. Ketuk kartu menu di samping untuk
                      menambah pesanan.
                    </p>
                  ) : (
                    <ul className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
                      {cartItems.map(({ menu, qty }) => (
                        <li
                          key={menu.id}
                          className="flex items-center justify-between gap-2 rounded-[6px] border border-rule bg-cream px-3 py-2"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-ink">
                              {menu.nama}
                            </p>
                            <p className="text-[11px] tabular-nums text-ink-soft">
                              {formatRupiah(menu.harga)} × {qty} ={" "}
                              <strong className="text-ink">
                                {formatRupiah(menu.harga * qty)}
                              </strong>
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              aria-label={`Kurangi ${menu.nama}`}
                              onClick={() => updateCartQty(menu.id, -1)}
                              className="flex h-8 w-8 items-center justify-center rounded-[6px] border border-rule bg-paper text-ink hover:bg-sand"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-6 text-center text-xs font-extrabold tabular-nums">
                              {qty}
                            </span>
                            <button
                              type="button"
                              disabled={!menu.tersedia}
                              aria-label={`Tambah ${menu.nama}`}
                              onClick={() => updateCartQty(menu.id, 1)}
                              className="flex h-8 w-8 items-center justify-center rounded-[6px] border border-rule bg-paper text-ink hover:bg-sand disabled:opacity-40"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Hapus ${menu.nama}`}
                              onClick={() => updateCartQty(menu.id, -qty)}
                              className="flex h-8 w-8 items-center justify-center rounded-[6px] text-bad hover:bg-bad-bg"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {hasUnavailableInCart ? (
                  <p className="mt-2 flex items-center gap-1.5 rounded-[6px] bg-bad-bg px-3 py-2 text-xs font-semibold text-bad">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    Ada menu berstatus Habis di keranjang. Hapus dulu sebelum
                    bayar.
                  </p>
                ) : null}

                {/* Catatan Pesanan */}
                <div className="mt-3">
                  <label
                    htmlFor="catatan-order"
                    className="block text-[11px] font-bold text-ink-soft"
                  >
                    Catatan Pesanan (Opsional)
                  </label>
                  <input
                    id="catatan-order"
                    type="text"
                    maxLength={120}
                    placeholder="Contoh: sambal dipisah, nasi setengah"
                    value={catatanOrder}
                    onChange={(e) => {
                      invalidatePendingRequest();
                      setCatatanOrder(e.target.value);
                    }}
                    className="mt-1 min-h-[40px] w-full rounded-[6px] border border-edge bg-cream px-3 text-xs text-ink"
                  />
                </div>
              </div>

              {/* Total & Pembayaran */}
              <div className="nota-rule mt-4 pt-4">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-bold text-ink-soft">
                    Total ({totalItemCount} item)
                  </span>
                  <span className="text-2xl font-extrabold tabular-nums text-ink">
                    {formatRupiah(totalTagihan)}
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      invalidatePendingRequest();
                      setMetodeBayar("tunai");
                    }}
                    className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-[6px] border text-xs font-bold ${
                      metodeBayar === "tunai"
                        ? "border-accent bg-accent text-paper"
                        : "border-rule bg-cream text-ink hover:bg-sand"
                    }`}
                  >
                    <Wallet className="h-4 w-4" aria-hidden="true" />
                    Tunai
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      invalidatePendingRequest();
                      setMetodeBayar("qris");
                    }}
                    className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-[6px] border text-xs font-bold ${
                      metodeBayar === "qris"
                        ? "border-accent bg-accent text-paper"
                        : "border-rule bg-cream text-ink hover:bg-sand"
                    }`}
                  >
                    <QrCode className="h-4 w-4" aria-hidden="true" />
                    QRIS Statis
                  </button>
                </div>

                {metodeBayar === "tunai" ? (
                  <div className="mt-3">
                    <label
                      htmlFor="pos-uang-diterima"
                      className="block text-xs font-bold text-ink-soft"
                    >
                      Uang Tunai Diterima (Rp)
                    </label>
                    <input
                      id="pos-uang-diterima"
                      type="number"
                      min={0}
                      step={1000}
                      placeholder="Masukkan nominal uang"
                      value={uangDiterimaInput}
                      onChange={(e) => {
                        invalidatePendingRequest();
                        setUangDiterimaInput(e.target.value);
                      }}
                      className="mt-1 min-h-[46px] w-full rounded-[6px] border border-edge bg-paper px-3.5 text-lg font-extrabold tabular-nums text-ink"
                    />
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {totalTagihan > 0 ? (
                        <button
                          type="button"
                          onClick={() => {
                            invalidatePendingRequest();
                            setUangDiterimaInput(String(totalTagihan));
                          }}
                          className="min-h-[34px] rounded-[4px] border border-ok/40 bg-ok-bg px-2.5 text-xs font-bold text-ok"
                        >
                          Uang Pas
                        </button>
                      ) : null}
                      {[20000, 50000, 100000].map((pecahan) => (
                        <button
                          key={pecahan}
                          type="button"
                          onClick={() => {
                            invalidatePendingRequest();
                            setUangDiterimaInput(String(pecahan));
                          }}
                          className="min-h-[34px] rounded-[4px] border border-rule bg-cream px-2.5 text-xs font-bold text-ink hover:bg-sand"
                        >
                          {formatRupiah(pecahan)}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="mt-3 rounded-[6px] border border-rule bg-cream p-3 text-xs leading-relaxed text-ink-soft">
                    Pastikan pelanggan sudah memindai dan menyelesaikan
                    pembayaran <strong className="text-ink">QRIS Statis</strong>{" "}
                    Warteg Pak Sanam senilai{" "}
                    <strong className="tabular-nums text-ink">
                      {formatRupiah(totalTagihan)}
                    </strong>{" "}
                    sebelum menyimpan transaksi.
                  </div>
                )}

                {/* Indikator Kembalian / Error Nominal */}
                <div
                  className={`mt-3 rounded-[6px] p-3 text-sm ${
                    totalTagihan === 0
                      ? "bg-sand text-ink-soft"
                      : payment.valid
                        ? "bg-ok-bg text-ok"
                        : "bg-bad-bg text-bad"
                  }`}
                >
                  {totalTagihan === 0 ? (
                    <span className="text-xs">
                      Pilih minimal 1 menu tersedia untuk mulai transaksi.
                    </span>
                  ) : payment.valid ? (
                    <div className="flex items-center justify-between font-extrabold tabular-nums">
                      <span>Kembalian</span>
                      <span>{formatRupiah(payment.uangKembalian)}</span>
                    </div>
                  ) : (
                    <span className="text-xs font-bold">{payment.error}</span>
                  )}
                </div>

                <button
                  type="button"
                  disabled={
                    submitting ||
                    totalTagihan === 0 ||
                    hasUnavailableInCart ||
                    !payment.valid
                  }
                  onClick={() => void handleCheckout()}
                  className="mt-3 flex min-h-[50px] w-full items-center justify-center gap-2 rounded-[6px] bg-accent px-4 py-3 text-sm font-extrabold text-paper transition-colors hover:bg-accent-deep disabled:bg-edge/50 disabled:text-paper/80"
                >
                  <Printer className="h-4 w-4" aria-hidden="true" />
                  {submitting
                    ? "Menyimpan Transaksi..."
                    : "Bayar & Terbitkan Struk"}
                </button>
              </div>
            </aside>
          </div>
        )}

        {/* Riwayat Transaksi Shift Ini */}
        {activeShift ? (
          <section className="rounded-[10px] border border-rule bg-paper p-5">
            <div className="flex items-center justify-between border-b border-rule pb-3">
              <div>
                <h3 className="text-base font-extrabold text-ink">
                  Transaksi Terakhir pada Shift #{activeShift.id}
                </h3>
                <p className="text-xs text-ink-soft">
                  Klik <strong>Cetak</strong> untuk membuka ulang struk
                  transaksi.
                </p>
              </div>
              <span className="rounded-[4px] bg-sand px-2.5 py-1 text-xs font-bold tabular-nums text-ink">
                {recentReceipts.length} tampil
              </span>
            </div>

            {recentReceipts.length === 0 ? (
              <p className="py-8 text-center text-sm text-ink-soft">
                Belum ada transaksi tercatat pada shift ini.
              </p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[600px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-ink/20 text-xs font-bold tracking-wide text-ink-soft uppercase">
                      <th className="px-3 py-2">Kode Struk</th>
                      <th className="px-3 py-2">Waktu</th>
                      <th className="px-3 py-2">Layanan</th>
                      <th className="px-3 py-2">Metode</th>
                      <th className="px-3 py-2 text-right">Total</th>
                      <th className="px-3 py-2 text-center">Struk</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-rule">
                    {recentReceipts.map((trx) => (
                      <tr key={trx.id} className="hover:bg-cream/60">
                        <td className="px-3 py-2.5 font-mono text-xs font-bold text-ink">
                          {trx.kode_struk}
                        </td>
                        <td className="px-3 py-2.5 text-xs text-ink-soft">
                          {formatJamJakarta(trx.created_at)}
                        </td>
                        <td className="px-3 py-2.5 text-xs text-ink">
                          {trx.jenis_layanan === "dine_in"
                            ? "Dine-In"
                            : "Take-Away"}
                        </td>
                        <td className="px-3 py-2.5 text-xs font-semibold">
                          <span
                            className={`rounded-[4px] px-2 py-0.5 ${
                              trx.metode_bayar === "tunai"
                                ? "bg-sand text-ink"
                                : "bg-ok-bg text-ok"
                            }`}
                          >
                            {labelMetodeBayar(trx.metode_bayar)}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-right font-bold tabular-nums text-ink">
                          {formatRupiah(trx.total_tagihan)}
                        </td>
                        <td className="px-3 py-2.5 text-center">
                          <button
                            type="button"
                            onClick={() => setActiveReceipt(trx)}
                            className="inline-flex min-h-[34px] items-center gap-1 rounded-[6px] border border-rule bg-cream px-2.5 text-xs font-bold text-ink hover:bg-sand"
                          >
                            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                            Cetak
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        ) : null}
      </div>

      {activeReceipt ? (
        <ReceiptModal
          receipt={activeReceipt}
          onClose={() => setActiveReceipt(null)}
        />
      ) : null}
    </>
  );
}
