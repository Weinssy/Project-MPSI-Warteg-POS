import { AppShell } from "@/components/AppShell";
import { ShiftManager } from "@/components/ShiftManager";
import { requireAuthenticatedStaff } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ShiftKasir, ShiftKasirSummary } from "@/types/pos";

export const dynamic = "force-dynamic";

export default async function ShiftPage() {
  const staff = await requireAuthenticatedStaff();
  const supabase = await createSupabaseServerClient();

  const { data: openRow } = await supabase
    .from("shift_kasir")
    .select(
      "id, kasir_id, tanggal, waktu_buka, waktu_tutup, kas_awal, total_tunai_sistem, total_qris_sistem, kas_fisik_akhir, selisih_kas, catatan, status"
    )
    .eq("kasir_id", staff.userId)
    .eq("status", "terbuka")
    .order("waktu_buka", { ascending: false })
    .limit(1)
    .maybeSingle();

  let activeMetrics = { jumlahTransaksi: 0, tunaiLive: 0, qrisLive: 0 };
  if (openRow) {
    const { data: shiftTrx } = await supabase
      .from("transaksi_pos")
      .select("metode_bayar, total_tagihan")
      .eq("shift_id", openRow.id);

    if (shiftTrx) {
      let tunai = 0;
      let qris = 0;
      for (const row of shiftTrx) {
        if (row.metode_bayar === "tunai") tunai += row.total_tagihan;
        else if (row.metode_bayar === "qris") qris += row.total_tagihan;
      }
      activeMetrics = {
        jumlahTransaksi: shiftTrx.length,
        tunaiLive: tunai,
        qrisLive: qris,
      };
    }
  }

  const { data: closedRows } = await supabase
    .from("shift_kasir")
    .select(
      "id, kasir_id, tanggal, waktu_buka, waktu_tutup, kas_awal, total_tunai_sistem, total_qris_sistem, kas_fisik_akhir, selisih_kas, catatan, status"
    )
    .eq("status", "tertutup")
    .order("waktu_tutup", { ascending: false })
    .limit(15);

  const staffNameMap = new Map<string, string>();
  staffNameMap.set(staff.userId, staff.profile.nama);

  if (staff.profile.role === "owner") {
    const { data: staffRows } = await supabase
      .from("staff_profiles")
      .select("id, nama");
    for (const s of staffRows ?? []) {
      staffNameMap.set(s.id, s.nama);
    }
  }

  const initialActiveShift: ShiftKasirSummary | null = openRow
    ? {
        ...(openRow as ShiftKasir),
        kasir_nama: staffNameMap.get(openRow.kasir_id) ?? staff.profile.nama,
      }
    : null;

  const initialClosedShifts: ShiftKasirSummary[] = (closedRows ?? []).map(
    (row) => ({
      ...(row as ShiftKasir),
      kasir_nama: staffNameMap.get(row.kasir_id) ?? "Staf Kasir",
    })
  );

  return (
    <AppShell
      staff={{
        nama: staff.profile.nama,
        role: staff.profile.role,
        email: staff.email,
      }}
    >
      <ShiftManager
        initialActiveShift={initialActiveShift}
        initialActiveMetrics={activeMetrics}
        initialClosedShifts={initialClosedShifts}
        staffRole={staff.profile.role}
        staffNama={staff.profile.nama}
      />
    </AppShell>
  );
}
