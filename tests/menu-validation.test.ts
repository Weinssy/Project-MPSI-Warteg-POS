import { describe, expect, it } from "vitest";
import { validateMenuFormInput } from "@/lib/menu-validation";

describe("Validasi Master Menu POS (WBS 3.2 & Mitigasi R-05)", () => {
  it("menerima input menu satuan yang valid", () => {
    const res = validateMenuFormInput({
      nama: "  Rendang Daging Sapi  ",
      kategori: "lauk",
      hargaRaw: "18000",
      deskripsi: "Daging sapi empuk bumbu rendang",
    });

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data).toEqual({
        nama: "Rendang Daging Sapi",
        kategori: "lauk",
        harga: 18000,
        deskripsi: "Daging sapi empuk bumbu rendang",
      });
    }
  });

  it("menolak nama menu kurang dari 2 karakter", () => {
    const res = validateMenuFormInput({
      nama: "A",
      kategori: "lauk",
      hargaRaw: 5000,
    });
    expect(res.ok).toBe(false);
  });

  it("menolak harga bernilai nol atau negatif (mitigasi R-05)", () => {
    expect(
      validateMenuFormInput({
        nama: "Sayur Asem",
        kategori: "sayur",
        hargaRaw: 0,
      }).ok
    ).toBe(false);

    expect(
      validateMenuFormInput({
        nama: "Sayur Asem",
        kategori: "sayur",
        hargaRaw: -5000,
      }).ok
    ).toBe(false);
  });

  it("menolak kategori di luar daftar yang diizinkan skema database", () => {
    const res = validateMenuFormInput({
      nama: "Paket Prasmanan",
      kategori: "katering_h1",
      hargaRaw: 25000,
    });
    expect(res.ok).toBe(false);
  });
});
