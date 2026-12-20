import { AppShell } from "@/components/AppShell";
import {
  ExpenseManager,
  type PengeluaranWithStaff,
} from "@/components/ExpenseManager";
import { requireAuthenticatedStaff } from "@/lib/auth";
import { getTodayJakartaISO } from "@/lib/expense-validation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Pengeluaran } from "@/types/pos";

export const dynamic = "force-dynamic";

export default async function PengeluaranPage() {
  const staff = await requireAuthenticatedStaff();
  const supabase = await createSupabaseServerClient();
  const todayIso = getTodayJakartaISO();

  const [{ data: expenseRows }, { data: openShift }] = await Promise.all([
    supabase
      .from("pengeluaran")
      .select(
        "id, shift_id, dicatat_oleh, tanggal, kategori, keterangan, nominal, created_at"
      )
      .order("tanggal", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("shift_kasir")
      .select("id")
      .eq("kasir_id", staff.userId)
      .eq("status", "terbuka")
      .limit(1)
      .maybeSingle(),
  ]);

  const nameMap = new Map<string, string>();
  nameMap.set(staff.userId, staff.profile.nama);

  if (staff.profile.role === "owner") {
    const { data: staffRows } = await supabase
      .from("staff_profiles")
      .select("id, nama");
    for (const s of staffRows ?? []) {
      nameMap.set(s.id, s.nama);
    }
  }

  const initialExpenses: PengeluaranWithStaff[] = (expenseRows ?? []).map(
    (row) => ({
      ...(row as Pengeluaran),
      pencatat_nama: nameMap.get(row.dicatat_oleh) ?? "Staf Kasir",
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
      <ExpenseManager
        initialExpenses={initialExpenses}
        staffId={staff.userId}
        staffNama={staff.profile.nama}
        staffRole={staff.profile.role}
        openShiftId={openShift?.id ?? null}
        todayIso={todayIso}
      />
    </AppShell>
  );
}
