# Panduan Pengguna Ringkas (1 Halaman) — POS Kasir & Arus Kas Warteg Pak Sanam

**Tautan Aplikasi:** `https://project-mpsi-warteg-pos.vercel.app`  
**Jam Operasional:** 09.00–19.00 WIB · **Catatan:** Sistem ini terpisah total dari pesanan katering *pre-order* H-1 (120 box).

---

## A. Panduan Cepat Kasir Harian (3 Langkah Utama)

1. **Masuk & Buka Shift Pagi**
   - Buka aplikasi di HP/tablet kasir, lalu **Login** dengan akun kasir dari pemilik.
   - Pada layar **Fast POS** (`/pos`), masukkan **Modal Kas Awal** di laci (misalnya `Rp200.000`), lalu tekan **Buka Shift & Mulai Kasir**.
2. **Melayani Pembeli (*Fast POS*)**
   - Pilih **Dine-In** (makan di tempat) atau **Take-Away** (bungkus).
   - Ketuk kartu menu untuk menambahkan pesanan (**+1** tiap ketukan). Menu berstatus **Habis** otomatis abu-abu dan terkunci.
   - Jika lauk baru saja habis di etalase, tekan tulisan **Tandai Habis** di bawah kartu menu tersebut.
   - Pilih metode bayar:
     - **Tunai:** tekan tombol **Uang Pas** / pecahan (`Rp20.000`, `Rp50.000`, `Rp100.000`) atau ketik nominal uang pembeli. Pastikan kolom hijau **Kembalian** tampil.
     - **QRIS Statis:** pastikan pelanggan sudah selesai memindai QRIS warteg sebelum menyimpan.
   - Tekan **Bayar & Terbitkan Struk**, lalu klik **Cetak Struk** bila pembeli meminta nota atau **Transaksi Baru** untuk pelanggan berikutnya.
   - *Jika sinyal lambat/terputus:* tekan **Coba Lagi (Aman)** — sistem mencegah transaksi tercatat ganda.
3. **Catat Belanja & Tutup Kasir Malam**
   - Jika ada pembelian darurat (gas, plastik, es batu), buka menu **Pengeluaran Belanja** (`/pengeluaran`), pilih kategori, isi nominal & keterangan, lalu **Simpan Pengeluaran**.
   - Saat warung tutup, buka **Tutup Kasir (Shift)** (`/shift`), hitung uang tunai fisik di laci (termasuk modal awal), masukkan ke kolom **Kas Fisik Akhir**, periksa status selisih (`PAS` / `LEBIH` / `KURANG`), lalu tekan **Lanjut Tutup Kasir → Konfirmasi & Kunci**.

---

## B. Panduan Tambahan Pemilik (*Owner*)

- **Kelola Menu & Harga (`/menu`):** Klik **Tambah Menu Baru**, **Edit** untuk ubah harga/nama, atau **Arsip** untuk menonaktifkan menu tanpa menghapus riwayat transaksi lama.
- **Koreksi Pengeluaran (`/pengeluaran`):** Hanya akun *Owner* yang dapat mengedit atau menghapus catatan pengeluaran seluruh staf.
- **Pantau Laba Bersih & Cetak PDF (`/laporan`):** Pilih rentang tanggal (`Hari Ini`, `7 Hari Terakhir`, `Bulan Ini`, atau tanggal khusus), tekan **Terapkan Filter**, lalu tekan **Cetak / Simpan PDF** untuk menyimpan arsip laporan bulanan.
- **Pantau Kinerja Staf (`/shift`):** Lihat riwayat seluruh shift tertutup beserta selisih kas laci per kasir.
