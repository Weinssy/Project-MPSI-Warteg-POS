import { AppShell } from "@/components/AppShell";
import { CashFlowReport } from "@/components/CashFlowReport";
import { requireAuthenticatedStaff } from "@/lib/auth";
import {
  getStartOfMonthJakartaISO,
  getTodayJakartaISO,
  sanitizeDateRange,
} from "@/lib/expense-validation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Pengeluaran, RingkasanArusKas, TransaksiPos } from "@/types/pos";

export const dynamic = "force-dynamic";

export default async function LaporanPage({
  searchParams,
}: {
  searchParams: Promise<{ mulai?: string; selesai?: string }>;
}) {
  const staff = await requireAuthenticatedStaff();
  const supabase = await createSupabaseServerClient();
  const params = await searchParams;

  const todayIso = getTodayJakartaISO();
  const monthStartIso = getStartOfMonthJakartaISO();
  const isOwner = staff.profile.role === "owner";

  const { mulai, selesai } = isOwner
    ? sanitizeDateRange(params.mulai, params.selesai, monthStartIso, todayIso)
    : { mulai: todayIso, selesai: todayIso };

  const [{ data: rpcData }, { data: trxRows }, { data: expRows }] =
    await Promise.all([
      supabase.rpc("ringkasan_arus_kas", {
        p_tanggal_mulai: mulai,
        p_tanggal_selesai: selesai,
      }),
      supabase
        .from("transaksi_pos")
        .select(
          "id, kode_struk, jenis_layanan, metode_bayar, total_tagihan, created_at"
        )
        .gte("created_at", `${mulai}T00:00:00+07:00`)
        .lte("created_at", `${selesai}T23:59:59.999+07:00`)
        .order("created_at", { ascending: false })
        .limit(200),
      supabase
        .from("pengeluaran")
        .select("id, tanggal, kategori, keterangan, nominal")
        .gte("tanggal", mulai)
        .lte("tanggal", selesai)
        .order("tanggal", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(200),
    ]);

  const fallbackSummary: RingkasanArusKas = {
    tanggal_mulai: mulai,
    tanggal_selesai: selesai,
    jumlah_transaksi: 0,
    pemasukan_tunai: 0,
    pemasukan_qris: 0,
    total_pemasukan: 0,
    total_pengeluaran: 0,
    laba_bersih: 0,
    rincian_pengeluaran: [],
  };

  const summary: RingkasanArusKas =
    rpcData && typeof rpcData === "object"
      ? (rpcData as RingkasanArusKas)
      : fallbackSummary;

  return (
    <AppShell
      staff={{
        nama: staff.profile.nama,
        role: staff.profile.role,
        email: staff.email,
      }}
    >
      <CashFlowReport
        summary={summary}
        transactions={
          (trxRows ?? []) as Pick<
            TransaksiPos,
            | "id"
            | "kode_struk"
            | "jenis_layanan"
            | "metode_bayar"
            | "total_tagihan"
            | "created_at"
          >[]
        }
        expenses={
          (expRows ?? []) as Pick<
            Pengeluaran,
            "id" | "tanggal" | "kategori" | "keterangan" | "nominal"
          >[]
        }
        staffRole={staff.profile.role}
        staffNama={staff.profile.nama}
        todayIso={todayIso}
        monthStartIso={monthStartIso}
      />
    </AppShell>
  );
}
