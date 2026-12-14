import { AppShell } from "@/components/AppShell";
import { MenuManager } from "@/components/MenuManager";
import { requireAuthenticatedStaff } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { MenuPos } from "@/types/pos";

export const dynamic = "force-dynamic";

export default async function MenuPage() {
  const staff = await requireAuthenticatedStaff();
  const supabase = await createSupabaseServerClient();

  const { data: menus } = await supabase
    .from("menu_pos")
    .select("id, nama, deskripsi, kategori, harga, tersedia, aktif")
    .order("aktif", { ascending: false })
    .order("kategori", { ascending: true })
    .order("nama", { ascending: true });

  return (
    <AppShell
      staff={{
        nama: staff.profile.nama,
        role: staff.profile.role,
        email: staff.email,
      }}
    >
      <MenuManager
        initialMenus={(menus ?? []) as MenuPos[]}
        staffRole={staff.profile.role}
      />
    </AppShell>
  );
}
