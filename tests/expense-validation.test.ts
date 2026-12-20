import { describe, expect, it } from "vitest";
import {
  isValidIsoDate,
  sanitizeDateRange,
  validatePengeluaranInput,
} from "@/lib/expense-validation";

describe("Validasi Modul Pengeluaran & Filter Arus Kas (WBS 5.1–5.3)", () => {
  it("menerima input pengeluaran valid termasuk format titik ribuan", () => {
    const res = validatePengeluaranInput({
      tanggal: "2026-12-20",
      kategori: "bahan_baku",
      keterangan: "  Belanja ayam 5 kg pasar subuh  ",
      nominalRaw: "175.000",
    });

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data).toEqual({
        tanggal: "2026-12-20",
        kategori: "bahan_baku",
        keterangan: "Belanja ayam 5 kg pasar subuh",
        nominal: 175000,
      });
    }
  });

  it("menolak nominal nol, negatif, kosong, atau non-numerik", () => {
    expect(
      validatePengeluaranInput({
        tanggal: "2026-12-20",
        kategori: "gas",
        keterangan: "Gas 3 kg",
        nominalRaw: 0,
      }).ok
    ).toBe(false);
    expect(
      validatePengeluaranInput({
        tanggal: "2026-12-20",
        kategori: "gas",
        keterangan: "Gas 3 kg",
        nominalRaw: -22000,
      }).ok
    ).toBe(false);
    expect(
      validatePengeluaranInput({
        tanggal: "2026-12-20",
        kategori: "gas",
        keterangan: "Gas 3 kg",
        nominalRaw: "",
      }).ok
    ).toBe(false);
    expect(
      validatePengeluaranInput({
        tanggal: "2026-12-20",
        kategori: "gas",
        keterangan: "Gas 3 kg",
        nominalRaw: "dua puluh ribu",
      }).ok
    ).toBe(false);
  });

  it("menolak kategori ilegal atau tanggal tidak valid", () => {
    expect(
      validatePengeluaranInput({
        tanggal: "2026-02-30",
        kategori: "bahan_baku",
        keterangan: "Beras 10 kg",
        nominalRaw: 140000,
      }).ok
    ).toBe(false);
    expect(
      validatePengeluaranInput({
        tanggal: "2026-12-20",
        kategori: "pajak_korporasi",
        keterangan: "Test",
        nominalRaw: 10000,
      }).ok
    ).toBe(false);
  });

  it("memvalidasi dan menukar rentang tanggal jika mulai > selesai", () => {
    expect(isValidIsoDate("2026-12-20")).toBe(true);
    expect(isValidIsoDate("2026-13-01")).toBe(false);
    expect(
      sanitizeDateRange("2026-12-20", "2026-12-01", "2026-12-01", "2026-12-20")
    ).toEqual({ mulai: "2026-12-01", selesai: "2026-12-20" });
    expect(
      sanitizeDateRange("bukan-tanggal", undefined, "2026-12-01", "2026-12-20")
    ).toEqual({ mulai: "2026-12-01", selesai: "2026-12-20" });
  });
});
