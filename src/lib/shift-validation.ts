import { z } from "zod";
import type { JenisLayanan, MenuPos, MetodeBayar } from "@/types/pos";

const nonNegativeIntSchema = z
  .number({ invalid_type_error: "Nominal wajib berupa angka." })
  .int("Nominal harus bilangan bulat (tanpa desimal).")
  .min(0, "Nominal tidak boleh bernilai negatif.")
  .max(100_000_000, "Nominal melebihi batas wajar Rp100.000.000.");

export const bukaShiftSchema = z.object({
  kasAwal: nonNegativeIntSchema,
  catatan: z
    .string()
    .trim()
    .max(200, "Catatan maksimal 200 karakter.")
    .optional()
    .transform((val) => (val && val.length > 0 ? val : null)),
});

export const tutupShiftSchema = z.object({
  kasFisikAkhir: nonNegativeIntSchema,
  catatan: z
    .string()
    .trim()
    .max(200, "Catatan maksimal 200 karakter.")
    .optional()
    .transform((val) => (val && val.length > 0 ? val : null)),
});

function parseIntegerNominal(raw: string | number): number | null {
  if (typeof raw === "number") {
    return Number.isFinite(raw) ? raw : null;
  }
  const trimmed = raw.trim();
  if (trimmed === "") return null;
  const cleaned = trimmed.replace(/\./g, "").replace(/,/g, "");
  if (!/^-?\d+$/.test(cleaned)) return NaN;
  return Number(cleaned);
}

export function validateBukaShiftInput(raw: {
  kasAwalRaw: string | number;
  catatan?: string;
}):
  | { ok: true; data: { kasAwal: number; catatan: string | null } }
  | { ok: false; error: string } {
  const num = parseIntegerNominal(raw.kasAwalRaw);
  if (num === null) {
    return { ok: false, error: "Nominal modal kas awal wajib diisi." };
  }
  const parsed = bukaShiftSchema.safeParse({
    kasAwal: num,
    catatan: raw.catatan ?? "",
  });
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Data buka shift tidak valid.",
    };
  }
  return { ok: true, data: parsed.data };
}

export function validateTutupShiftInput(raw: {
  kasFisikRaw: string | number;
  catatan?: string;
}):
  | { ok: true; data: { kasFisikAkhir: number; catatan: string | null } }
  | { ok: false; error: string } {
  const num = parseIntegerNominal(raw.kasFisikRaw);
  if (num === null) {
    return { ok: false, error: "Nominal kas fisik akhir wajib diisi." };
  }
  const parsed = tutupShiftSchema.safeParse({
    kasFisikAkhir: num,
    catatan: raw.catatan ?? "",
  });
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Data tutup shift tidak valid.",
    };
  }
  return { ok: true, data: parsed.data };
}

export function buildRpcCartItems(
  qtyMap: Record<number, number>,
  menus: MenuPos[]
): {
  ok: true;
  items: Array<{ menu_id: number; qty: number }>;
} | {
  ok: false;
  error: string;
} {
  const menuById = new Map(menus.map((m) => [m.id, m]));
  const items: Array<{ menu_id: number; qty: number }> = [];

  for (const [rawId, rawQty] of Object.entries(qtyMap)) {
    const qty = Number(rawQty);
    if (!Number.isInteger(qty) || qty <= 0) continue;
    const menuId = Number(rawId);
    const menu = menuById.get(menuId);
    if (!menu || !menu.aktif) {
      return { ok: false, error: "Ada menu tidak valid di dalam keranjang." };
    }
    if (!menu.tersedia) {
      return {
        ok: false,
        error: `Menu "${menu.nama}" sedang Habis. Hapus dari keranjang terlebih dahulu.`,
      };
    }
    items.push({ menu_id: menu.id, qty });
  }

  if (items.length === 0) {
    return { ok: false, error: "Keranjang belanja masih kosong." };
  }

  return { ok: true, items };
}

export function formatWaktuJakarta(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date) + " WIB";
}

export function formatJamJakarta(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date) + " WIB";
}

export function labelJenisLayanan(jenis: JenisLayanan): string {
  return jenis === "dine_in" ? "Makan di Tempat (Dine-In)" : "Bungkus (Take-Away)";
}

export function labelMetodeBayar(metode: MetodeBayar): string {
  return metode === "tunai" ? "Tunai" : "QRIS Statis";
}
