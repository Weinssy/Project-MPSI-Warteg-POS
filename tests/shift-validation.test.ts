import { describe, expect, it } from "vitest";
import {
  buildRpcCartItems,
  validateBukaShiftInput,
  validateTutupShiftInput,
} from "@/lib/shift-validation";
import type { MenuPos } from "@/types/pos";

const SAMPLE_MENUS: MenuPos[] = [
  {
    id: 1,
    nama: "Nasi Putih Pulen",
    deskripsi: null,
    kategori: "nasi",
    harga: 6000,
    tersedia: true,
    aktif: true,
  },
  {
    id: 2,
    nama: "Ayam Bakar",
    deskripsi: null,
    kategori: "lauk",
    harga: 18000,
    tersedia: false,
    aktif: true,
  },
  {
    id: 3,
    nama: "Es Teh",
    deskripsi: null,
    kategori: "minuman",
    harga: 4000,
    tersedia: true,
    aktif: false,
  },
];

describe("Validasi Buka/Tutup Shift & Payload Fast POS (WBS 4.1–4.3)", () => {
  it("menerima modal kas awal nol atau positif termasuk format titik ribuan", () => {
    expect(validateBukaShiftInput({ kasAwalRaw: 0 })).toEqual({
      ok: true,
      data: { kasAwal: 0, catatan: null },
    });
    expect(
      validateBukaShiftInput({ kasAwalRaw: "200.000", catatan: "  Modal pagi  " })
    ).toEqual({
      ok: true,
      data: { kasAwal: 200000, catatan: "Modal pagi" },
    });
  });

  it("menolak kas awal atau kas fisik negatif / kosong", () => {
    expect(validateBukaShiftInput({ kasAwalRaw: -10000 }).ok).toBe(false);
    expect(validateBukaShiftInput({ kasAwalRaw: "" }).ok).toBe(false);
    expect(validateTutupShiftInput({ kasFisikRaw: -500 }).ok).toBe(false);
    expect(validateTutupShiftInput({ kasFisikRaw: "abc" }).ok).toBe(false);
  });

  it("membangun payload items RPC hanya untuk menu aktif dan tersedia", () => {
    const ok = buildRpcCartItems({ 1: 2 }, SAMPLE_MENUS);
    expect(ok).toEqual({ ok: true, items: [{ menu_id: 1, qty: 2 }] });
  });

  it("menolak payload RPC jika terdapat menu berstatus Habis atau nonaktif", () => {
    const habis = buildRpcCartItems({ 1: 1, 2: 1 }, SAMPLE_MENUS);
    expect(habis.ok).toBe(false);
    if (!habis.ok) expect(habis.error).toContain("Habis");

    const nonaktif = buildRpcCartItems({ 3: 1 }, SAMPLE_MENUS);
    expect(nonaktif.ok).toBe(false);

    const kosong = buildRpcCartItems({}, SAMPLE_MENUS);
    expect(kosong.ok).toBe(false);
  });
});
