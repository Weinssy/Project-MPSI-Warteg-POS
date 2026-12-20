# Laporan Progres Final — Minggu 4 (WBS 5.0 & 6.0 — 100% Selesai)

- **Mata Kuliah:** Manajemen Proyek Sistem Informasi (MPSI)
- **Dosen Pengampu:** Fahrul Razi, S.Kom., M.Kom.
- **Kelompok:** Kelompok 5 (Rifa Zam Zami — 2457201014, Rizky Dwi Saputra — 2457201005, Nayla Adelia Putrie — 2457201012)
- **Mitra Proyek:** Warteg Pak Sanam (Jalan BDN 1, Cilandak Barat, Jakarta Selatan)
- **Periode:** Minggu 4 (Sprint 4 dari 4 — Finalisasi & Serah Terima) — 20 Desember 2026
- **Repositori GitHub:** `https://github.com/Weinssy/Project-MPSI-Warteg-POS`
- **URL Aplikasi Produksi (Vercel):** `https://project-mpsi-warteg-pos.vercel.app`
- **Milestone GitHub:** `Minggu 4 — Pengeluaran, Laporan Arus Kas, QA & Serah Terima`

---

## 1. Pemantauan Progres Akhir Berbasis WBS (Format Tabel 6.1 Proposal)

| ID | Aktivitas Proyek (WBS) | Target Roadmap | Progres Rencana | Progres Aktual | Status Deviasi |
| :--- | :--- | :--- | :---: | :---: | :--- |
| A–C | Inisiasi, batas *In/Out of Scope*, *Change Log*, & spesifikasi kebutuhan (WBS 1.1–1.3) | Minggu 1 | 100% | 100% | Tepat Waktu |
| D | Desain basis data PostgreSQL, kebijakan RLS, 5 RPC atomik & *seed* 12 menu (WBS 2.1) | Minggu 1 | 100% | 100% | Tepat Waktu |
| E | Perancangan *wireframe* interaktif & *UI Shell* layar *Fast POS* (WBS 2.2–2.3) | Minggu 1 | 100% | 100% | Tepat Waktu |
| F | Autentikasi staf (`owner`/`kasir`), *middleware*, CRUD Master Menu & *toggle Habis* (WBS 3.1–3.3) | Minggu 2 | 100% | 100% | Tepat Waktu |
| G–H | Layar *Fast POS live*, pembayaran idempoten, cetak struk thermal & *Shift Closing* (WBS 4.1–4.3) | Minggu 3 | 100% | 100% | Tepat Waktu |
| I | Modul pengeluaran 5 kategori (`/pengeluaran`) & Laporan Arus Kas PDF (`/laporan`) (WBS 5.1–5.3) | Minggu 4 | 100% | 100% | Tepat Waktu |
| J–L | Uji *Black-Box*, audit RLS `21/21`, panduan *User Manual*, ceklist UAT & serah terima (WBS 6.1–6.3) | Minggu 4 | 100% | 100% | Tepat Waktu |

**Total Progres Proyek Kumulatif:** **100%** (4/4 Milestones & 12/12 GitHub Issues selesai).

---

## 2. Rincian Capaian Akhir Minggu 4 (WBS 5.0 & 6.0)

1. **Modul Pengeluaran Belanja & Operasional Harian (WBS 5.1):**
   - Pembangunan rute `/pengeluaran` (`src/components/ExpenseManager.tsx`) untuk mencatat belanja dalam 5 kategori (`bahan_baku`, `gas`, `kemasan`, `listrik_air`, `operasional_lain`) dengan opsi tautan ke shift aktif dan validasi Zod (`src/lib/expense-validation.ts`).
   - Penegakan RLS penuh: *Kasir* hanya dapat menambah dan melihat catatannya sendiri tanpa tombol edit/hapus, sedangkan *Owner* dapat mengelola seluruh riwayat pengeluaran lintas staf.
2. **Dasbor Laporan Arus Kas, Laba Bersih & Ekspor PDF (WBS 5.2–5.3):**
   - Pembangunan rute `/laporan` (`src/components/CashFlowReport.tsx`) yang memanggil RPC PostgreSQL `ringkasan_arus_kas(p_tanggal_mulai, p_tanggal_selesai)`.
   - Menampilkan 5 kartu KPI (`Pemasukan Tunai`, `Pemasukan QRIS`, `Total Pemasukan`, `Total Pengeluaran`, `Laba Bersih`), bar proporsi visual pemasukan & kategori pengeluaran, rincian transaksi serta pengeluaran, filter tanggal khusus *Owner* (`Hari Ini`, `7 Hari Terakhir`, `Bulan Ini`), serta tata letak cetak/simpan PDF A4 rapi lengkap dengan blok tanda tangan pemilik.
3. **Pengujian Akhir, Audit RLS, *User Manual* & Kesiapan UAT (WBS 6.1–6.3):**
   - Penyusunan `docs/TESTING_AND_UAT.md` (18/18 unit test Vitest, 15/15 skenario *black-box*, 21/21 audit keamanan RLS lintas peran, dan lembar ceklist UAT lapangan siap tanda tangan mitra Warteg Pak Sanam).
   - Penyusunan `docs/USER_MANUAL.md` (panduan 1 halaman praktis untuk kasir & pemilik).
   - Seluruh 6 rute aplikasi (`/`, `/login`, `/menu`, `/pos`, `/shift`, `/pengeluaran`, `/laporan`) aktif daring pada Vercel region Singapura (`sin1`).

---

## 3. Evaluasi Akhir & *Lessons Learned* (Bab 6.5 Proposal)

1. **Kinerja Jadwal:** Seluruh paket kerja WBS 1.0–6.0 selesai tepat waktu dalam 4 *sprint* mingguan (*fast tracking* CR-02) dengan 12/12 *GitHub Issues* tertutup rapi.
2. **Kinerja Biaya:** Rp0 tambahan biaya infrastruktur cloud (memanfaatkan *free tier* Supabase `ap-southeast-1` dan Vercel `sin1`).
3. **Kinerja Keamanan & Kualitas:** `0` celah akses anonim, `21/21` uji RLS lulus, `18/18` *unit test* lulus, `0` error TypeScript, dan `0` galat konsol pada pengujian *end-to-end* live.
4. **Rekomendasi Fase 2:** Integrasi *printer thermal* Bluetooth/ESC-POS otomatis, fitur manajemen resep bahan mentah (*Bill of Materials*), serta aktivasi *leaked password protection* bila sistem dikembangkan ke skala komersial multi-cabang.
