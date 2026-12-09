# Laporan Progres Mingguan — Minggu 1 (WBS 1.0 & 2.0)

- **Mata Kuliah:** Manajemen Proyek Sistem Informasi (MPSI)
- **Dosen Pengampu:** Fahrul Razi, S.Kom., M.Kom.
- **Kelompok:** Kelompok 5 (Rifa Zam Zami — 2457201014, Rizky Dwi Saputra — 2457201005, Nayla Adelia Putrie — 2457201012)
- **Mitra Proyek:** Warteg Pak Sanam (Jalan BDN 1, Cilandak Barat, Jakarta Selatan)
- **Periode:** Minggu 1 (Sprint 1 dari 4) — 09 Desember 2026
- **Repositori GitHub:** `https://github.com/Weinssy/Project-MPSI-Warteg-POS`
- **Milestone GitHub:** `Minggu 1 — Inisiasi, Arsitektur, DB/RLS & UI Shell`

---

## 1. Pemantauan Progres Berbasis WBS & Roadmap (Format Tabel 6.1 Proposal)

| ID | Aktivitas Proyek (WBS) | Target Roadmap | Progres Rencana | Progres Aktual | Status Deviasi |
| :--- | :--- | :--- | :---: | :---: | :--- |
| A–C | Inisiasi, penetapan ruang lingkup (*In/Out of Scope*), *Change Log*, & spesifikasi kebutuhan (WBS 1.1–1.3) | Minggu 1 | 100% | 100% | Tepat Waktu |
| D | Desain skema basis data PostgreSQL, kebijakan RLS, fungsi RPC atomik & seed menu awal pada proyek Supabase terisolasi (WBS 2.1) | Minggu 1 | 100% | 100% | Tepat Waktu |
| E | Perancangan *wireframe* interaktif & *UI Shell* layar *Fast POS* responsif Next.js + Tailwind CSS v4 (WBS 2.2–2.3) | Minggu 1 | 100% | 100% | Tepat Waktu |
| F | Pengembangan modul autentikasi staf (`owner`/`kasir`) & master menu (WBS 3.0) | Minggu 2 | 0% | 0% | Terjadwal |
| G–H | Pengembangan modul *Fast POS* live, cetak struk & tutup kasir (*shift closing*) (WBS 4.0) | Minggu 3 | 0% | 0% | Terjadwal |
| I–L | Modul pengeluaran, laporan arus kas PDF, pengujian *black-box*/RLS, UAT mitra & serah terima (WBS 5.0–6.0) | Minggu 4 | 0% | 0% | Terjadwal |

**Total Progres Proyek Kumulatif:** **25%** (Milestone Minggu 1 tercapai 100%).

---

## 2. Rincian Capaian Minggu 1

1. **Inisialisasi Repositori & Tata Kelola Proyek:**
   - Pembuatan proyek lokal dan repositori GitHub Public `Weinssy/Project-MPSI-Warteg-POS`.
   - Penyiapan **4 GitHub Milestones** (`Minggu 1`–`Minggu 4`) dan **12 GitHub Issues** berbasis WBS 1.1–6.3 untuk pelacakan kontribusi dan progres transparan (Tabel 5.2 Proposal).
2. **Infrastruktur Basis Data Supabase Terisolasi (`ap-southeast-1`):**
   - Pembuatan proyek Supabase baru khusus POS (`Project-MPSI-Warteg-POS`) terpisah 100% dari sistem katering RPL (`120 box`).
   - Implementasi migrasi SQL `202612090001_init_pos_schema.sql`: 6 tabel (`staff_profiles`, `menu_pos`, `shift_kasir`, `transaksi_pos`, `detail_transaksi_pos`, `pengeluaran`), kebijakan **Row Level Security (RLS)** ketat dengan `0` akses untuk `anon`, serta 5 fungsi PostgreSQL RPC atomik (`toggle_status_menu`, `buka_shift_kasir`, `simpan_transaksi_pos` anti-klik ganda, `tutup_shift_kasir`, dan `ringkasan_arus_kas`).
   - Seed 12 menu awal Warteg Pak Sanam (mitigasi risiko R-07).
3. **Purwarupa Antarmuka (*UI Shell* & *Wireframe* Interaktif):**
   - Inisialisasi aplikasi Next.js 15 + TypeScript + Tailwind CSS v4 dengan sistem desain autentik Warteg Pak Sanam (palet krem/espresso/terakota, kontras tinggi, tombol layar sentuh minimal 44px).
   - Pratinjau interaktif layar *Fast POS* (simulasi tap menu, tombol *Habis* yang mengunci item, pilihan *dine-in/take-away*, serta hitung kembalian tunai vs QRIS).
4. **Verifikasi Teknis Awal:**
   - `npm run typecheck` (`tsc --noEmit`): 0 galat.
   - `npm test` (Vitest): 6/6 unit test kalkulasi keranjang, tolak menu *Habis*, validasi tunai kurang, dan rekonsiliasi selisih kas lulus 100%.
   - `npm run build`: build produksi Next.js berhasil bersih.

---

## 3. Catatan Pengendalian Perubahan (*Change Request*)

- **CR-01 (Approved):** Penyesuaian stack frontend ke Next.js 15 App Router + TypeScript + Tailwind CSS v4 (selaras dengan `Project-RPL-Warteg-Catering` tanpa biaya tambahan).
- **CR-02 (Approved):** Pemadatan jadwal 8 Minggu → 4 Sprint Mingguan (*fast tracking* Bab 6.5) dengan seluruh paket kerja WBS 1.0–6.0 tetap dipertahankan.

---

## 4. Pemantauan Risiko (*Risk Register*) Minggu 1

| ID Risiko | Deskripsi Singkat | Status Minggu 1 | Tindakan Mitigasi yang Sudah Diterapkan |
| :--- | :--- | :--- | :--- |
| **R-01** | Kesulitan adaptasi kasir di jam sibuk | Terkendali | Desain tombol menu besar 1-ketuk pada purwarupa *Fast POS*. |
| **R-02** | *Scope creep* penggabungan fitur katering | Terkendali | Database & repo dipisah total dari `Project-RPL-Warteg-Catering`. |
| **R-03** | Kebocoran kebijakan RLS Supabase | Terkendali | RLS aktif di 6/6 tabel, `REVOKE ALL` dari `anon`, mutasi kritis lewat RPC. |
| **R-04** | Gangguan koneksi internet saat transaksi | Pemantauan | Kolom unik `client_request_id` (UUID) untuk proteksi anti-duplikasi sudah diterapkan di skema DB; UI *retry* dibangun di Minggu 3. |
| **R-05** | Salah input harga / lupa tandai *Habis* | Pemantauan | Constraint `CHECK (harga > 0)` di DB + RPC khusus `toggle_status_menu`. |
| **R-06** | Bentrok jadwal akademik tim | Terkendali | Roadmap dipadatkan ke 4 sprint mingguan dengan pembagian PIC jelas. |
| **R-07** | Keterlambatan konfirmasi daftar menu mitra | **Selesai Dimitigasi** | 12 menu baseline dari proyek RPL sudah di-seed ke tabel `menu_pos`. |

---

## 5. Rencana Kerja Minggu 2 (WBS 3.0)

1. Implementasi halaman `/login` dengan Supabase Auth (`owner` dan `kasir`) serta *middleware* proteksi rute.
2. Implementasi halaman `/menu` untuk CRUD daftar menu satuan (`owner`) dan *toggle* cepat status **Tersedia / Habis** (`owner` & `kasir`).
3. Deployment preview pertama ke Vercel agar dosen dapat mencoba aplikasi langsung lewat tautan daring.
4. Penyusunan Laporan Progres Minggu 2 (`.md` & `.docx`).
