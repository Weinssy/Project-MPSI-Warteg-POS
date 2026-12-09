"use client";

import { useMemo, useState } from "react";
import { Minus, Plus, RotateCcw, Store, ShoppingBag } from "lucide-react";
import { BASELINE_MENU_POS } from "@/data/baseline-menu";
import {
  formatRupiah,
  hitungPembayaran,
  hitungTotalKeranjang,
} from "@/lib/pos-math";
import type {
  JenisLayanan,
  MenuKategori,
  MenuPos,
  MetodeBayar,
} from "@/types/pos";

const KATEGORI_LIST: Array<{ value: MenuKategori | "semua"; label: string }> = [
  { value: "semua", label: "Semua" },
  { value: "paket", label: "Paket" },
  { value: "nasi", label: "Nasi" },
  { value: "lauk", label: "Lauk" },
  { value: "sayur", label: "Sayur" },
  { value: "minuman", label: "Minuman" },
];

export function Week1WireframePreview() {
  const [menus, setMenus] = useState<MenuPos[]>(BASELINE_MENU_POS);
  const [kategori, setKategori] = useState<MenuKategori | "semua">("semua");
  const [qtyMap, setQtyMap] = useState<Record<number, number>>({
    10: 1,
    7: 1,
  });
  const [layanan, setLayanan] = useState<JenisLayanan>("dine_in");
  const [metodeBayar, setMetodeBayar] = useState<MetodeBayar>("tunai");
  const [uangDiterima, setUangDiterima] = useState<number>(30000);

  const visibleMenus = useMemo(
    () =>
      kategori === "semua"
        ? menus
        : menus.filter((item) => item.kategori === kategori),
    [menus, kategori]
  );

  const cartItems = useMemo(
    () =>
      menus
        .filter((menu) => (qtyMap[menu.id] ?? 0) > 0 && menu.tersedia)
        .map((menu) => ({ menu, qty: qtyMap[menu.id] })),
    [menus, qtyMap]
  );

  const totalTagihan = useMemo(
    () =>
      hitungTotalKeranjang(
        cartItems.map((item) => ({
          harga: item.menu.harga,
          qty: item.qty,
          tersedia: item.menu.tersedia,
        }))
      ),
    [cartItems]
  );

  const payment = useMemo(
    () => hitungPembayaran(totalTagihan, metodeBayar, uangDiterima),
    [totalTagihan, metodeBayar, uangDiterima]
  );

  function addItem(menu: MenuPos) {
    if (!menu.tersedia) return;
    setQtyMap((prev) => ({ ...prev, [menu.id]: (prev[menu.id] ?? 0) + 1 }));
  }

  function updateQty(menuId: number, delta: number) {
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

  function toggleHabis(menuId: number) {
    setMenus((prev) =>
      prev.map((m) => (m.id === menuId ? { ...m, tersedia: !m.tersedia } : m))
    );
    setQtyMap((prev) => {
      const copy = { ...prev };
      delete copy[menuId];
      return copy;
    });
  }

  function resetWireframe() {
    setMenus(BASELINE_MENU_POS);
    setQtyMap({});
    setUangDiterima(0);
  }

  return (
    <section
      id="pos"
      aria-labelledby="wireframe-heading"
      className="rounded-[10px] border border-rule bg-paper p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-rule pb-4">
        <div>
          <span className="inline-block rounded-[4px] bg-warn-bg px-2 py-0.5 text-xs font-bold text-warn">
            WBS 2.2 · Pratinjau Wireframe Interaktif Minggu 1 (Simulasi Lokal)
          </span>
          <h2
            id="wireframe-heading"
            className="mt-1.5 text-xl font-extrabold tracking-tight text-ink"
          >
            Purwarupa Layar Fast POS Kasir (1-Ketuk Ramah Layar Sentuh)
          </h2>
          <p className="mt-1 text-sm text-ink-soft">
            Uji alur tap menu, simulasi tombol <strong>Habis</strong> (otomatis
            terkunci), pilihan <em>dine-in/take-away</em>, dan kalkulasi
            kembalian tunai vs QRIS. Penyimpanan transaksi live ke Supabase
            RPC diaktifkan pada <strong>Minggu 3</strong>.
          </p>
        </div>
        <button
          type="button"
          onClick={resetWireframe}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-[6px] border border-rule bg-cream px-3.5 py-2 text-sm font-semibold text-ink hover:bg-sand"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Reset Simulasi
        </button>
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_340px]">
        {/* Kiri: Filter Kategori & Grid Tombol Menu Cepat */}
        <div>
          <div
            role="tablist"
            aria-label="Filter kategori menu"
            className="flex flex-wrap gap-2"
          >
            {KATEGORI_LIST.map((kat) => {
              const active = kategori === kat.value;
              return (
                <button
                  key={kat.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setKategori(kat.value)}
                  className={`min-h-[40px] rounded-[6px] border px-3.5 text-sm font-semibold transition-colors ${
                    active
                      ? "border-accent bg-accent text-paper"
                      : "border-rule bg-cream text-ink hover:bg-sand"
                  }`}
                >
                  {kat.label}
                </button>
              );
            })}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {visibleMenus.map((menu) => {
              const qty = qtyMap[menu.id] ?? 0;
              return (
                <div
                  key={menu.id}
                  className={`flex flex-col justify-between rounded-[10px] border p-3.5 transition-colors ${
                    menu.tersedia
                      ? qty > 0
                        ? "border-accent bg-cream"
                        : "border-rule bg-paper"
                      : "border-rule bg-sand/60 opacity-75"
                  }`}
                >
                  <button
                    type="button"
                    disabled={!menu.tersedia}
                    onClick={() => addItem(menu)}
                    className="min-h-[68px] text-left disabled:cursor-not-allowed"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-bold tracking-wide text-ink-soft uppercase">
                        {menu.kategori}
                      </span>
                      {!menu.tersedia ? (
                        <span className="rounded-[4px] bg-bad-bg px-2 py-0.5 text-[11px] font-bold text-bad">
                          Habis
                        </span>
                      ) : qty > 0 ? (
                        <span className="rounded-[4px] bg-accent px-2 py-0.5 text-[11px] font-bold text-paper">
                          {qty}×
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-1 text-sm font-bold text-ink">
                      {menu.nama}
                    </p>
                    <p className="mt-1 text-base font-extrabold text-accent">
                      {formatRupiah(menu.harga)}
                    </p>
                  </button>

                  <div className="mt-3 flex items-center justify-between border-t border-rule pt-2.5">
                    <button
                      type="button"
                      onClick={() => toggleHabis(menu.id)}
                      className="text-xs font-semibold text-ink-soft underline decoration-edge underline-offset-2 hover:text-ink"
                    >
                      {menu.tersedia ? "Tandai Habis" : "Aktifkan Lagi"}
                    </button>
                    {menu.tersedia ? (
                      <span className="text-[11px] text-ink-soft">
                        Ketuk kartu +1
                      </span>
                    ) : (
                      <span className="text-[11px] font-medium text-bad">
                        Terkunci
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Kanan: Panel Keranjang & Kalkulasi Struk */}
        <div className="flex flex-col justify-between rounded-[10px] border border-rule bg-cream p-4">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-ink">
                Ringkasan Struk
              </h3>
              <span className="text-xs font-semibold text-ink-soft">
                {cartItems.reduce((acc, item) => acc + item.qty, 0)} item
              </span>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setLayanan("dine_in")}
                className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-[6px] border text-xs font-bold ${
                  layanan === "dine_in"
                    ? "border-ink bg-ink text-paper"
                    : "border-rule bg-paper text-ink"
                }`}
              >
                <Store className="h-3.5 w-3.5" aria-hidden="true" />
                Dine-In
              </button>
              <button
                type="button"
                onClick={() => setLayanan("take_away")}
                className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-[6px] border text-xs font-bold ${
                  layanan === "take_away"
                    ? "border-ink bg-ink text-paper"
                    : "border-rule bg-paper text-ink"
                }`}
              >
                <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                Take-Away
              </button>
            </div>

            <div className="nota-rule mt-4 pt-3">
              {cartItems.length === 0 ? (
                <p className="py-6 text-center text-sm text-ink-soft">
                  Ketuk menu di sebelah kiri untuk menambahkan pesanan.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {cartItems.map(({ menu, qty }) => (
                    <li
                      key={menu.id}
                      className="flex items-center justify-between gap-2 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-ink">
                          {menu.nama}
                        </p>
                        <p className="text-xs text-ink-soft">
                          {formatRupiah(menu.harga)} × {qty}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label={`Kurangi ${menu.nama}`}
                          onClick={() => updateQty(menu.id, -1)}
                          className="flex h-8 w-8 items-center justify-center rounded-[6px] border border-rule bg-paper text-ink hover:bg-sand"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-5 text-center text-xs font-bold">
                          {qty}
                        </span>
                        <button
                          type="button"
                          aria-label={`Tambah ${menu.nama}`}
                          onClick={() => updateQty(menu.id, 1)}
                          className="flex h-8 w-8 items-center justify-center rounded-[6px] border border-rule bg-paper text-ink hover:bg-sand"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="nota-rule mt-4 pt-4">
            <div className="flex items-baseline justify-between">
              <span className="text-sm font-semibold text-ink-soft">
                Total Tagihan
              </span>
              <span className="text-2xl font-extrabold text-ink">
                {formatRupiah(totalTagihan)}
              </span>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMetodeBayar("tunai")}
                className={`min-h-[42px] rounded-[6px] border text-xs font-bold ${
                  metodeBayar === "tunai"
                    ? "border-accent bg-accent text-paper"
                    : "border-rule bg-paper text-ink"
                }`}
              >
                Tunai
              </button>
              <button
                type="button"
                onClick={() => setMetodeBayar("qris")}
                className={`min-h-[42px] rounded-[6px] border text-xs font-bold ${
                  metodeBayar === "qris"
                    ? "border-accent bg-accent text-paper"
                    : "border-rule bg-paper text-ink"
                }`}
              >
                QRIS Statis
              </button>
            </div>

            {metodeBayar === "tunai" ? (
              <div className="mt-3">
                <label
                  htmlFor="uang-diterima"
                  className="block text-xs font-semibold text-ink-soft"
                >
                  Uang Tunai Diterima (Rp)
                </label>
                <input
                  id="uang-diterima"
                  type="number"
                  min={0}
                  step={1000}
                  value={uangDiterima}
                  onChange={(e) =>
                    setUangDiterima(Math.max(0, Number(e.target.value) || 0))
                  }
                  className="mt-1 w-full rounded-[6px] border border-edge bg-paper px-3 py-2.5 text-base font-bold text-ink"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {[20000, 50000, 100000].map((pecahan) => (
                    <button
                      key={pecahan}
                      type="button"
                      onClick={() => setUangDiterima(pecahan)}
                      className="rounded-[4px] border border-rule bg-paper px-2.5 py-1 text-xs font-semibold text-ink hover:bg-sand"
                    >
                      {formatRupiah(pecahan)}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <p className="mt-3 rounded-[6px] border border-rule bg-paper p-2.5 text-xs text-ink-soft">
                Pembayaran QRIS dicatat pas sebesar{" "}
                <strong className="text-ink">
                  {formatRupiah(totalTagihan)}
                </strong>{" "}
                setelah pelanggan memindai QRIS statis Warteg Pak Sanam.
              </p>
            )}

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
                <span>Pilih minimal 1 menu untuk simulasi bayar.</span>
              ) : payment.valid ? (
                <div className="flex items-center justify-between font-bold">
                  <span>Kembalian</span>
                  <span>{formatRupiah(payment.uangKembalian)}</span>
                </div>
              ) : (
                <span className="font-semibold">{payment.error}</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
