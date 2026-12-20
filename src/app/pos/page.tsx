import { AppShell } from "@/components/AppShell";
import { FastPosTerminal } from "@/components/FastPosTerminal";
import { requireAuthenticatedStaff } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  DetailTransaksiPos,
  MenuPos,
  ShiftKasir,
  TransaksiPos,
  TransaksiReceiptData,
} from "@/types/pos";

export const dynamic = "force-dynamic";

export default async function PosPage() {
  const staff = await requireAuthenticatedStaff();
  const supabase = await createSupabaseServerClient();

  const [{ data: menus }, { data: openShift }] = await Promise.all([
    supabase
      .from("menu_pos")
      .select("id, nama, deskripsi, kategori, harga, tersedia, aktif")
      .eq("aktif", true)
      .order("kategori", { ascending: true })
      .order("nama", { ascending: true }),
    supabase
      .from("shift_kasir")
      .select(
        "id, kasir_id, tanggal, waktu_buka, waktu_tutup, kas_awal, total_tunai_sistem, total_qris_sistem, kas_fisik_akhir, selisih_kas, catatan, status"
      )
      .eq("kasir_id", staff.userId)
      .eq("status", "terbuka")
      .order("waktu_buka", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  let recentReceipts: TransaksiReceiptData[] = [];

  if (openShift) {
    const { data: trxRows } = await supabase
      .from("transaksi_pos")
      .select(
        "id, kode_struk, shift_id, kasir_id, jenis_layanan, metode_bayar, total_tagihan, uang_diterima, uang_kembalian, catatan, client_request_id, created_at"
      )
      .eq("shift_id", openShift.id)
      .order("created_at", { ascending: false })
      .limit(12);

    const typedTrx = (trxRows ?? []) as TransaksiPos[];
    if (typedTrx.length > 0) {
      const trxIds = typedTrx.map((t) => t.id);
      const { data: detailRows } = await supabase
        .from("detail_transaksi_pos")
        .select(
          "id, transaksi_id, menu_id, nama_menu_snapshot, harga_satuan, qty, subtotal"
        )
        .in("transaksi_id", trxIds);

      const detailsByTrx = new Map<number, DetailTransaksiPos[]>();
      for (const row of (detailRows ?? []) as DetailTransaksiPos[]) {
        const list = detailsByTrx.get(row.transaksi_id) ?? [];
        list.push(row);
        detailsByTrx.set(row.transaksi_id, list);
      }

      recentReceipts = typedTrx.map((t) => ({
        id: t.id,
        kode_struk: t.kode_struk,
        shift_id: t.shift_id,
        kasir_nama: staff.profile.nama,
        jenis_layanan: t.jenis_layanan,
        metode_bayar: t.metode_bayar,
        total_tagihan: t.total_tagihan,
        uang_diterima: t.uang_diterima,
        uang_kembalian: t.uang_kembalian,
        catatan: t.catatan,
        created_at: t.created_at,
        items: (detailsByTrx.get(t.id) ?? []).map((d) => ({
          nama_menu_snapshot: d.nama_menu_snapshot,
          harga_satuan: d.harga_satuan,
          qty: d.qty,
          subtotal: d.subtotal,
        })),
      }));
    }
  }

  return (
    <AppShell
      staff={{
        nama: staff.profile.nama,
        role: staff.profile.role,
        email: staff.email,
      }}
    >
      <FastPosTerminal
        initialMenus={(menus ?? []) as MenuPos[]}
        initialShift={(openShift ?? null) as ShiftKasir | null}
        initialRecentReceipts={recentReceipts}
        staffNama={staff.profile.nama}
      />
    </AppShell>
  );
}
