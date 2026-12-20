# Laporan Pengujian (*Black-Box*), Audit Keamanan RLS & Panduan UAT (WBS 6.1–6.2)

- **Proyek:** Sistem Informasi POS Kasir Harian & Pembukuan Arus Kas — Warteg Pak Sanam
- **URL Pengujian Live:** `https://project-mpsi-warteg-pos.vercel.app`
- **Basis Data:** Supabase PostgreSQL 17 (`ap-southeast-1`, `Project-MPSI-Warteg-POS`)
- **Tanggal Pengujian Akhir:** 20 Desember 2026

---

## 1. Pengujian Unit & Integritas Logika (`Vitest` & `TypeScript`)

| Berkas Uji | Cakupan | Hasil |
| :--- | :--- | :--- |
| `tsc --noEmit` | Strict TypeScript check seluruh aplikasi | **Lulus (0 error)** |
| `tests/pos-math.test.ts` | Format Rupiah, subtotal multi-item, penolakan menu *Habis*, validasi tunai kurang, QRIS pas, rekonsiliasi shift | **Lulus (6/6)** |
| `tests/menu-validation.test.ts` | Validasi Zod tambah/edit menu, penolakan harga `<= 0` (R-05), kategori valid | **Lulus (4/4)** |
| `tests/shift-validation.test.ts` | Validasi buka/tutup shift, format ribuan, penyusunan payload RPC aman | **Lulus (4/4)** |
| `tests/expense-validation.test.ts` | Validasi pengeluaran, penolakan nominal negatif/tanggal tidak valid, sanitasi rentang tanggal laporan | **Lulus (4/4)** |

**Total Automated Unit Tests:** **18/18 Lulus (100%)**.

---

## 2. Pengujian *Black-Box* Skenario Kritis (Tabel 3.7 Proposal)

| ID | Modul | Skenario Uji | Ekspektasi | Hasil Aktual | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| BB-01 | Auth | Mengakses `/`, `/menu`, `/pos`, `/shift`, `/pengeluaran`, `/laporan` tanpa login | Dialihkan otomatis ke `/login` | HTTP `307` ke `/login` | **Lulus** |
| BB-02 | Auth | Login menggunakan akun `owner` dan `kasir` aktif | Masuk ke `/pos` dengan badge peran sesuai | Sesuai (`OWNER` / `KASIR`) | **Lulus** |
| BB-03 | Menu | *Owner* tambah, ubah harga, arsip menu; validasi harga `<= 0` | CRUD berhasil; harga `<= 0` ditolak Zod & DB | Terverifikasi | **Lulus** |
| BB-04 | Menu | *Kasir* menekan tombol **Tandai Habis** | Status berubah via RPC `toggle_status_menu` | Terverifikasi | **Lulus** |
| BB-05 | Fast POS | Memilih menu berstatus *Habis* | Kartu *disabled* & ditolak RPC bila dipaksa | Terkunci & ditolak RPC | **Lulus** |
| BB-06 | Fast POS | Bayar tunai lebih kecil dari total tagihan | Tombol bayar *disabled* & ditolak RPC | Ditolak (`kurang Rp...`) | **Lulus** |
| BB-07 | Fast POS | Bayar tunai pas/lebih & cetak struk `80mm` | Kembalian tepat, kode struk unik, modal cetak rapi | `Rp50.000 - Rp27.000 = Rp23.000` | **Lulus** |
| BB-08 | Fast POS | Pengiriman ulang transaksi (`client_request_id` sama) | Tidak menggandakan baris transaksi | `idempotent_replay: true` | **Lulus** |
| BB-09 | Fast POS | Bayar dengan metode **QRIS Statis** | `uang_diterima = total`, `kembalian = Rp0` | Terverifikasi (`Rp8.000`) | **Lulus** |
| BB-10 | Shift | Membuka shift ganda oleh kasir yang sama | Ditolak *partial unique index* & RPC | Ditolak | **Lulus** |
| BB-11 | Shift | Tutup kasir dengan selisih (`-Rp2.000`) dan kondisi pas (`Rp0`) | Selisih akurat, shift terkunci `tertutup` | Terverifikasi | **Lulus** |
| BB-12 | Shift | Transaksi baru ke shift yang sudah ditutup | Ditolak oleh `simpan_transaksi_pos` | Ditolak | **Lulus** |
| BB-13 | Pengeluaran | *Kasir* mencatat belanja `bahan_baku` (`Rp12.000`) & *Owner* mencatat `kemasan` (`Rp5.000`) | Tersimpan dan tampil sesuai hak akses | Terverifikasi (`Rp17.000`) | **Lulus** |
| BB-14 | Laporan | *Owner* membuka `/laporan` (`01 Des–20 Des 2026`) | Tunai `Rp27.000`, QRIS `Rp8.000`, Keluar `Rp17.000`, Laba `Rp18.000` | **Cocok 100%** | **Lulus** |
| BB-15 | Laporan | *Kasir* meminta rentang tanggal historis `ringkasan_arus_kas` | Dipaksa kembali ke tanggal hari berjalan | Terkunci ke `2026-12-20` | **Lulus** |

---

## 3. Audit Keamanan *Row Level Security* (RLS) — 21/21 Lulus

| Peran | Target Tabel / RPC | Tindakan | Hasil Audit |
| :--- | :--- | :--- | :--- |
| `anon` | Seluruh 6 tabel (`staff_profiles`, `menu_pos`, `shift_kasir`, `transaksi_pos`, `detail_transaksi_pos`, `pengeluaran`) | `SELECT` | **Ditolak (`permission denied`)** |
| `anon` | RPC `toggle_status_menu`, `buka_shift_kasir`, `ringkasan_arus_kas` | `EXECUTE` | **Ditolak (`permission denied`)** |
| `kasir` | `menu_pos` | `INSERT` / `UPDATE` harga langsung | **Ditolak RLS** |
| `kasir` | `pengeluaran` milik `owner` | `SELECT` / `UPDATE` / `DELETE` | **0 baris / Ditolak RLS** |
| `kasir` | `pengeluaran` (`dicatat_oleh` = UID `owner`) | `INSERT` (*impersonation*) | **Ditolak RLS** |
| `kasir` | RPC `ringkasan_arus_kas('2026-01-01', '2026-01-31')` | `EXECUTE` | **Dikunci otomatis ke hari ini** |
| `owner` | `pengeluaran` & `ringkasan_arus_kas` | CRUD penuh & rentang bebas | **Diizinkan** |

**Catatan Supabase Security Advisors:**
- 8 peringatan `authenticated_security_definer_function_executable` bersifat **disengaja (*by design*)** karena seluruh mutasi sensitif (`toggle_status_menu`, `buka_shift_kasir`, `simpan_transaksi_pos`, `tutup_shift_kasir`, `ringkasan_arus_kas`) dijalankan via RPC `SECURITY DEFINER` ber-`SET search_path = public` dengan pengecekan peran eksplisit (`is_active_staff()` / `is_owner()`) dan `REVOKE` penuh dari `PUBLIC`/`anon`.
- Peringatan `auth_leaked_password_protection` (fitur pemeriksaan HaveIBeenPwned) tercatat sebagai rekomendasi peningkatan opsional pada paket Supabase berbayar bila sistem dinaikkan ke skala produksi komersial.

---

## 4. Lembar Ceklist *User Acceptance Testing* (UAT) Lapangan — Warteg Pak Sanam

> **Catatan Kejujuran Akademik:** Skenario di bawah telah diuji penuh oleh tim pengembang (`0` galat konsol pada Playwright & Vercel). Kolom **Paraf Mitra** diisi langsung saat sesi pendampingan lapangan bersama pemilik/kasir Warteg Pak Sanam.

| No | Tugas UAT (Mandiri oleh Kasir / Pemilik) | Target | Status Uji Tim | Paraf Mitra |
| :--- | :--- | :--- | :---: | :---: |
| 1 | Login menggunakan akun kasir / pemilik | Berhasil masuk ke `/pos` | Lulus | [ ] |
| 2 | Membuka shift baru dengan modal kas awal | Status shift `Aktif` tampil | Lulus | [ ] |
| 3 | Mencatat 1 transaksi *dine-in* tunai + cetak struk | Kembalian tepat & struk rapi | Lulus | [ ] |
| 4 | Mencatat 1 transaksi *take-away* QRIS | Tercatat terpisah dari laci tunai | Lulus | [ ] |
| 5 | Menandai 1 menu menjadi **Habis** lalu mengembalikannya | Menu terkunci saat *Habis* | Lulus | [ ] |
| 6 | Mencatat 1 pengeluaran belanja pasar | Masuk ke buku pengeluaran | Lulus | [ ] |
| 7 | Melakukan tutup kasir (*shift closing*) & cek selisih | Berita acara selisih akurat | Lulus | [ ] |
| 8 | Melihat & mencetak PDF Laporan Arus Kas (`owner`) | Angka pemasukan/pengeluaran/laba sesuai | Lulus | [ ] |

**Pengesahan Sesi UAT Lapangan (Diisi saat Kunjungan Mitra):**
- Nama Perwakilan Warteg Pak Sanam: ______________________________
- Tanggal UAT: ______________________________
- Tanda Tangan & Catatan Umpan Balik: ______________________________
