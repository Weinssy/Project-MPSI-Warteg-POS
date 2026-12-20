# Laporan Progres Mingguan — Minggu 3 (WBS 4.0)

- **Mata Kuliah:** Manajemen Proyek Sistem Informasi (MPSI)
- **Dosen Pengampu:** Fahrul Razi, S.Kom., M.Kom.
- **Kelompok:** Kelompok 5 (Rifa Zam Zami — 2457201014, Rizky Dwi Saputra — 2457201005, Nayla Adelia Putrie — 2457201012)
- **Mitra Proyek:** Warteg Pak Sanam (Jalan BDN 1, Cilandak Barat, Jakarta Selatan)
- **Periode:** Minggu 3 (Sprint 3 dari 4) — 20 Desember 2026
- **Repositori GitHub:** `https://github.com/Weinssy/Project-MPSI-Warteg-POS`
- **URL Aplikasi Daring (Vercel):** `https://project-mpsi-warteg-pos.vercel.app`
- **Milestone GitHub:** `Minggu 3 — Fast POS Kasir, Struk & Shift Closing`

---

## 1. Pemantauan Progres Berbasis WBS & Roadmap (Format Tabel 6.1 Proposal)

| ID | Aktivitas Proyek (WBS) | Target Roadmap | Progres Rencana | Progres Aktual | Status Deviasi |
| :--- | :--- | :--- | :---: | :---: | :--- |
| A–C | Inisiasi, batas *In/Out of Scope*, *Change Log*, & spesifikasi kebutuhan (WBS 1.1–1.3) | Minggu 1 | 100% | 100% | Tepat Waktu |
| D | Desain basis data PostgreSQL, kebijakan RLS, 5 RPC atomik & *seed* 12 menu (WBS 2.1) | Minggu 1 | 100% | 100% | Tepat Waktu |
| E | Perancangan *wireframe* interaktif & *UI Shell* layar *Fast POS* (WBS 2.2–2.3) | Minggu 1 | 100% | 100% | Tepat Waktu |
| F | Autentikasi staf (`owner`/`kasir`), *middleware* proteksi rute, CRUD Master Menu, & *toggle* *Habis* (WBS 3.1–3.3) | Minggu 2 | 100% | 100% | Tepat Waktu |
| G–H | Modul *Fast POS* live, pembayaran tunai/QRIS idempoten, cetak struk thermal, serta *Buka/Tutup Shift* (WBS 4.1–4.3) | Minggu 3 | 100% | 100% | Tepat Waktu |
| I–L | Modul pengeluaran, laporan arus kas PDF, uji *black-box*/RLS, UAT mitra & serah terima (WBS 5.0–6.0) | Minggu 4 | 0% | 0% | Terjadwal |

**Total Progres Proyek Kumulatif:** **80%** (Milestone Minggu 1, 2, dan 3 tercapai 100%).

---

## 2. Rincian Capaian Teknis Minggu 3 (WBS 4.0)

1. **Layar *Fast POS* Kasir Live (WBS 4.1):**
   - Pembangunan rute `/pos` (`src/app/pos/page.tsx` & `src/components/FastPosTerminal.tsx`) yang terhubung langsung ke tabel `menu_pos` dan shift aktif.
   - Menu berstatus **Habis** tampil terkunci (*disabled*) dan ditolak secara ganda di UI maupun fungsi RPC basis data (Kriteria Penerimaan #2).
   - Mendukung pencarian cepat, filter kategori, pilihan layanan `dine_in` / `take_away`, catatan pesanan opsional, tombol pecahan cepat (`Uang Pas`, `Rp20.000`, `Rp50.000`, `Rp100.000`), serta *toggle* cepat **Tandai Habis / Aktifkan Lagi** langsung dari meja kasir.
2. **Pembayaran Tunai/QRIS Anti-Klik Ganda & Cetak Struk (WBS 4.2):**
   - Integrasi RPC atomik `simpan_transaksi_pos` dengan `client_request_id` (UUID) agar klik ganda atau *retry* jaringan lemah aman tanpa duplikasi transaksi (mitigasi risiko R-04).
   - Validasi penolakan otomatis jika uang tunai diterima kurang dari total tagihan (Kriteria Penerimaan #3), serta pencatatan pas (`kembalian = Rp0`) untuk metode **QRIS Statis**.
   - Dialog struk thermal (`src/components/ReceiptModal.tsx`) dengan dukungan cetak bersih berbasis CSS `@media print` (lebar `80mm`, menyembunyikan navigasi dan kontrol layar) serta riwayat transaksi shift berjalan untuk cetak ulang.
3. **Modul Buka Shift & Tutup Kasir / *Shift Closing* (WBS 4.3):**
   - Pembangunan rute `/shift` (`src/app/shift/page.tsx` & `src/components/ShiftManager.tsx`) terhubung ke RPC `buka_shift_kasir` dan `tutup_shift_kasir`.
   - Menampilkan rekap *real-time* modal kas awal, jumlah transaksi, penjualan tunai, penjualan QRIS, total omzet, dan ekspektasi kas laci (`kas_awal + tunai`).
   - Form tutup kasir dilengkapi pratinjau selisih otomatis (`PAS`, `LEBIH`, `KURANG`), konfirmasi dua langkah sebelum mengunci shift, **Berita Acara Tutup Kasir** siap cetak, dan riwayat shift tertutup yang dibatasi RLS (`kasir` melihat miliknya, `owner` melihat seluruh staf).

---

## 3. Bukti Verifikasi & Pengujian Minggu 3

| Pengujian / Pemeriksaan | Metode | Hasil Observasi |
| :--- | :--- | :--- |
| TypeScript & Unit Tests | `npm run typecheck` & `npm test` (Vitest) | **Lulus:** 0 galat tipe; **14/14** unit test lulus (6 tes kalkulasi POS, 4 tes validasi menu, 4 tes validasi shift & payload RPC). |
| Production Build Next.js | `npm run build` | **Lulus:** Seluruh rute (`/`, `/login`, `/menu`, `/pos`, `/shift`, `/icon.svg`, `Middleware`) berhasil dibuild bersih. |
| Uji RPC & Keamanan DB | Uji langsung via SDK Supabase (`anon` & `kasir`) | **Lulus:** `anon` ditolak; pembukaan shift ganda ditolak; menu *Habis* ditolak; tunai kurang ditolak; *replay* `client_request_id` terdeteksi idempoten (`idempotent_replay: true`); transaksi pasca tutup shift ditolak; perhitungan selisih `-Rp2.000` akurat. |
| Uji E2E Browser Live Vercel | Playwright pada `https://project-mpsi-warteg-pos.vercel.app` | **Lulus (0 galat konsol):** Login `kasir` otomatis menuju `/pos`; buka Shift #1 (`Rp200.000`); kunci *Habis* `Es Teler Premium`; transaksi Tunai `Rp27.000` (`Dine-In`, terima `Rp50.000`, kembali `Rp23.000`) & cetak struk; transaksi QRIS `Rp8.000` (`Take-Away`); tutup Shift #1 dengan hasil `Rp0 (PAS)`. |

---

## 4. Pemantauan Risiko (*Risk Register*) Minggu 3

| ID Risiko | Status Minggu 3 | Perkembangan Mitigasi |
| :--- | :--- | :--- |
| **R-01** | **Terkendali** | Alur kasir 1-ketuk, tombol pecahan cepat, dan *toggle* `Habis` langsung di `/pos` meminimalkan waktu transaksi di jam sibuk. |
| **R-03** | **Terkendali** | Seluruh RPC shift & transaksi memblokir `anon`; riwayat shift tertutup terisolasi sesuai peran (`owner` vs `kasir`). |
| **R-04** | **Terkendali** | Guard idempotensi `client_request_id` (UUID) dan tombol **Coba Lagi (Aman)** aktif untuk mencegah transaksi ganda saat koneksi tidak stabil. |
| **R-05** | **Terkendali** | Menu berstatus *Habis* otomatis nonaktif di `/pos` dan ditolak ulang di database. |
| **R-06** | Terkendali | Milestone Minggu 3 selesai tepat waktu (80% kumulatif). |

---

## 5. Rencana Kerja Minggu 4 — Tahap Akhir & Serah Terima (WBS 5.0 & 6.0)

1. Membangun halaman `/pengeluaran` untuk pencatatan kas keluar harian dalam 5 kategori (`bahan_baku`, `gas`, `kemasan`, `listrik_air`, `operasional_lain`) dengan pembatasan RLS.
2. Membangun halaman `/laporan` terhubung ke RPC `ringkasan_arus_kas` (perbandingan pemasukan tunai/QRIS, pengeluaran per kategori, laba bersih, filter rentang tanggal `owner`, serta cetak/ekspor PDF).
3. Menjalankan uji *Black-Box* penuh, audit keamanan RLS & performa akhir, penyusunan *User Manual* 1 halaman untuk kasir/pemilik, simulasi UAT bersama Warteg Pak Sanam, dan **Laporan Final Minggu 4**.
