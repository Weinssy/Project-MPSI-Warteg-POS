import { z } from "zod";
import type { PengeluaranKategori } from "@/types/pos";

export const PENGELUARAN_KATEGORI_OPTIONS: Array<{
  value: PengeluaranKategori;
  label: string;
  contoh: string;
}> = [
  {
    value: "bahan_baku",
    label: "Bahan Baku",
    contoh: "Beras, ayam, telur, sayur, bumbu pasar",
  },
  {
    value: "gas",
    label: "Gas Masak",
    contoh: "Refill LPG 3 kg / 12 kg",
  },
  {
    value: "kemasan",
    label: "Kemasan & Bungkus",
    contoh: "Kertas minyak, plastik, karet, cup",
  },
  {
    value: "listrik_air",
    label: "Listrik & Air",
    contoh: "Token listrik, PDAM, air galon",
  },
  {
    value: "operasional_lain",
    label: "Operasional Lain",
    contoh: "Sabun cuci, tisu, es batu, parkir pasar",
  },
];

export const LABEL_PENGELUARAN_KATEGORI: Record<PengeluaranKategori, string> = {
  bahan_baku: "Bahan Baku",
  gas: "Gas Masak",
  kemasan: "Kemasan & Bungkus",
  listrik_air: "Listrik & Air",
  operasional_lain: "Operasional Lain",
};

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

export function isValidIsoDate(val: string): boolean {
  if (!isoDateRegex.test(val)) return false;
  const parsed = new Date(`${val}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return false;
  return parsed.toISOString().slice(0, 10) === val;
}

export function getTodayJakartaISO(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === "year")?.value ?? "2026";
  const m = parts.find((p) => p.type === "month")?.value ?? "01";
  const d = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${y}-${m}-${d}`;
}

export function getStartOfMonthJakartaISO(): string {
  return `${getTodayJakartaISO().slice(0, 7)}-01`;
}

export function shiftDateISO(baseIso: string, deltaDays: number): string {
  const dt = new Date(`${baseIso}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  return dt.toISOString().slice(0, 10);
}

export function formatTanggalPendek(isoDate: string): string {
  if (!isValidIsoDate(isoDate)) return isoDate;
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(`${isoDate}T12:00:00+07:00`));
}

export const pengeluaranInputSchema = z.object({
  tanggal: z
    .string()
    .trim()
    .refine(isValidIsoDate, "Format tanggal tidak valid (gunakan YYYY-MM-DD)."),
  kategori: z.enum(
    ["bahan_baku", "gas", "kemasan", "listrik_air", "operasional_lain"],
    { errorMap: () => ({ message: "Kategori pengeluaran tidak valid." }) }
  ),
  keterangan: z
    .string()
    .trim()
    .min(2, "Keterangan pengeluaran minimal 2 karakter.")
    .max(200, "Keterangan maksimal 200 karakter."),
  nominal: z
    .number({ invalid_type_error: "Nominal wajib berupa angka." })
    .int("Nominal harus bilangan bulat (tanpa desimal).")
    .positive("Nominal pengeluaran harus lebih dari Rp0.")
    .max(100_000_000, "Nominal maksimal Rp100.000.000."),
});

export type ValidatedPengeluaranInput = z.infer<typeof pengeluaranInputSchema>;

export function validatePengeluaranInput(raw: {
  tanggal: string;
  kategori: string;
  keterangan: string;
  nominalRaw: string | number;
}):
  | { ok: true; data: ValidatedPengeluaranInput }
  | { ok: false; error: string } {
  let nominalNum: number;
  if (typeof raw.nominalRaw === "number") {
    nominalNum = raw.nominalRaw;
  } else {
    const trimmed = raw.nominalRaw.trim();
    if (!trimmed) {
      return { ok: false, error: "Nominal pengeluaran wajib diisi." };
    }
    const cleaned = trimmed.replace(/\./g, "").replace(/,/g, "");
    if (!/^-?\d+$/.test(cleaned)) {
      return { ok: false, error: "Nominal harus berupa angka bulat positif." };
    }
    nominalNum = Number(cleaned);
  }

  const parsed = pengeluaranInputSchema.safeParse({
    tanggal: raw.tanggal,
    kategori: raw.kategori,
    keterangan: raw.keterangan,
    nominal: nominalNum,
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Data pengeluaran tidak valid.",
    };
  }
  return { ok: true, data: parsed.data };
}

export function sanitizeDateRange(
  rawStart: string | undefined,
  rawEnd: string | undefined,
  defaultStart: string,
  defaultEnd: string
): { mulai: string; selesai: string } {
  let mulai = rawStart && isValidIsoDate(rawStart) ? rawStart : defaultStart;
  let selesai = rawEnd && isValidIsoDate(rawEnd) ? rawEnd : defaultEnd;
  if (mulai > selesai) {
    [mulai, selesai] = [selesai, mulai];
  }
  return { mulai, selesai };
}
