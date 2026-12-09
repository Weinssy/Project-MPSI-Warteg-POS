-- =====================================================================
-- SEED MENU BASELINE POS HARIAN — WARTEG PAK SANAM
-- Diadaptasi dari katalog baseline proyek RPL (mitigasi risiko R-07)
-- dengan kategori khusus kasir harian: nasi, lauk, sayur, minuman, paket
-- =====================================================================

INSERT INTO public.menu_pos (nama, deskripsi, kategori, harga, tersedia, aktif) VALUES
('Nasi Putih Pulen', 'Nasi putih hangat porsi reguler warteg', 'nasi', 6000, TRUE, TRUE),
('Nasi Uduk Gurih', 'Nasi uduk santan rempah daun salam dengan bawang goreng', 'nasi', 8000, TRUE, TRUE),
('Ayam Goreng (Lauk Saja)', 'Ayam goreng gurih bumbu kuning dengan lalapan timun', 'lauk', 18000, TRUE, TRUE),
('Ayam Bakar (Lauk Saja)', 'Ayam bakar madu manis gurih dengan lalapan timun', 'lauk', 18000, TRUE, TRUE),
('Tempe & Tahu Goreng', 'Potongan tahu dan tempe goreng renyah bumbu ketumbar', 'lauk', 2000, TRUE, TRUE),
('Kol Goreng Crispy', 'Kol goreng renyah pelengkap lauk ayam dan bebek', 'sayur', 5000, TRUE, TRUE),
('Es Teh / Teh Hangat', 'Teh melati seduh manis dingin atau hangat', 'minuman', 4000, TRUE, TRUE),
('Es Jeruk / Jeruk Hangat', 'Jeruk peras murni segar dingin atau hangat', 'minuman', 5000, TRUE, TRUE),
('Es Teler Premium', 'Es teler segar isi alpukat, kelapa muda, nangka, dan jeli', 'minuman', 10000, TRUE, TRUE),
('Paket Ayam Goreng Sambal', 'Nasi Putih + Ayam Goreng Sambal + Tempe & Tahu + Lalapan', 'paket', 23000, TRUE, TRUE),
('Paket Ayam Bakar Sambal', 'Nasi Putih + Ayam Bakar Madu Sambal + Tempe & Tahu + Lalapan', 'paket', 23000, TRUE, TRUE),
('Paket Bebek Goreng Sambal', 'Nasi Putih + Bebek Goreng Krispi Sambal + Tempe & Tahu + Lalapan', 'paket', 30000, TRUE, TRUE)
ON CONFLICT (nama) DO NOTHING;
