import { z } from "zod";
import type { MenuKategori } from "@/types/pos";

export const MENU_KATEGORI_OPTIONS: Array<{
  value: MenuKategori;
  label: string;
}> = [
  { value: "paket", label: "Paket" },
  { value: "nasi", label: "Nasi" },
  { value: "lauk", label: "Lauk" },
  { value: "sayur", label: "Sayur" },
  { value: "minuman", label: "Minuman" },
];

export const menuInputSchema = z.object({
  nama: z
    .string()
    .trim()
    .min(2, "Nama menu minimal 2 karakter.")
    .max(80, "Nama menu maksimal 80 karakter."),
  kategori: z.enum(["nasi", "lauk", "sayur", "minuman", "paket"], {
    errorMap: () => ({ message: "Kategori menu tidak valid." }),
  }),
  harga: z
    .number({
      invalid_type_error: "Harga wajib berupa angka.",
    })
    .int("Harga harus bilangan bulat (tanpa desimal).")
    .positive("Harga harus lebih dari Rp0.")
    .max(10_000_000, "Harga maksimal Rp10.000.000."),
  deskripsi: z
    .string()
    .trim()
    .max(200, "Deskripsi maksimal 200 karakter.")
    .optional()
    .transform((val) => (val && val.length > 0 ? val : null)),
});

export type ValidatedMenuInput = z.infer<typeof menuInputSchema>;

export function validateMenuFormInput(raw: {
  nama: string;
  kategori: string;
  hargaRaw: string | number;
  deskripsi?: string | null;
}):
  | { ok: true; data: ValidatedMenuInput }
  | { ok: false; error: string } {
  const hargaNumber =
    typeof raw.hargaRaw === "number"
      ? raw.hargaRaw
      : Number(String(raw.hargaRaw).replace(/[^\d-]/g, ""));

  if (
    typeof raw.hargaRaw === "string" &&
    raw.hargaRaw.trim() === ""
  ) {
    return { ok: false, error: "Harga menu wajib diisi." };
  }

  const parsed = menuInputSchema.safeParse({
    nama: raw.nama,
    kategori: raw.kategori,
    harga: hargaNumber,
    deskripsi: raw.deskripsi ?? "",
  });

  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return { ok: false, error: firstIssue?.message ?? "Data menu tidak valid." };
  }

  return { ok: true, data: parsed.data };
}
