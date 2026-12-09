# Spesifikasi Arsitektur, Skema Basis Data & Kebijakan Keamanan (WBS 1.3 & 2.1–2.3)

## 1. Aturan Bisnis Mutlak (POS Kasir Harian Warteg Pak Sanam)

1. **Isolasi Total dari Sistem Katering H-1:** Seluruh transaksi di aplikasi ini khusus melayani pelanggan harian (*dine-in* & *take-away*) dan **tidak pernah** membaca maupun mengurangi kuota katering `120 box` pada repositori `Project-RPL-Warteg-Catering`.
2. **Akses Tertutup Khusus Staf:** Tidak ada halaman pendaftaran atau transaksi publik. Seluruh endpoint basis data menutup akses `anon` 100%.
3. **Pemisahan Peran (`owner` vs `kasir`):**
   - `kasir`: login, melihat daftar menu, mengubah status cepat *Tersedia/Habis*, membuka/menutup shift miliknya, mencatat transaksi POS & mencetak struk, mencatat pengeluaran operasional baru. **Tidak boleh** mengubah harga menu, menghapus transaksi, maupun menghapus/mengedit laporan historis pemilik.
   - `owner`: seluruh kapabilitas kasir ditambah CRUD Master Menu, melihat seluruh shift/transaksi lintas kasir, mengelola pengeluaran historis, dan menarik laporan arus kas lintas rentang tanggal.
4. **Menu *Habis* Terkunci di UI & Database:** Menu dengan `tersedia = false` dinonaktifkan di antarmuka kasir dan secara otomatis ditolak oleh fungsi PostgreSQL `simpan_transaksi_pos`.
5. **Validasi Pembayaran & Anti-Klik Ganda:**
   - Pembayaran `tunai` ditolak apabila `uang_diterima < total_tagihan`.
   - Pembayaran `qris` selalu tercatat pas (`uang_diterima = total_tagihan`, `uang_kembalian = 0`).
   - Setiap pengiriman transaksi membawa `client_request_id` (UUID) unik agar klik ganda atau *retry* jaringan lemah tidak pernah menggandakan transaksi.
6. **Rekonsiliasi *Shift Closing*:** Saat tutup kasir, sistem menghitung ulang total tunai & QRIS langsung dari tabel `transaksi_pos` dengan penguncian baris (`FOR UPDATE`), lalu menghitung `ekspektasi_kas_laci = kas_awal + total_tunai_sistem` dan `selisih_kas = kas_fisik_akhir - ekspektasi_kas_laci`.

---

## 2. Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    staff_profiles {
        uuid id PK
        text nama
        text role "owner | kasir"
        boolean aktif
        timestamptz created_at
    }
    menu_pos {
        bigint id PK
        text nama UK
        text kategori "nasi | lauk | sayur | minuman | paket"
        integer harga
        boolean tersedia
        boolean aktif
    }
    shift_kasir {
        bigint id PK
        uuid kasir_id FK
        date tanggal
        integer kas_awal
        integer total_tunai_sistem
        integer total_qris_sistem
        integer kas_fisik_akhir
        integer selisih_kas
        text status "terbuka | tertutup"
    }
    transaksi_pos {
        bigint id PK
        text kode_struk UK
        bigint shift_id FK
        uuid kasir_id FK
        text jenis_layanan "dine_in | take_away"
        text metode_bayar "tunai | qris"
        integer total_tagihan
        integer uang_diterima
        integer uang_kembalian
        uuid client_request_id UK
        timestamptz created_at
    }
    detail_transaksi_pos {
        bigint id PK
        bigint transaksi_id FK
        bigint menu_id FK
        text nama_menu_snapshot
        integer harga_satuan
        integer qty
        integer subtotal
    }
    pengeluaran {
        bigint id PK
        bigint shift_id FK
        uuid dicatat_oleh FK
        date tanggal
        text kategori "bahan_baku | gas | kemasan | listrik_air | operasional_lain"
        text keterangan
        integer nominal
    }

    staff_profiles ||--o{ shift_kasir : "membuka/menutup"
    staff_profiles ||--o{ transaksi_pos : "mencatat"
    staff_profiles ||--o{ pengeluaran : "mencatat"
    shift_kasir ||--o{ transaksi_pos : "memuat"
    shift_kasir ||--o{ pengeluaran : "terkait"
    transaksi_pos ||--|{ detail_transaksi_pos : "memiliki"
    menu_pos ||--o{ detail_transaksi_pos : "dirujuk"
```

---

## 3. Matriks Kebijakan Keamanan RLS (`anon` vs `kasir` vs `owner`)

| Tabel | `anon` (Publik) | `kasir` (Authenticated) | `owner` (Authenticated) |
| :--- | :--- | :--- | :--- |
| `staff_profiles` | Ditolak total (`REVOKE ALL`) | `SELECT` profil sendiri | `SELECT`, `INSERT`, `UPDATE`, `DELETE` |
| `menu_pos` | Ditolak total | `SELECT` saja; toggle `tersedia` wajib via RPC `toggle_status_menu` | `SELECT`, `INSERT`, `UPDATE`, `DELETE` |
| `shift_kasir` | Ditolak total | `SELECT` shift sendiri; buka/tutup via RPC | `SELECT` semua shift; buka/tutup via RPC |
| `transaksi_pos` | Ditolak total | `SELECT` transaksi sendiri; tambah via RPC `simpan_transaksi_pos` | `SELECT` semua transaksi; tambah via RPC |
| `detail_transaksi_pos` | Ditolak total | `SELECT` detail transaksi sendiri | `SELECT` semua detail transaksi |
| `pengeluaran` | Ditolak total | `SELECT` catatan sendiri & `INSERT` baru (tanpa `UPDATE`/`DELETE`) | `SELECT`, `INSERT`, `UPDATE`, `DELETE` |

---

## 4. Kontrak Fungsi RPC PostgreSQL

1. `toggle_status_menu(p_menu_id bigint, p_tersedia boolean)` — Mengubah status *Tersedia/Habis* secara aman tanpa membuka hak ubah harga bagi kasir.
2. `buka_shift_kasir(p_kas_awal integer, p_catatan text)` — Membuka shift baru (menolak jika kasir masih memiliki shift `terbuka`).
3. `simpan_transaksi_pos(p_shift_id, p_jenis_layanan, p_metode_bayar, p_uang_diterima, p_items, p_client_request_id, p_catatan)` — Transaksi atomik & idempoten.
4. `tutup_shift_kasir(p_shift_id bigint, p_kas_fisik_akhir integer, p_catatan text)` — Rekonsiliasi & penguncian shift.
5. `ringkasan_arus_kas(p_tanggal_mulai date, p_tanggal_selesai date)` — Agregasi pemasukan tunai/QRIS, pengeluaran per kategori, dan laba bersih.

---

## 5. Peta Rute Aplikasi (Next.js App Router)

| Rute | Modul | Target Minggu | Hak Akses |
| :--- | :--- | :--- | :--- |
| `/` | Beranda / Ringkasan & Purwarupa Wireframe | Minggu 1 | Staf (Minggu 1 preview terbuka untuk demo) |
| `/login` | Autentikasi Staf Supabase Auth | Minggu 2 | Publik (redirect jika sudah login) |
| `/menu` | Master Menu & Toggle Status *Habis* | Minggu 2 | `owner` (CRUD penuh) & `kasir` (lihat & toggle *Habis*) |
| `/pos` | Layar *Fast POS* Kasir + Struk Cetak | Minggu 3 | `owner` & `kasir` |
| `/shift` | Buka Shift & Tutup Kasir (*Shift Closing*) | Minggu 3 | `owner` & `kasir` |
| `/pengeluaran` | Pencatatan Belanja & Operasional Harian | Minggu 4 | `owner` (penuh) & `kasir` (tambah & lihat milik sendiri) |
| `/laporan` | Dasbor Laporan Arus Kas & Cetak PDF | Minggu 4 | `owner` (rentang penuh) & `kasir` (ringkasan hari ini) |
