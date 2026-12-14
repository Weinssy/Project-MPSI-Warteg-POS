# Laporan Progres Mingguan — Minggu 2 (WBS 3.0)

- **Mata Kuliah:** Manajemen Proyek Sistem Informasi (MPSI)
- **Dosen Pengampu:** Fahrul Razi, S.Kom., M.Kom.
- **Kelompok:** Kelompok 5 (Rifa Zam Zami — 2457201014, Rizky Dwi Saputra — 2457201005, Nayla Adelia Putrie — 2457201012)
- **Mitra Proyek:** Warteg Pak Sanam (Jalan BDN 1, Cilandak Barat, Jakarta Selatan)
- **Periode:** Minggu 2 (Sprint 2 dari 4) — 14 Desember 2026
- **Repositori GitHub:** `https://github.com/Weinssy/Project-MPSI-Warteg-POS`
- **URL Aplikasi Daring (Vercel):** `https://project-mpsi-warteg-pos.vercel.app`
- **Milestone GitHub:** `Minggu 2 — Autentikasi Peran & Master Menu Harian`

---

## 1. Pemantauan Progres Berbasis WBS & Roadmap (Format Tabel 6.1 Proposal)

| ID | Aktivitas Proyek (WBS) | Target Roadmap | Progres Rencana | Progres Aktual | Status Deviasi |
| :--- | :--- | :--- | :---: | :---: | :--- |
| A–C | Inisiasi, penetapan ruang lingkup (*In/Out of Scope*), *Change Log*, & spesifikasi kebutuhan (WBS 1.1–1.3) | Minggu 1 | 100% | 100% | Tepat Waktu |
| D | Desain skema basis data PostgreSQL, kebijakan RLS, fungsi RPC atomik & seed menu awal (WBS 2.1) | Minggu 1 | 100% | 100% | Tepat Waktu |
| E | Perancangan *wireframe* interaktif & *UI Shell* layar *Fast POS* responsif (WBS 2.2–2.3) | Minggu 1 | 100% | 100% | Tepat Waktu |
| F | Pengembangan autentikasi staf (`owner`/`kasir`), proteksi rute *middleware*, CRUD Master Menu, *toggle* status *Habis* via RPC, dan deployment Vercel (WBS 3.1–3.3) | Minggu 2 | 100% | 100% | Tepat Waktu |
| G–H | Pengembangan modul *Fast POS* live, cetak struk & tutup kasir (*shift closing*) (WBS 4.0) | Minggu 3 | 0% | 0% | Terjadwal |
| I–L | Modul pengeluaran, laporan arus kas PDF, pengujian *black-box*/RLS, UAT mitra & serah terima (WBS 5.0–6.0) | Minggu 4 | 0% | 0% | Terjadwal |

**Total Progres Proyek Kumulatif:** **50%** (Milestone Minggu 1 & Minggu 2 tercapai 100%).

---

## 2. Rincian Capaian Minggu 2 (WBS 3.0)

1. **Autentikasi Staf Berbasis Peran & Proteksi Rute (WBS 3.1):**
   - Penyiapan 2 akun staf aktif pada Supabase Auth & `public.staff_profiles` untuk peran **`owner`** dan **`kasir`**.
   - Pembangunan halaman `/login` dengan validasi *server-side* melalui Supabase Auth (`signInWithPassword`), bebas dari pemeriksaan kata sandi di sisi peramban (memenuhi standar Tabel 3.7 Security).
   - Implementasi *Next.js Middleware* (`src/middleware.ts` & `src/lib/supabase/middleware.ts`) dan `requireAuthenticatedStaff()` untuk menutup total rute `/` dan `/menu` dari pengunjung anonim (`HTTP 307 -> /login`).
2. **CRUD Master Menu Satuan Khusus Owner (WBS 3.2):**
   - Pembangunan halaman `/menu` (`src/components/MenuManager.tsx`) yang mendukung pencarian menu, filter kategori (`paket`, `nasi`, `lauk`, `sayur`, `minuman`), dan filter status (`Aktif`, `Tersedia`, `Habis`, `Nonaktif`).
   - Fitur tambah menu baru, edit harga/nama/kategori/deskripsi, dan arsip menu (nonaktifkan/aktifkan tanpa merusak relasi riwayat transaksi) khusus untuk peran `owner`.
   - Validasi input harga positif (`> Rp0`) berbasis Zod (`src/lib/menu-validation.ts`) sebagai mitigasi risiko R-05.
3. **Tombol Cepat Status *Tersedia / Habis* & Deployment Vercel (WBS 3.3):**
   - Tombol 1-ketuk **Tandai Habis / Tandai Tersedia** terhubung ke RPC PostgreSQL `toggle_status_menu` yang dapat dijalankan oleh **baik `owner` maupun `kasir`**, sementara hak ubah harga & tambah/hapus menu tetap ditolak bagi `kasir` oleh kebijakan RLS.
   - Deployment daring ke Vercel region Singapura (`sin1`) di `https://project-mpsi-warteg-pos.vercel.app`.

---

## 3. Bukti Verifikasi & Pengujian Minggu 2

| Pengujian / Pemeriksaan | Metode | Hasil Observasi |
| :--- | :--- | :--- |
| TypeScript & Unit Tests | `npm run typecheck` & `npm test` (Vitest) | **Lulus:** 0 galat tipe; **10/10** unit test lulus (6 tes kalkulasi POS + 4 tes validasi menu). |
| Production Build Next.js | `npm run build` | **Lulus:** Rute `/`, `/login`, `/menu`, `/icon.svg`, dan `Middleware` berhasil dibuild bersih. |
| Isolasi Peran & RLS Supabase | Uji API langsung (`anon`, `owner`, `kasir`) | **Lulus:** `anon` ditolak (*permission denied*); `kasir` gagal *INSERT/UPDATE* harga (`violates row-level security policy`) namun berhasil *toggle* status via RPC `toggle_status_menu`; `owner` CRUD penuh berhasil. |
| Uji Browser End-to-End (Live Vercel) | Playwright pada `https://project-mpsi-warteg-pos.vercel.app` | **Lulus:** Akses `/` tanpa login teralihkan ke `/login`; login `owner` membuka kontrol CRUD penuh (12 menu); login `kasir` menyembunyikan tombol CRUD dan sukses menandai menu *Habis* serta mengembalikannya ke *Tersedia*. |

---

## 4. Pemantauan Risiko (*Risk Register*) Minggu 2

| ID Risiko | Status Minggu 2 | Perkembangan Mitigasi |
| :--- | :--- | :--- |
| **R-01** | Terkendali | Tombol *Tandai Habis* dibuat minimal 44 piksel agar mudah ditekan di layar sentuh saat jam makan siang. |
| **R-02** | Terkendali | Katalog `/menu` terisolasi penuh dari kuota katering `120 box` proyek RPL. |
| **R-03** | **Teruji Ketat** | Diverifikasi langsung pada sesi `anon`, `kasir`, dan `owner`: akses anonim tertutup total dan kasir diblokir RLS dari modifikasi harga/katalog. |
| **R-05** | **Terkendali** | Skema Zod + constraint DB menolak harga <= Rp0; kasir hanya dapat mengubah status ketersediaan via RPC. |
| **R-06** | Terkendali | Progres Minggu 2 selesai tepat waktu sesuai Roadmap 4 Sprint. |

---

## 5. Rencana Kerja Minggu 3 (WBS 4.0)

1. Menghubungkan halaman `/pos` (*Fast POS* Kasir) secara langsung ke tabel `menu_pos` dan shift kasir aktif, dengan kartu menu berstatus **Habis** terkunci otomatis (*disabled*).
2. Mengintegrasikan pembayaran Tunai (validasi uang kurang & hitung kembalian) dan QRIS ke fungsi RPC atomik `simpan_transaksi_pos` (proteksi anti-klik ganda `client_request_id` dan tombol coba lagi untuk mitigasi R-04) serta tampilan cetak struk via CSS `@media print`.
3. Membangun halaman `/shift` untuk *Buka Shift* (modal kas awal via `buka_shift_kasir`) dan *Tutup Kasir / Shift Closing* (rekonsiliasi kas fisik vs ekspektasi sistem via `tutup_shift_kasir`).
4. Penyusunan Laporan Progres Minggu 3 (`.md` & `.docx`).
