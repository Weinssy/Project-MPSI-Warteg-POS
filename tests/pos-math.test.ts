import { describe, expect, it } from "vitest";
import {
  formatRupiah,
  hitungPembayaran,
  hitungRekonsiliasiShift,
  hitungTotalKeranjang,
} from "@/lib/pos-math";

describe("Kalkulasi Fast POS Warteg Pak Sanam", () => {
  it("memformat nominal Rupiah dengan benar", () => {
    expect(formatRupiah(23000)).toBe("Rp23.000");
    expect(formatRupiah(0)).toBe("Rp0");
    expect(formatRupiah(-5000)).toBe("-Rp5.000");
  });

  it("menghitung subtotal keranjang multi-item dengan akurat", () => {
    const total = hitungTotalKeranjang([
      { harga: 6000, qty: 2, tersedia: true },
      { harga: 18000, qty: 1, tersedia: true },
      { harga: 4000, qty: 2, tersedia: true },
    ]);
    expect(total).toBe(38000);
  });

  it("menolak item berstatus Habis (kriteria penerimaan #2)", () => {
    expect(() =>
      hitungTotalKeranjang([{ harga: 18000, qty: 1, tersedia: false }])
    ).toThrow(/Habis/);
  });

  it("menolak pembayaran tunai jika uang diterima kurang dari total tagihan (kriteria penerimaan #3)", () => {
    const hasil = hitungPembayaran(25000, "tunai", 20000);
    expect(hasil.valid).toBe(false);
    expect(hasil.error).toContain("Rp5.000");
  });

  it("menghitung kembalian tunai dan QRIS tepat nol selisih", () => {
    const tunai = hitungPembayaran(23000, "tunai", 50000);
    expect(tunai).toEqual({
      valid: true,
      totalTagihan: 23000,
      uangDiterima: 50000,
      uangKembalian: 27000,
    });

    const qris = hitungPembayaran(23000, "qris", 0);
    expect(qris).toEqual({
      valid: true,
      totalTagihan: 23000,
      uangDiterima: 23000,
      uangKembalian: 0,
    });
  });

  it("menghitung ekspektasi kas laci dan selisih shift closing (kriteria penerimaan #5)", () => {
    const pas = hitungRekonsiliasiShift({
      kasAwal: 200000,
      totalTunaiSistem: 450000,
      totalQrisSistem: 180000,
      kasFisikAkhir: 650000,
    });
    expect(pas.ekspektasiKasLaci).toBe(650000);
    expect(pas.selisihKas).toBe(0);
    expect(pas.statusSelisih).toBe("pas");
    expect(pas.totalOmzet).toBe(630000);

    const kurang = hitungRekonsiliasiShift({
      kasAwal: 200000,
      totalTunaiSistem: 450000,
      totalQrisSistem: 180000,
      kasFisikAkhir: 642000,
    });
    expect(kurang.selisihKas).toBe(-8000);
    expect(kurang.statusSelisih).toBe("kurang");
  });
});
