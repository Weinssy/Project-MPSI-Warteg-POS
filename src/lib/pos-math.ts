import type { MetodeBayar } from "@/types/pos";

export interface LineItemInput {
  harga: number;
  qty: number;
  tersedia?: boolean;
}

export interface PaymentCalculation {
  valid: boolean;
  totalTagihan: number;
  uangDiterima: number;
  uangKembalian: number;
  error?: string;
}

export interface ShiftReconciliation {
  ekspektasiKasLaci: number;
  selisihKas: number;
  statusSelisih: "pas" | "lebih" | "kurang";
  totalOmzet: number;
}

export function formatRupiah(nominal: number): string {
  const safe = Number.isFinite(nominal) ? Math.trunc(nominal) : 0;
  const sign = safe < 0 ? "-" : "";
  const formatted = new Intl.NumberFormat("id-ID").format(Math.abs(safe));
  return `${sign}Rp${formatted}`;
}

export function hitungTotalKeranjang(items: LineItemInput[]): number {
  let total = 0;
  for (const item of items) {
    if (item.tersedia === false) {
      throw new Error("Item berstatus Habis tidak boleh dihitung ke keranjang.");
    }
    if (!Number.isInteger(item.harga) || item.harga <= 0) {
      throw new Error("Harga satuan menu harus bilangan bulat positif.");
    }
    if (!Number.isInteger(item.qty) || item.qty <= 0) {
      throw new Error("Jumlah porsi item harus bilangan bulat positif.");
    }
    total += item.harga * item.qty;
  }
  return total;
}

export function hitungPembayaran(
  totalTagihan: number,
  metodeBayar: MetodeBayar,
  uangDiterimaInput: number
): PaymentCalculation {
  if (!Number.isInteger(totalTagihan) || totalTagihan <= 0) {
    return {
      valid: false,
      totalTagihan: 0,
      uangDiterima: 0,
      uangKembalian: 0,
      error: "Total tagihan harus lebih dari Rp0.",
    };
  }

  if (metodeBayar === "qris") {
    return {
      valid: true,
      totalTagihan,
      uangDiterima: totalTagihan,
      uangKembalian: 0,
    };
  }

  if (!Number.isInteger(uangDiterimaInput) || uangDiterimaInput < totalTagihan) {
    return {
      valid: false,
      totalTagihan,
      uangDiterima: uangDiterimaInput,
      uangKembalian: 0,
      error: `Uang tunai kurang ${formatRupiah(totalTagihan - Math.max(0, uangDiterimaInput))}.`,
    };
  }

  return {
    valid: true,
    totalTagihan,
    uangDiterima: uangDiterimaInput,
    uangKembalian: uangDiterimaInput - totalTagihan,
  };
}

export function hitungRekonsiliasiShift(params: {
  kasAwal: number;
  totalTunaiSistem: number;
  totalQrisSistem: number;
  kasFisikAkhir: number;
}): ShiftReconciliation {
  const { kasAwal, totalTunaiSistem, totalQrisSistem, kasFisikAkhir } = params;
  if (kasAwal < 0 || totalTunaiSistem < 0 || totalQrisSistem < 0 || kasFisikAkhir < 0) {
    throw new Error("Nominal rekonsiliasi shift tidak boleh bernilai negatif.");
  }

  const ekspektasiKasLaci = kasAwal + totalTunaiSistem;
  const selisihKas = kasFisikAkhir - ekspektasiKasLaci;
  const statusSelisih =
    selisihKas === 0 ? "pas" : selisihKas > 0 ? "lebih" : "kurang";

  return {
    ekspektasiKasLaci,
    selisihKas,
    statusSelisih,
    totalOmzet: totalTunaiSistem + totalQrisSistem,
  };
}
