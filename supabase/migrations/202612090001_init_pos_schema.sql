-- =====================================================================
-- MIGRASI AWAL SKEMA DATABASE POS KASIR HARIAN & ARUS KAS
-- Mitra      : Warteg Pak Sanam (Jalan BDN 1, Cilandak Barat, Jakarta Selatan)
-- Mata Kuliah: Manajemen Proyek Sistem Informasi (MPSI) — Kelompok 5
-- Catatan    : Terisolasi 100% dari proyek RPL Katering Pre-Order (120 box)
-- =====================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ---------------------------------------------------------------------
-- 1. TABEL INTI
-- ---------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.staff_profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    nama TEXT NOT NULL CHECK (char_length(trim(nama)) >= 2),
    role TEXT NOT NULL CHECK (role IN ('owner', 'kasir')),
    aktif BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.menu_pos (
    id BIGSERIAL PRIMARY KEY,
    nama TEXT NOT NULL UNIQUE CHECK (char_length(trim(nama)) >= 2),
    deskripsi TEXT,
    kategori TEXT NOT NULL CHECK (kategori IN ('nasi', 'lauk', 'sayur', 'minuman', 'paket')),
    harga INTEGER NOT NULL CHECK (harga > 0),
    tersedia BOOLEAN NOT NULL DEFAULT TRUE,
    aktif BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.shift_kasir (
    id BIGSERIAL PRIMARY KEY,
    kasir_id UUID NOT NULL REFERENCES public.staff_profiles(id),
    tanggal DATE NOT NULL DEFAULT (NOW() AT TIME ZONE 'Asia/Jakarta')::DATE,
    waktu_buka TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    waktu_tutup TIMESTAMPTZ,
    kas_awal INTEGER NOT NULL CHECK (kas_awal >= 0),
    total_tunai_sistem INTEGER NOT NULL DEFAULT 0 CHECK (total_tunai_sistem >= 0),
    total_qris_sistem INTEGER NOT NULL DEFAULT 0 CHECK (total_qris_sistem >= 0),
    kas_fisik_akhir INTEGER CHECK (kas_fisik_akhir >= 0),
    selisih_kas INTEGER,
    catatan TEXT,
    status TEXT NOT NULL DEFAULT 'terbuka' CHECK (status IN ('terbuka', 'tertutup'))
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_shift_kasir_terbuka_per_kasir
    ON public.shift_kasir (kasir_id)
    WHERE status = 'terbuka';

CREATE INDEX IF NOT EXISTS idx_shift_kasir_tanggal
    ON public.shift_kasir (tanggal DESC);

CREATE TABLE IF NOT EXISTS public.transaksi_pos (
    id BIGSERIAL PRIMARY KEY,
    kode_struk TEXT NOT NULL UNIQUE,
    shift_id BIGINT NOT NULL REFERENCES public.shift_kasir(id),
    kasir_id UUID NOT NULL REFERENCES public.staff_profiles(id),
    jenis_layanan TEXT NOT NULL CHECK (jenis_layanan IN ('dine_in', 'take_away')),
    metode_bayar TEXT NOT NULL CHECK (metode_bayar IN ('tunai', 'qris')),
    total_tagihan INTEGER NOT NULL CHECK (total_tagihan > 0),
    uang_diterima INTEGER NOT NULL CHECK (uang_diterima >= total_tagihan),
    uang_kembalian INTEGER NOT NULL CHECK (uang_kembalian >= 0),
    catatan TEXT,
    client_request_id UUID NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_transaksi_pos_shift_id
    ON public.transaksi_pos (shift_id);

CREATE INDEX IF NOT EXISTS idx_transaksi_pos_created_at
    ON public.transaksi_pos (created_at DESC);

CREATE TABLE IF NOT EXISTS public.detail_transaksi_pos (
    id BIGSERIAL PRIMARY KEY,
    transaksi_id BIGINT NOT NULL REFERENCES public.transaksi_pos(id) ON DELETE CASCADE,
    menu_id BIGINT NOT NULL REFERENCES public.menu_pos(id),
    nama_menu_snapshot TEXT NOT NULL,
    harga_satuan INTEGER NOT NULL CHECK (harga_satuan > 0),
    qty INTEGER NOT NULL CHECK (qty > 0),
    subtotal INTEGER NOT NULL CHECK (subtotal > 0)
);

CREATE INDEX IF NOT EXISTS idx_detail_transaksi_pos_transaksi_id
    ON public.detail_transaksi_pos (transaksi_id);

CREATE INDEX IF NOT EXISTS idx_detail_transaksi_pos_menu_id
    ON public.detail_transaksi_pos (menu_id);

CREATE TABLE IF NOT EXISTS public.pengeluaran (
    id BIGSERIAL PRIMARY KEY,
    shift_id BIGINT REFERENCES public.shift_kasir(id) ON DELETE SET NULL,
    dicatat_oleh UUID NOT NULL REFERENCES public.staff_profiles(id),
    tanggal DATE NOT NULL DEFAULT (NOW() AT TIME ZONE 'Asia/Jakarta')::DATE,
    kategori TEXT NOT NULL CHECK (kategori IN ('bahan_baku', 'gas', 'kemasan', 'listrik_air', 'operasional_lain')),
    keterangan TEXT NOT NULL CHECK (char_length(trim(keterangan)) > 0),
    nominal INTEGER NOT NULL CHECK (nominal > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pengeluaran_tanggal
    ON public.pengeluaran (tanggal DESC);

CREATE INDEX IF NOT EXISTS idx_pengeluaran_dicatat_oleh
    ON public.pengeluaran (dicatat_oleh);

-- ---------------------------------------------------------------------
-- 2. TRIGGER UPDATED_AT
-- ---------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
    NEW.updated_at := NOW();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_staff_profiles_updated_at ON public.staff_profiles;
CREATE TRIGGER trg_staff_profiles_updated_at
    BEFORE UPDATE ON public.staff_profiles
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_menu_pos_updated_at ON public.menu_pos;
CREATE TRIGGER trg_menu_pos_updated_at
    BEFORE UPDATE ON public.menu_pos
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------
-- 3. HELPER OTORISASI PERAN (OWNER & KASIR)
-- ---------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.current_staff_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT sp.role
    FROM public.staff_profiles sp
    WHERE sp.id = (SELECT auth.uid())
      AND sp.aktif = TRUE
    LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_active_staff()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT COALESCE(public.current_staff_role() IN ('owner', 'kasir'), FALSE);
$$;

CREATE OR REPLACE FUNCTION public.is_owner()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT COALESCE(public.current_staff_role() = 'owner', FALSE);
$$;

-- ---------------------------------------------------------------------
-- 4. KEBIJAKAN ROW LEVEL SECURITY (0 AKSES ANONIM — R-03 & TABEL 3.7)
-- ---------------------------------------------------------------------

REVOKE ALL ON TABLE
    public.staff_profiles,
    public.menu_pos,
    public.shift_kasir,
    public.transaksi_pos,
    public.detail_transaksi_pos,
    public.pengeluaran
FROM anon;

ALTER TABLE public.staff_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_pos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shift_kasir ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transaksi_pos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.detail_transaksi_pos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pengeluaran ENABLE ROW LEVEL SECURITY;

-- staff_profiles
CREATE POLICY "staff_profiles_select_self_or_owner"
    ON public.staff_profiles FOR SELECT TO authenticated
    USING (id = (SELECT auth.uid()) OR public.is_owner());

CREATE POLICY "staff_profiles_owner_insert"
    ON public.staff_profiles FOR INSERT TO authenticated
    WITH CHECK (public.is_owner());

CREATE POLICY "staff_profiles_owner_update"
    ON public.staff_profiles FOR UPDATE TO authenticated
    USING (public.is_owner())
    WITH CHECK (public.is_owner());

CREATE POLICY "staff_profiles_owner_delete"
    ON public.staff_profiles FOR DELETE TO authenticated
    USING (public.is_owner());

-- menu_pos (kasir baca menu; ubah status Habis wajib lewat RPC toggle_status_menu)
CREATE POLICY "menu_pos_select_active_staff"
    ON public.menu_pos FOR SELECT TO authenticated
    USING (public.is_active_staff());

CREATE POLICY "menu_pos_owner_insert"
    ON public.menu_pos FOR INSERT TO authenticated
    WITH CHECK (public.is_owner());

CREATE POLICY "menu_pos_owner_update"
    ON public.menu_pos FOR UPDATE TO authenticated
    USING (public.is_owner())
    WITH CHECK (public.is_owner());

CREATE POLICY "menu_pos_owner_delete"
    ON public.menu_pos FOR DELETE TO authenticated
    USING (public.is_owner());

-- shift_kasir (buka/tutup shift melalui RPC atomik; kasir hanya lihat shift sendiri)
CREATE POLICY "shift_kasir_select_own_or_owner"
    ON public.shift_kasir FOR SELECT TO authenticated
    USING (public.is_owner() OR (public.is_active_staff() AND kasir_id = (SELECT auth.uid())));

-- transaksi_pos (mutasi hanya via RPC simpan_transaksi_pos)
CREATE POLICY "transaksi_pos_select_own_or_owner"
    ON public.transaksi_pos FOR SELECT TO authenticated
    USING (public.is_owner() OR (public.is_active_staff() AND kasir_id = (SELECT auth.uid())));

-- detail_transaksi_pos
CREATE POLICY "detail_transaksi_pos_select_own_or_owner"
    ON public.detail_transaksi_pos FOR SELECT TO authenticated
    USING (
        public.is_owner()
        OR EXISTS (
            SELECT 1
            FROM public.transaksi_pos t
            WHERE t.id = detail_transaksi_pos.transaksi_id
              AND t.kasir_id = (SELECT auth.uid())
              AND public.is_active_staff()
        )
    );

-- pengeluaran (kasir bisa mencatat pengeluaran baru & melihat catatannya; owner akses penuh)
CREATE POLICY "pengeluaran_select_own_or_owner"
    ON public.pengeluaran FOR SELECT TO authenticated
    USING (public.is_owner() OR (public.is_active_staff() AND dicatat_oleh = (SELECT auth.uid())));

CREATE POLICY "pengeluaran_insert_active_staff"
    ON public.pengeluaran FOR INSERT TO authenticated
    WITH CHECK (public.is_active_staff() AND dicatat_oleh = (SELECT auth.uid()));

CREATE POLICY "pengeluaran_owner_update"
    ON public.pengeluaran FOR UPDATE TO authenticated
    USING (public.is_owner())
    WITH CHECK (public.is_owner());

CREATE POLICY "pengeluaran_owner_delete"
    ON public.pengeluaran FOR DELETE TO authenticated
    USING (public.is_owner());

-- ---------------------------------------------------------------------
-- 5. POSTGRESQL DATABASE FUNCTIONS (RPC ATOMIK)
-- ---------------------------------------------------------------------

-- 5.1 Toggle cepat status Tersedia / Habis oleh owner maupun kasir tanpa izin ubah harga
CREATE OR REPLACE FUNCTION public.toggle_status_menu(
    p_menu_id BIGINT,
    p_tersedia BOOLEAN
)
RETURNS public.menu_pos
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_row public.menu_pos;
BEGIN
    IF NOT public.is_active_staff() THEN
        RAISE EXCEPTION 'Akses ditolak: hanya staf terautentikasi yang diizinkan.';
    END IF;

    UPDATE public.menu_pos
    SET tersedia = p_tersedia
    WHERE id = p_menu_id
      AND aktif = TRUE
    RETURNING * INTO v_row;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Menu dengan ID % tidak ditemukan atau tidak aktif.', p_menu_id;
    END IF;

    RETURN v_row;
END;
$$;

-- 5.2 Buka shift kasir (input modal kas awal)
CREATE OR REPLACE FUNCTION public.buka_shift_kasir(
    p_kas_awal INTEGER,
    p_catatan TEXT DEFAULT NULL
)
RETURNS public.shift_kasir
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := (SELECT auth.uid());
    v_shift public.shift_kasir;
BEGIN
    IF NOT public.is_active_staff() THEN
        RAISE EXCEPTION 'Akses ditolak: akun staf tidak aktif atau belum terverifikasi.';
    END IF;

    IF p_kas_awal IS NULL OR p_kas_awal < 0 THEN
        RAISE EXCEPTION 'Nominal kas awal wajib bernilai >= 0.';
    END IF;

    IF EXISTS (
        SELECT 1 FROM public.shift_kasir
        WHERE kasir_id = v_uid AND status = 'terbuka'
    ) THEN
        RAISE EXCEPTION 'Masih terdapat shift kasir yang terbuka. Tutup shift sebelumnya terlebih dahulu.';
    END IF;

    INSERT INTO public.shift_kasir (kasir_id, kas_awal, catatan, status)
    VALUES (v_uid, p_kas_awal, NULLIF(trim(COALESCE(p_catatan, '')), ''), 'terbuka')
    RETURNING * INTO v_shift;

    RETURN v_shift;
END;
$$;

-- 5.3 Simpan transaksi Fast POS secara atomik & idempoten (anti klik ganda)
CREATE OR REPLACE FUNCTION public.simpan_transaksi_pos(
    p_shift_id BIGINT,
    p_jenis_layanan TEXT,
    p_metode_bayar TEXT,
    p_uang_diterima INTEGER,
    p_items JSONB,
    p_client_request_id UUID,
    p_catatan TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := (SELECT auth.uid());
    v_existing public.transaksi_pos;
    v_shift public.shift_kasir;
    v_item JSONB;
    v_menu public.menu_pos;
    v_qty INTEGER;
    v_total INTEGER := 0;
    v_uang_diterima INTEGER;
    v_kembalian INTEGER;
    v_kode_struk TEXT;
    v_trx_id BIGINT;
BEGIN
    IF NOT public.is_active_staff() THEN
        RAISE EXCEPTION 'Akses ditolak: hanya staf kasir atau pemilik yang dapat mencatat transaksi.';
    END IF;

    IF p_client_request_id IS NULL THEN
        RAISE EXCEPTION 'client_request_id wajib disertakan untuk mencegah duplikasi transaksi.';
    END IF;

    -- Cek idempotensi (anti klik ganda)
    SELECT * INTO v_existing
    FROM public.transaksi_pos
    WHERE client_request_id = p_client_request_id;

    IF FOUND THEN
        RETURN jsonb_build_object(
            'transaksi_id', v_existing.id,
            'kode_struk', v_existing.kode_struk,
            'total_tagihan', v_existing.total_tagihan,
            'uang_diterima', v_existing.uang_diterima,
            'uang_kembalian', v_existing.uang_kembalian,
            'idempotent_replay', TRUE
        );
    END IF;

    IF p_jenis_layanan NOT IN ('dine_in', 'take_away') THEN
        RAISE EXCEPTION 'Jenis layanan tidak valid (gunakan dine_in atau take_away).';
    END IF;

    IF p_metode_bayar NOT IN ('tunai', 'qris') THEN
        RAISE EXCEPTION 'Metode bayar tidak valid (gunakan tunai atau qris).';
    END IF;

    IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
        RAISE EXCEPTION 'Keranjang transaksi tidak boleh kosong.';
    END IF;

    -- Kunci baris shift aktif
    SELECT * INTO v_shift
    FROM public.shift_kasir
    WHERE id = p_shift_id
    FOR UPDATE;

    IF NOT FOUND OR v_shift.status <> 'terbuka' THEN
        RAISE EXCEPTION 'Shift kasir tidak ditemukan atau sudah ditutup.';
    END IF;

    IF v_shift.kasir_id <> v_uid AND NOT public.is_owner() THEN
        RAISE EXCEPTION 'Anda tidak memiliki akses mencatat transaksi pada shift kasir lain.';
    END IF;

    -- Validasi seluruh item & hitung total di sisi server
    FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
    LOOP
        v_qty := COALESCE((v_item ->> 'qty')::INTEGER, 0);
        IF v_qty <= 0 THEN
            RAISE EXCEPTION 'Jumlah porsi setiap item harus lebih dari 0.';
        END IF;

        SELECT * INTO v_menu
        FROM public.menu_pos
        WHERE id = (v_item ->> 'menu_id')::BIGINT
          AND aktif = TRUE;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Menu ID % tidak ditemukan atau tidak aktif.', v_item ->> 'menu_id';
        END IF;

        IF NOT v_menu.tersedia THEN
            RAISE EXCEPTION 'Menu "%" sedang berstatus Habis dan tidak dapat dipesan.', v_menu.nama;
        END IF;

        v_total := v_total + (v_menu.harga * v_qty);
    END LOOP;

    IF p_metode_bayar = 'tunai' THEN
        IF p_uang_diterima IS NULL OR p_uang_diterima < v_total THEN
            RAISE EXCEPTION 'Uang tunai diterima (Rp%) kurang dari total tagihan (Rp%).', COALESCE(p_uang_diterima, 0), v_total;
        END IF;
        v_uang_diterima := p_uang_diterima;
        v_kembalian := p_uang_diterima - v_total;
    ELSE
        v_uang_diterima := v_total;
        v_kembalian := 0;
    END IF;

    v_kode_struk := 'POS-' || TO_CHAR(NOW() AT TIME ZONE 'Asia/Jakarta', 'YYYYMMDD') || '-' || UPPER(SUBSTRING(REPLACE(p_client_request_id::TEXT, '-', ''), 1, 6));

    INSERT INTO public.transaksi_pos (
        kode_struk,
        shift_id,
        kasir_id,
        jenis_layanan,
        metode_bayar,
        total_tagihan,
        uang_diterima,
        uang_kembalian,
        catatan,
        client_request_id
    )
    VALUES (
        v_kode_struk,
        p_shift_id,
        v_uid,
        p_jenis_layanan,
        p_metode_bayar,
        v_total,
        v_uang_diterima,
        v_kembalian,
        NULLIF(trim(COALESCE(p_catatan, '')), ''),
        p_client_request_id
    )
    RETURNING id INTO v_trx_id;

    -- Simpan detail item dengan snapshot nama & harga saat transaksi
    FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
    LOOP
        v_qty := (v_item ->> 'qty')::INTEGER;
        SELECT * INTO v_menu
        FROM public.menu_pos
        WHERE id = (v_item ->> 'menu_id')::BIGINT;

        INSERT INTO public.detail_transaksi_pos (
            transaksi_id,
            menu_id,
            nama_menu_snapshot,
            harga_satuan,
            qty,
            subtotal
        )
        VALUES (
            v_trx_id,
            v_menu.id,
            v_menu.nama,
            v_menu.harga,
            v_qty,
            v_menu.harga * v_qty
        );
    END LOOP;

    -- Perbarui akumulasi shift aktif
    IF p_metode_bayar = 'tunai' THEN
        UPDATE public.shift_kasir
        SET total_tunai_sistem = total_tunai_sistem + v_total
        WHERE id = p_shift_id;
    ELSE
        UPDATE public.shift_kasir
        SET total_qris_sistem = total_qris_sistem + v_total
        WHERE id = p_shift_id;
    END IF;

    RETURN jsonb_build_object(
        'transaksi_id', v_trx_id,
        'kode_struk', v_kode_struk,
        'total_tagihan', v_total,
        'uang_diterima', v_uang_diterima,
        'uang_kembalian', v_kembalian,
        'idempotent_replay', FALSE
    );
END;
$$;

-- 5.4 Tutup Kasir / Shift Closing atomik & rekonsiliasi selisih kas fisik
CREATE OR REPLACE FUNCTION public.tutup_shift_kasir(
    p_shift_id BIGINT,
    p_kas_fisik_akhir INTEGER,
    p_catatan TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := (SELECT auth.uid());
    v_shift public.shift_kasir;
    v_tunai INTEGER;
    v_qris INTEGER;
    v_jml_trx INTEGER;
    v_ekspektasi_kas INTEGER;
    v_selisih INTEGER;
BEGIN
    IF NOT public.is_active_staff() THEN
        RAISE EXCEPTION 'Akses ditolak: hanya staf terautentikasi yang dapat menutup shift.';
    END IF;

    IF p_kas_fisik_akhir IS NULL OR p_kas_fisik_akhir < 0 THEN
        RAISE EXCEPTION 'Nominal kas fisik akhir wajib bernilai >= 0.';
    END IF;

    SELECT * INTO v_shift
    FROM public.shift_kasir
    WHERE id = p_shift_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Shift kasir tidak ditemukan.';
    END IF;

    IF v_shift.status <> 'terbuka' THEN
        RAISE EXCEPTION 'Shift ini sudah ditutup sebelumnya.';
    END IF;

    IF v_shift.kasir_id <> v_uid AND NOT public.is_owner() THEN
        RAISE EXCEPTION 'Anda tidak memiliki izin menutup shift kasir milik staf lain.';
    END IF;

    SELECT
        COALESCE(SUM(CASE WHEN metode_bayar = 'tunai' THEN total_tagihan ELSE 0 END), 0),
        COALESCE(SUM(CASE WHEN metode_bayar = 'qris' THEN total_tagihan ELSE 0 END), 0),
        COUNT(*)::INTEGER
    INTO v_tunai, v_qris, v_jml_trx
    FROM public.transaksi_pos
    WHERE shift_id = p_shift_id;

    v_ekspektasi_kas := v_shift.kas_awal + v_tunai;
    v_selisih := p_kas_fisik_akhir - v_ekspektasi_kas;

    UPDATE public.shift_kasir
    SET
        waktu_tutup = NOW(),
        total_tunai_sistem = v_tunai,
        total_qris_sistem = v_qris,
        kas_fisik_akhir = p_kas_fisik_akhir,
        selisih_kas = v_selisih,
        catatan = COALESCE(NULLIF(trim(COALESCE(p_catatan, '')), ''), catatan),
        status = 'tertutup'
    WHERE id = p_shift_id;

    RETURN jsonb_build_object(
        'shift_id', p_shift_id,
        'jumlah_transaksi', v_jml_trx,
        'kas_awal', v_shift.kas_awal,
        'total_tunai_sistem', v_tunai,
        'total_qris_sistem', v_qris,
        'total_omzet', v_tunai + v_qris,
        'ekspektasi_kas_laci', v_ekspektasi_kas,
        'kas_fisik_akhir', p_kas_fisik_akhir,
        'selisih_kas', v_selisih,
        'status', 'tertutup'
    );
END;
$$;

-- 5.5 Ringkasan Arus Kas (pemasukan tunai/QRIS, pengeluaran per kategori, laba bersih)
CREATE OR REPLACE FUNCTION public.ringkasan_arus_kas(
    p_tanggal_mulai DATE,
    p_tanggal_selesai DATE
)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_today DATE := (NOW() AT TIME ZONE 'Asia/Jakarta')::DATE;
    v_mulai DATE := COALESCE(p_tanggal_mulai, v_today);
    v_selesai DATE := COALESCE(p_tanggal_selesai, v_today);
    v_tunai INTEGER := 0;
    v_qris INTEGER := 0;
    v_jml_trx INTEGER := 0;
    v_pengeluaran INTEGER := 0;
    v_rincian_pengeluaran JSONB := '[]'::JSONB;
BEGIN
    IF NOT public.is_active_staff() THEN
        RAISE EXCEPTION 'Akses ditolak: hanya staf terautentikasi yang dapat melihat ringkasan arus kas.';
    END IF;

    -- Kasir hanya melihat ringkasan hari berjalan; owner bebas rentang tanggal
    IF NOT public.is_owner() THEN
        v_mulai := v_today;
        v_selesai := v_today;
    END IF;

    SELECT
        COALESCE(SUM(CASE WHEN metode_bayar = 'tunai' THEN total_tagihan ELSE 0 END), 0),
        COALESCE(SUM(CASE WHEN metode_bayar = 'qris' THEN total_tagihan ELSE 0 END), 0),
        COUNT(*)::INTEGER
    INTO v_tunai, v_qris, v_jml_trx
    FROM public.transaksi_pos
    WHERE (created_at AT TIME ZONE 'Asia/Jakarta')::DATE BETWEEN v_mulai AND v_selesai;

    SELECT COALESCE(SUM(nominal), 0)
    INTO v_pengeluaran
    FROM public.pengeluaran
    WHERE tanggal BETWEEN v_mulai AND v_selesai;

    SELECT COALESCE(
        jsonb_agg(
            jsonb_build_object('kategori', kategori, 'total', total_kat)
            ORDER BY total_kat DESC
        ),
        '[]'::JSONB
    )
    INTO v_rincian_pengeluaran
    FROM (
        SELECT kategori, SUM(nominal)::INTEGER AS total_kat
        FROM public.pengeluaran
        WHERE tanggal BETWEEN v_mulai AND v_selesai
        GROUP BY kategori
    ) sub;

    RETURN jsonb_build_object(
        'tanggal_mulai', v_mulai,
        'tanggal_selesai', v_selesai,
        'jumlah_transaksi', v_jml_trx,
        'pemasukan_tunai', v_tunai,
        'pemasukan_qris', v_qris,
        'total_pemasukan', v_tunai + v_qris,
        'total_pengeluaran', v_pengeluaran,
        'laba_bersih', (v_tunai + v_qris) - v_pengeluaran,
        'rincian_pengeluaran', v_rincian_pengeluaran
    );
END;
$$;

-- Hak eksekusi RPC: tutup untuk PUBLIC & anon, buka hanya untuk authenticated
REVOKE ALL ON FUNCTION
    public.current_staff_role(),
    public.is_active_staff(),
    public.is_owner(),
    public.toggle_status_menu(BIGINT, BOOLEAN),
    public.buka_shift_kasir(INTEGER, TEXT),
    public.simpan_transaksi_pos(BIGINT, TEXT, TEXT, INTEGER, JSONB, UUID, TEXT),
    public.tutup_shift_kasir(BIGINT, INTEGER, TEXT),
    public.ringkasan_arus_kas(DATE, DATE)
FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION
    public.current_staff_role(),
    public.is_active_staff(),
    public.is_owner(),
    public.toggle_status_menu(BIGINT, BOOLEAN),
    public.buka_shift_kasir(INTEGER, TEXT),
    public.simpan_transaksi_pos(BIGINT, TEXT, TEXT, INTEGER, JSONB, UUID, TEXT),
    public.tutup_shift_kasir(BIGINT, INTEGER, TEXT),
    public.ringkasan_arus_kas(DATE, DATE)
TO authenticated;
