export type StaffRole = "owner" | "kasir";

export type MenuKategori = "nasi" | "lauk" | "sayur" | "minuman" | "paket";

export type JenisLayanan = "dine_in" | "take_away";

export type MetodeBayar = "tunai" | "qris";

export type ShiftStatus = "terbuka" | "tertutup";

export type PengeluaranKategori =
  | "bahan_baku"
  | "gas"
  | "kemasan"
  | "listrik_air"
  | "operasional_lain";

export interface StaffProfile {
  id: string;
  nama: string;
  role: StaffRole;
  aktif: boolean;
  created_at: string;
  updated_at: string;
}

export interface MenuPos {
  id: number;
  nama: string;
  deskripsi: string | null;
  kategori: MenuKategori;
  harga: number;
  tersedia: boolean;
  aktif: boolean;
}

export interface CartItem {
  menu: MenuPos;
  qty: number;
}

export interface ShiftKasir {
  id: number;
  kasir_id: string;
  tanggal: string;
  waktu_buka: string;
  waktu_tutup: string | null;
  kas_awal: number;
  total_tunai_sistem: number;
  total_qris_sistem: number;
  kas_fisik_akhir: number | null;
  selisih_kas: number | null;
  catatan: string | null;
  status: ShiftStatus;
}

export interface ShiftKasirSummary extends ShiftKasir {
  kasir_nama?: string;
}

export interface TransaksiPos {
  id: number;
  kode_struk: string;
  shift_id: number;
  kasir_id: string;
  jenis_layanan: JenisLayanan;
  metode_bayar: MetodeBayar;
  total_tagihan: number;
  uang_diterima: number;
  uang_kembalian: number;
  catatan: string | null;
  client_request_id: string;
  created_at: string;
}

export interface DetailTransaksiPos {
  id: number;
  transaksi_id: number;
  menu_id: number;
  nama_menu_snapshot: string;
  harga_satuan: number;
  qty: number;
  subtotal: number;
}

export interface TransaksiReceiptData {
  id: number;
  kode_struk: string;
  shift_id: number;
  kasir_nama: string;
  jenis_layanan: JenisLayanan;
  metode_bayar: MetodeBayar;
  total_tagihan: number;
  uang_diterima: number;
  uang_kembalian: number;
  catatan: string | null;
  created_at: string;
  idempotent_replay?: boolean;
  items: Array<{
    nama_menu_snapshot: string;
    harga_satuan: number;
    qty: number;
    subtotal: number;
  }>;
}

export interface SimpanTransaksiResult {
  transaksi_id: number;
  kode_struk: string;
  total_tagihan: number;
  uang_diterima: number;
  uang_kembalian: number;
  idempotent_replay: boolean;
}

export interface TutupShiftResult {
  shift_id: number;
  jumlah_transaksi: number;
  kas_awal: number;
  total_tunai_sistem: number;
  total_qris_sistem: number;
  total_omzet: number;
  ekspektasi_kas_laci: number;
  kas_fisik_akhir: number;
  selisih_kas: number;
  status: ShiftStatus;
}

export interface Pengeluaran {
  id: number;
  shift_id: number | null;
  dicatat_oleh: string;
  tanggal: string;
  kategori: PengeluaranKategori;
  keterangan: string;
  nominal: number;
  created_at: string;
}

export interface RingkasanArusKas {
  tanggal_mulai: string;
  tanggal_selesai: string;
  jumlah_transaksi: number;
  pemasukan_tunai: number;
  pemasukan_qris: number;
  total_pemasukan: number;
  total_pengeluaran: number;
  laba_bersih: number;
  rincian_pengeluaran: Array<{ kategori: PengeluaranKategori; total: number }>;
}
