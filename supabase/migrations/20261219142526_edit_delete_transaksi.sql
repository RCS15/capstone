CREATE OR REPLACE FUNCTION public.update_transaksi(
  p_nomor_nota text,
  p_id_pelanggan uuid,
  p_tgl_terima date,
  p_tgl_kirim date,
  p_detail jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_user_id uuid;
  v_old_id_pelanggan uuid;
  v_old_tgl_terima date;
  v_locked_id_pelanggan uuid;
  v_locked_tgl_terima date;
  v_old_lock bigint;
  v_new_lock bigint;
  v_detail jsonb;
  v_detail_terhitung jsonb;
  v_total_item integer;
  v_total_keseluruhan numeric(14, 0);
  v_jumlah_barang integer;
  v_barang_ditemukan integer;
BEGIN
  v_user_id := auth.uid();

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION USING
      ERRCODE = '28000',
      MESSAGE = 'Pengguna belum login.';
  END IF;

  IF p_nomor_nota IS NULL OR p_nomor_nota !~* '^BP-[0-9]{8}-[A-F0-9]{8}$' THEN
    RAISE EXCEPTION USING
      ERRCODE = '22023',
      MESSAGE = 'Format nomor nota tidak valid.';
  END IF;

  IF p_id_pelanggan IS NULL THEN
    RAISE EXCEPTION USING
      ERRCODE = '22023',
      MESSAGE = 'Pelanggan wajib dipilih.';
  END IF;

  IF p_tgl_terima IS NULL OR p_tgl_kirim IS NULL OR p_tgl_kirim < p_tgl_terima THEN
    RAISE EXCEPTION USING
      ERRCODE = '22023',
      MESSAGE = 'Tanggal transaksi tidak valid.';
  END IF;

  IF p_detail IS NULL OR jsonb_typeof(p_detail) IS DISTINCT FROM 'array' THEN
    RAISE EXCEPTION USING
      ERRCODE = '22023',
      MESSAGE = 'Format detail barang harus berupa array.';
  END IF;

  IF jsonb_array_length(p_detail) = 0 THEN
    RAISE EXCEPTION USING
      ERRCODE = '22023',
      MESSAGE = 'Minimal harus ada satu detail barang.';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.pelanggan
    WHERE id_pelanggan = p_id_pelanggan
  ) THEN
    RAISE EXCEPTION USING
      ERRCODE = '22023',
      MESSAGE = 'Pelanggan tidak ditemukan.';
  END IF;

  FOR v_detail IN
    SELECT value
    FROM jsonb_array_elements(p_detail)
  LOOP
    IF jsonb_typeof(v_detail) IS DISTINCT FROM 'object' THEN
      RAISE EXCEPTION USING
        ERRCODE = '22023',
        MESSAGE = 'Detail barang tidak valid.';
    END IF;

    IF COALESCE(v_detail ->> 'id_barang', '') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
      RAISE EXCEPTION USING
        ERRCODE = '22023',
        MESSAGE = 'ID barang tidak valid.';
    END IF;

    IF COALESCE(v_detail ->> 'jumlah_reguler', '') !~ '^[0-9]+$'
       OR COALESCE(v_detail ->> 'jumlah_spotting', '') !~ '^[0-9]+$' THEN
      RAISE EXCEPTION USING
        ERRCODE = '22023',
        MESSAGE = 'Jumlah barang harus berupa bilangan bulat nonnegatif.';
    END IF;

    IF (v_detail ->> 'jumlah_reguler')::integer
       + (v_detail ->> 'jumlah_spotting')::integer <= 0 THEN
      RAISE EXCEPTION USING
        ERRCODE = '22023',
        MESSAGE = 'Jumlah barang harus lebih dari nol.';
    END IF;
  END LOOP;

  IF (
    SELECT count(*)
    FROM jsonb_array_elements(p_detail)
  ) <> (
    SELECT count(DISTINCT (value ->> 'id_barang')::uuid)
    FROM jsonb_array_elements(p_detail)
  ) THEN
    RAISE EXCEPTION USING
      ERRCODE = '22023',
      MESSAGE = 'Barang yang sama tidak boleh dimasukkan dua kali.';
  END IF;

  SELECT id_pelanggan, tgl_terima
  INTO v_old_id_pelanggan, v_old_tgl_terima
  FROM public.transaksi_nota
  WHERE nomor_nota = p_nomor_nota;

  IF NOT FOUND THEN
    RAISE EXCEPTION USING
      ERRCODE = 'P0002',
      MESSAGE = 'Transaksi tidak ditemukan.';
  END IF;

  v_old_lock := hashtextextended(
    v_old_id_pelanggan::text || ':' ||
    extract(year FROM v_old_tgl_terima)::integer::text || ':' ||
    extract(month FROM v_old_tgl_terima)::integer::text,
    0
  );
  v_new_lock := hashtextextended(
    p_id_pelanggan::text || ':' ||
    extract(year FROM p_tgl_terima)::integer::text || ':' ||
    extract(month FROM p_tgl_terima)::integer::text,
    0
  );

  IF v_old_lock <= v_new_lock THEN
    PERFORM pg_advisory_xact_lock(v_old_lock);
    IF v_old_lock <> v_new_lock THEN
      PERFORM pg_advisory_xact_lock(v_new_lock);
    END IF;
  ELSE
    PERFORM pg_advisory_xact_lock(v_new_lock);
    PERFORM pg_advisory_xact_lock(v_old_lock);
  END IF;

  SELECT id_pelanggan, tgl_terima
  INTO v_locked_id_pelanggan, v_locked_tgl_terima
  FROM public.transaksi_nota
  WHERE nomor_nota = p_nomor_nota
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION USING
      ERRCODE = 'P0002',
      MESSAGE = 'Transaksi tidak ditemukan.';
  END IF;

  IF v_locked_id_pelanggan IS DISTINCT FROM v_old_id_pelanggan
     OR v_locked_tgl_terima IS DISTINCT FROM v_old_tgl_terima THEN
    RAISE EXCEPTION USING
      ERRCODE = '40001',
      MESSAGE = 'Transaksi berubah saat sedang diedit. Muat ulang lalu coba lagi.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.pembayaran_bulanan_detail
    WHERE nomor_nota = p_nomor_nota
  ) THEN
    RAISE EXCEPTION USING
      ERRCODE = 'P0001',
      MESSAGE = 'Nota sudah masuk tagihan bulanan dan tidak dapat diedit.';
  END IF;

  PERFORM b.id_barang
  FROM public.barang b
  JOIN jsonb_to_recordset(p_detail) AS d(
    id_barang uuid,
    jumlah_reguler integer,
    jumlah_spotting integer
  ) ON d.id_barang = b.id_barang
  WHERE b.is_active = true
     OR EXISTS (
       SELECT 1
       FROM public.detail_barang existing
       WHERE existing.nomor_nota = p_nomor_nota
         AND existing.id_barang = b.id_barang
     )
  FOR SHARE OF b;

  SELECT count(*)
  INTO v_barang_ditemukan
  FROM public.barang b
  JOIN jsonb_to_recordset(p_detail) AS d(
    id_barang uuid,
    jumlah_reguler integer,
    jumlah_spotting integer
  ) ON d.id_barang = b.id_barang
  WHERE b.is_active = true
     OR EXISTS (
       SELECT 1
       FROM public.detail_barang existing
       WHERE existing.nomor_nota = p_nomor_nota
         AND existing.id_barang = b.id_barang
     );

  SELECT count(*)
  INTO v_jumlah_barang
  FROM jsonb_array_elements(p_detail);

  IF v_barang_ditemukan <> v_jumlah_barang THEN
    RAISE EXCEPTION USING
      ERRCODE = '22023',
      MESSAGE = 'Ada barang yang tidak ditemukan atau sudah nonaktif.';
  END IF;

  SELECT
    jsonb_agg(
      jsonb_build_object(
        'id_barang', d.id_barang,
        'jumlah_reguler', d.jumlah_reguler,
        'jumlah_spotting', d.jumlah_spotting,
        'harga_normal', COALESCE(existing.harga_normal, b.harga_normal),
        'harga_spotting', COALESCE(existing.harga_spotting, b.harga_spotting),
        'total_harga_barang',
          (d.jumlah_reguler * COALESCE(existing.harga_normal, b.harga_normal))
          + (d.jumlah_spotting * COALESCE(existing.harga_spotting, b.harga_spotting))
      )
      ORDER BY d.id_barang
    ),
    sum(d.jumlah_reguler + d.jumlah_spotting)::integer,
    sum(
      (d.jumlah_reguler * COALESCE(existing.harga_normal, b.harga_normal))
      + (d.jumlah_spotting * COALESCE(existing.harga_spotting, b.harga_spotting))
    )
  INTO v_detail_terhitung, v_total_item, v_total_keseluruhan
  FROM jsonb_to_recordset(p_detail) AS d(
    id_barang uuid,
    jumlah_reguler integer,
    jumlah_spotting integer
  )
  JOIN public.barang b ON b.id_barang = d.id_barang
  LEFT JOIN LATERAL (
    SELECT detail.harga_normal, detail.harga_spotting
    FROM public.detail_barang detail
    WHERE detail.nomor_nota = p_nomor_nota
      AND detail.id_barang = d.id_barang
    ORDER BY detail.id_detail
    LIMIT 1
  ) existing ON true
  WHERE b.is_active = true
     OR existing.harga_normal IS NOT NULL;

  DELETE FROM public.detail_barang
  WHERE nomor_nota = p_nomor_nota;

  INSERT INTO public.detail_barang (
    nomor_nota,
    id_barang,
    jumlah_reguler,
    jumlah_spotting,
    harga_normal,
    harga_spotting,
    total_harga_barang
  )
  SELECT
    p_nomor_nota,
    d.id_barang,
    d.jumlah_reguler,
    d.jumlah_spotting,
    d.harga_normal,
    d.harga_spotting,
    d.total_harga_barang
  FROM jsonb_to_recordset(v_detail_terhitung) AS d(
    id_barang uuid,
    jumlah_reguler integer,
    jumlah_spotting integer,
    harga_normal numeric,
    harga_spotting numeric,
    total_harga_barang numeric
  );

  UPDATE public.transaksi_nota
  SET
    id_pelanggan = p_id_pelanggan,
    tgl_terima = p_tgl_terima,
    tgl_kirim = p_tgl_kirim,
    total_item = v_total_item,
    total_keseluruhan = v_total_keseluruhan,
    updated_at = now()
  WHERE nomor_nota = p_nomor_nota;

  RETURN jsonb_build_object(
    'nomor_nota', p_nomor_nota,
    'total_item', v_total_item,
    'total_keseluruhan', v_total_keseluruhan
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.delete_transaksi(p_nomor_nota text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_user_id uuid;
  v_id_pelanggan uuid;
  v_tgl_terima date;
  v_locked_id_pelanggan uuid;
  v_locked_tgl_terima date;
  v_lock bigint;
BEGIN
  v_user_id := auth.uid();

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION USING
      ERRCODE = '28000',
      MESSAGE = 'Pengguna belum login.';
  END IF;

  IF p_nomor_nota IS NULL OR p_nomor_nota !~* '^BP-[0-9]{8}-[A-F0-9]{8}$' THEN
    RAISE EXCEPTION USING
      ERRCODE = '22023',
      MESSAGE = 'Format nomor nota tidak valid.';
  END IF;

  SELECT id_pelanggan, tgl_terima
  INTO v_id_pelanggan, v_tgl_terima
  FROM public.transaksi_nota
  WHERE nomor_nota = p_nomor_nota;

  IF NOT FOUND THEN
    RAISE EXCEPTION USING
      ERRCODE = 'P0002',
      MESSAGE = 'Transaksi tidak ditemukan.';
  END IF;

  v_lock := hashtextextended(
    v_id_pelanggan::text || ':' ||
    extract(year FROM v_tgl_terima)::integer::text || ':' ||
    extract(month FROM v_tgl_terima)::integer::text,
    0
  );
  PERFORM pg_advisory_xact_lock(v_lock);

  SELECT id_pelanggan, tgl_terima
  INTO v_locked_id_pelanggan, v_locked_tgl_terima
  FROM public.transaksi_nota
  WHERE nomor_nota = p_nomor_nota
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION USING
      ERRCODE = 'P0002',
      MESSAGE = 'Transaksi tidak ditemukan.';
  END IF;

  IF v_locked_id_pelanggan IS DISTINCT FROM v_id_pelanggan
     OR v_locked_tgl_terima IS DISTINCT FROM v_tgl_terima THEN
    RAISE EXCEPTION USING
      ERRCODE = '40001',
      MESSAGE = 'Transaksi berubah saat sedang dihapus. Muat ulang lalu coba lagi.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.pembayaran_bulanan_detail
    WHERE nomor_nota = p_nomor_nota
  ) THEN
    RAISE EXCEPTION USING
      ERRCODE = 'P0001',
      MESSAGE = 'Nota sudah masuk tagihan bulanan dan tidak dapat dihapus.';
  END IF;

  DELETE FROM public.transaksi_nota
  WHERE nomor_nota = p_nomor_nota;

  RETURN jsonb_build_object('nomor_nota', p_nomor_nota);
END;
$function$;

CREATE OR REPLACE FUNCTION public.prevent_billed_transaksi_header_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.pembayaran_bulanan_detail
    WHERE nomor_nota = OLD.nomor_nota
  ) THEN
    RAISE EXCEPTION USING
      ERRCODE = 'P0001',
      MESSAGE = 'Nota sudah masuk tagihan bulanan dan tidak dapat diubah atau dihapus.';
  END IF;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;

  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.prevent_billed_transaksi_detail_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_nomor_nota text;
BEGIN
  IF TG_OP = 'INSERT' THEN
    v_nomor_nota := NEW.nomor_nota;
  ELSE
    v_nomor_nota := OLD.nomor_nota;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.pembayaran_bulanan_detail
    WHERE nomor_nota = v_nomor_nota
  ) OR (
    TG_OP = 'UPDATE'
    AND EXISTS (
      SELECT 1
      FROM public.pembayaran_bulanan_detail
      WHERE nomor_nota = NEW.nomor_nota
    )
  ) THEN
    RAISE EXCEPTION USING
      ERRCODE = 'P0001',
      MESSAGE = 'Rincian nota yang sudah masuk tagihan bulanan tidak dapat diubah atau dihapus.';
  END IF;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;

  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS prevent_billed_transaksi_header_change
  ON public.transaksi_nota;
CREATE TRIGGER prevent_billed_transaksi_header_change
BEFORE UPDATE OR DELETE ON public.transaksi_nota
FOR EACH ROW
EXECUTE FUNCTION public.prevent_billed_transaksi_header_change();

DROP TRIGGER IF EXISTS prevent_billed_transaksi_detail_change
  ON public.detail_barang;
CREATE TRIGGER prevent_billed_transaksi_detail_change
BEFORE INSERT OR UPDATE OR DELETE ON public.detail_barang
FOR EACH ROW
EXECUTE FUNCTION public.prevent_billed_transaksi_detail_change();

REVOKE ALL ON FUNCTION public.update_transaksi(text, uuid, date, date, jsonb) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.delete_transaksi(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.prevent_billed_transaksi_header_change() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.prevent_billed_transaksi_detail_change() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_transaksi(text, uuid, date, date, jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_transaksi(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.prevent_billed_transaksi_header_change() TO authenticated;
GRANT EXECUTE ON FUNCTION public.prevent_billed_transaksi_detail_change() TO authenticated;