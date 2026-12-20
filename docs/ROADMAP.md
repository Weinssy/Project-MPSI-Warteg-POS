# Roadmap Progres Mingguan (4 Sprint) — Web POS Kasir & Arus Kas Warteg Pak Sanam

Dokumen ini menjadi acuan kerja mingguan Kelompok 5 MPSI dan dasar pelaporan progres berkala kepada Bapak **Fahrul Razi, S.Kom., M.Kom.** Seluruh paket kerja (WBS 1.0–6.0, Aktivitas A–L) dari Proposal MPSI dipetakan ke dalam **4 Sprint Mingguan** menggunakan teknik *fast tracking* (Bab 6.5 Proposal) tanpa mengurangi cakupan fungsional maupun standar kualitas (Tabel 3.7 Proposal).

---

## Ringkasan Pemetaan WBS ke 4 Minggu

| Minggu | Target Milestone GitHub | Paket Kerja WBS (Aktivitas) | PIC Utama (RACI) | Target Progres Kumulatif |
| :--- | :--- | :--- | :--- | :--- |
| **Minggu 1** | `Minggu 1 — Inisiasi, Arsitektur, DB/RLS & UI Shell` | WBS 1.1–1.3 (A, B, C) & WBS 2.1–2.3 (D, E) | Rifa (A/R), Rizky (R), Nayla (R) | 25% |
| **Minggu 2** | `Minggu 2 — Autentikasi Peran & Master Menu Harian` | WBS 3.1–3.3 (F) | Rifa (A/R), Rizky (R), Nayla (I/C) | 50% |
| **Minggu 3** | `Minggu 3 — Fast POS Kasir, Struk & Shift Closing` | WBS 4.1–4.3 (G, H) | Rizky (R), Rifa (A/C), Nayla (C) | 80% |
| **Minggu 4** | `Minggu 4 — Pengeluaran, Laporan Arus Kas, QA & Serah Terima` | WBS 5.1–5.3 (I) & WBS 6.1–6.3 (J, K, L) | Nayla (A/R), Rifa (A/R), Rizky (R) | 100% |

---

## Rincian Pekerjaan & Bukti Laporan Tiap Minggu

### Minggu 1 — Inisiasi, Arsitektur, Database/RLS & UI Shell (WBS 1.0 & 2.0)
**Status:** Selesai

- [x] **WBS 1.1–1.3:** Penyelarasan ruang lingkup *In Scope / Out of Scope* (isolasi total dari sistem katering 120 box) dan pencatatan *Change Request* (CR-01 & CR-02).
- [x] **WBS 2.1:** Pembuatan proyek Supabase POS (`ap-southeast-1`), migrasi SQL 6 tabel inti (`staff_profiles`, `menu_pos`, `shift_kasir`, `transaksi_pos`, `detail_transaksi_pos`, `pengeluaran`), kebijakan RLS (0 akses `anon`), 5 fungsi RPC atomik, dan seed 12 menu baseline (mitigasi R-07).
- [x] **WBS 2.2–2.3:** Inisialisasi proyek Next.js 15 + Tailwind CSS v4, sistem desain Warteg Pak Sanam, *App Shell* responsif, dan pratinjau *wireframe* interaktif layar *Fast POS*.
- [x] **Kualitas & Tracking:** Unit test kalkulasi POS & selisih kas (6/6 lulus), pembuatan repositori GitHub Public, 4 Milestones, dan 12 Issues.
- [x] **Laporan Dosen:** `docs/weekly-reports/week-01.md` dan `Laporan_Progres_Minggu_1_Kelompok_5.docx`.

---

### Minggu 2 — Autentikasi Berbasis Peran & Master Menu Harian (WBS 3.0)
**Status:** Selesai

- [x] **WBS 3.1 (Login Staf & Proteksi Rute):**
  - Halaman `/login` terhubung ke Supabase Auth (`signInWithPassword`, sesi cookie SSR).
  - Pembuatan akun uji `owner` dan `kasir` di Supabase Auth + profil di `staff_profiles`.
  - Middleware Next.js menolak akses tak terautentikasi ke seluruh rute aplikasi dan membatasi rute khusus `owner`.
- [x] **WBS 3.2 (CRUD Master Menu & Harga Satuan):**
  - Halaman `/menu` bagi `owner` untuk menambah, mengubah harga/nama/kategori (`nasi`, `lauk`, `sayur`, `minuman`, `paket`), dan menonaktifkan menu.
  - Validasi input harga positif (mitigasi R-05) beserta unit test Zod.
- [x] **WBS 3.3 (Status Stok & Menu Habis):**
  - Tombol *toggle* cepat **Tersedia / Habis** memanggil RPC `toggle_status_menu` (dapat dioperasikan baik `owner` maupun `kasir` tanpa memberi hak ubah harga ke kasir).
- [x] **Deploy & Laporan Dosen:** Deploy perdana ke Vercel (`https://project-mpsi-warteg-pos.vercel.app`), uji login 2 peran & CRUD/toggle *Habis* via Playwright, `docs/weekly-reports/week-02.md` + `Laporan_Progres_Minggu_2_Kelompok_5.docx`.

---

### Minggu 3 — Modul Fast POS Kasir, Cetak Struk & Tutup Kasir (WBS 4.0)
**Status:** Selesai

- [x] **WBS 4.1 (Keranjang & Kalkulasi Cepat):**
  - Halaman `/pos` live terhubung ke `menu_pos` dan status shift aktif.
  - Menu berstatus *Habis* tampil nonaktif (*disabled*) dan ditolak sistem (Kriteria Penerimaan #2).
  - Pilihan layanan `dine_in` / `take_away`, tombol pecahan uang cepat (`Uang Pas`, `Rp20.000`, `Rp50.000`, `Rp100.000`), kalkulasi kembalian *real-time*.
- [x] **WBS 4.2 (Bayar Tunai/QRIS & Cetak Struk):**
  - Eksekusi transaksi via RPC `simpan_transaksi_pos` dengan `client_request_id` (UUID) untuk proteksi anti-klik ganda dan penanganan koneksi lambat dengan tombol coba lagi (mitigasi R-04).
  - Penolakan otomatis jika uang tunai diterima kurang dari total tagihan (Kriteria Penerimaan #3).
  - Tampilan struk ringkas siap cetak via CSS `@media print` (`ReceiptModal.tsx`) dan cetak ulang dari riwayat shift.
- [x] **WBS 4.3 (Buka Shift & Tutup Kasir / *Shift Closing*):**
  - Halaman `/shift`: input modal kas awal (`buka_shift_kasir`), pantau rekap transaksi tunai vs QRIS shift berjalan, dan form *Shift Closing* (`tutup_shift_kasir`) dengan konfirmasi 2-langkah untuk input kas fisik laci dan deteksi selisih kas otomatis (Kriteria Penerimaan #5) + Berita Acara siap cetak.
- [x] **Laporan Dosen:** Bukti transaksi tunai & QRIS, contoh struk cetak, rekap *shift closing*, `docs/weekly-reports/week-03.md` + `Laporan_Progres_Minggu_3_Kelompok_5.docx`.

---

### Minggu 4 — Modul Pengeluaran, Laporan Arus Kas PDF, QA & Serah Terima (WBS 5.0 & 6.0)
**Status:** Selesai

- [x] **WBS 5.1 (Catat Belanja & Operasional):**
  - Halaman `/pengeluaran`: form input kas keluar berkategori (`bahan_baku`, `gas`, `kemasan`, `listrik_air`, `operasional_lain`), riwayat harian, filter kategori/tanggal, dan proteksi RLS (kasir tidak dapat menghapus/mengedit catatan historis pemilik).
- [x] **WBS 5.2–5.3 (Laporan Laba-Rugi & Ekspor Cetak PDF):**
  - Halaman `/laporan`: dasbor ringkasan omzet tunai, QRIS, total pemasukan, total pengeluaran per kategori, grafik proporsi visual, dan laba bersih melalui RPC `ringkasan_arus_kas`.
  - Filter rentang tanggal harian/bulanan (khusus `owner`; `kasir` dikunci hari ini) serta tata letak cetak/ekspor PDF A4 yang rapi beserta blok tanda tangan.
- [x] **WBS 6.1 (Black-Box & Audit Keamanan RLS):**
  - Eksekusi penuh *test case* unit (`18/18` Vitest), audit RLS lintas peran (`21/21` skenario `anon`/`kasir`/`owner` lulus), dan uji E2E live Vercel via Playwright (`0` galat konsol).
- [x] **WBS 6.2–6.3 (Panduan UAT Mitra, User Manual & Serah Terima):**
  - Daftar ceklist UAT lapangan siap tanda tangan Warteg Pak Sanam (`docs/TESTING_AND_UAT.md`), *User Manual* 1 halaman untuk kasir & pemilik (`docs/USER_MANUAL.md`), deployment produksi final di Vercel.
- [x] **Laporan Dosen:** `docs/TESTING_AND_UAT.md`, `docs/USER_MANUAL.md`, `docs/weekly-reports/week-04.md` + `Laporan_Progres_Minggu_4_Final_Kelompok_5.docx`.
