# Log Pengendalian Perubahan (Change Request Log — Bab 6.4 Proposal MPSI)

Setiap penyesuaian terhadap dokumen baseline Proposal MPSI dicatat secara formal mengikuti prosedur pengendalian perubahan pada Bab 6.4 dan Tabel 6.2 Proposal.

| ID CR | Tanggal | Kategori | Deskripsi Perubahan | Analisis Dampak (*Triple Constraint*) | Keputusan | PIC |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **CR-01** | 09 Des 2026 | Teknis / Arsitektur | Peningkatan stack frontend dari *HTML5 + Tailwind CSS + Vanilla JS* (Bab 3.2 Proposal) menjadi **Next.js 15 (App Router) + TypeScript + Tailwind CSS v4** dengan hosting **Vercel** + **Supabase**. | **Scope:** Tetap 100% sesuai Tabel 3.3. **Time:** Mempercepat pengembangan komponen UI modular & seragam dengan ekosistem `Project-RPL-Warteg-Catering`. **Cost:** Rp0 tambahan (tier gratis Vercel & Supabase). **Quality:** Meningkatkan keamanan sesi *server-side* & *type-safety*. | **Diterima (*Approved*)** | Rifa Zam Zami (PM) |
| **CR-02** | 09 Des 2026 | Jadwal (*Fast Tracking*) | Pemadatan baseline jadwal dari **8 Minggu** (Gambar 3.2 Proposal) menjadi **4 Sprint Mingguan** menjelang batas UAS dengan teknik *fast tracking* (paralelisasi aktivitas desain, backend, dan frontend sesuai Bab 6.5 Proposal). | **Scope:** Tidak ada pengurangan fitur (seluruh WBS 1.0–6.0 tetap dipenuhi). **Time:** Terkompresi menjadi 4 minggu dengan pelaporan mingguan wajib ke dosen. **Cost:** Tetap dalam pagu anggaran. **Quality:** Standar uji *Black-Box*, RLS, dan UAT tetap wajib 100% lulus di Minggu 4. | **Diterima (*Approved*)** | Rifa Zam Zami (PM) |
