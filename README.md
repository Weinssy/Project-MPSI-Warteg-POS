# Sistem Informasi POS Kasir Harian & Pembukuan Arus Kas — Warteg Pak Sanam

> **Mata Kuliah:** Manajemen Proyek Sistem Informasi (MPSI) — Tugas Ujian Akhir Semester (UAS)  
> **Dosen Pengampu:** Fahrul Razi, S.Kom., M.Kom.  
> **Institusi:** Program Studi Sistem Informasi, Fakultas Teknik dan Desain, Institut Teknologi dan Bisnis Ahmad Dahlan Jakarta  
> **Mitra UMKM:** Warteg Pak Sanam — Jalan BDN 1, Cilandak Barat, Jakarta Selatan (09.00–19.00 WIB)

## Anggota Kelompok 5 & Peran (RACI)

| Nama | NIM | Peran Utama |
| :--- | :--- | :--- |
| **Rifa Zam Zami** | 2457201014 | *Project Manager*, *System Analyst*, & *Backend/Database Lead* |
| **Rizky Dwi Saputra** | 2457201005 | *UI/UX Designer* & *Frontend Developer* |
| **Nayla Adelia Putrie** | 2457201012 | *Quality Assurance (QA)*, *Risk Coordinator*, & Dokumentator |

## Batas Ruang Lingkup (Scope Boundary)

Aplikasi ini menangani operasional **kasir harian (*dine-in* & *take-away*)** dan **pembukuan arus kas harian** Warteg Pak Sanam secara **terisolasi 100%** (proyek Supabase, basis data, dan repositori terpisah) dari proyek RPL pre-order katering H-1 (`120 box`).

## Stack Teknologi

- **Frontend & Framework:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4
- **Backend & Database:** Supabase (PostgreSQL 17, Supabase Auth berbasis peran `owner`/`kasir`, Row Level Security ketat tanpa akses anonim, PostgreSQL RPC atomik)
- **Pengujian:** Vitest (unit test) & *Black-Box Testing* + Audit RLS + UAT Mitra
- **Deployment:** Vercel

## Deployment Web Daring

- **Production / Preview Vercel:** https://project-mpsi-warteg-pos.vercel.app (Rute terlindungi oleh autentikasi staf `/login`)

## Roadmap 4 Minggu (Fast Tracking WBS 1.0–6.0)

| Minggu | Fase & Target Utama | WBS Proposal | Status |
| :--- | :--- | :--- | :--- |
| **Minggu 1** | Inisiasi, Desain Sistem, Skema DB/RLS Supabase & UI Shell Wireframe | WBS 1.0 & 2.0 (A–E) | **Selesai** |
| **Minggu 2** | Autentikasi Staf (`owner`/`kasir`) & Master Menu + Status *Habis* | WBS 3.0 (F) | **Selesai** |
| **Minggu 3** | Modul *Fast POS* Live, Cetak Struk & Tutup Kasir (*Shift Closing*) | WBS 4.0 (G–H) | **Selesai** |
| **Minggu 4** | Modul Pengeluaran, Laporan Arus Kas PDF, Audit QA/RLS & UAT Mitra | WBS 5.0 & 6.0 (I–L) | **Selesai** |

Lihat rincian lengkap pada:
- [Roadmap Progres 4 Minggu](docs/ROADMAP.md)
- [Spesifikasi Arsitektur, ERD & Kebijakan RLS](docs/ARCHITECTURE.md)
- [Log Pengendalian Perubahan (Change Log)](docs/CHANGE_LOG.md)
- [Laporan Pengujian, Audit RLS & Ceklist UAT](docs/TESTING_AND_UAT.md)
- [Panduan Pengguna Ringkas (User Manual)](docs/USER_MANUAL.md)
- [Laporan Progres Minggu 1](docs/weekly-reports/week-01.md)
- [Laporan Progres Minggu 2](docs/weekly-reports/week-02.md)
- [Laporan Progres Minggu 3](docs/weekly-reports/week-03.md)
- [Laporan Progres Final Minggu 4](docs/weekly-reports/week-04.md)

## Menjalankan Proyek Secara Lokal

```bash
cp .env.example .env.local
# Isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY proyek Supabase POS
npm install
npm run dev
```

Pengujian dan verifikasi build:

```bash
npm run typecheck
npm test
npm run build
```
