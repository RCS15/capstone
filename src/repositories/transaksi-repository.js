export async function createTransaksiRepository(supabase, payload) {
  const { data, error } = await supabase.rpc(
    'create_transaksi',
    {
      p_id_pelanggan: payload.id_pelanggan,
      p_tgl_terima: payload.tgl_terima,
      p_tgl_kirim: payload.tgl_kirim,
      p_detail: payload.detail,
    }
  );

  if (error) {
    throw error;
  }

  return data;
}

export async function updateTransaksiRepository(supabase, nomorNota, payload) {
  const { data, error } = await supabase.rpc('update_transaksi', {
    p_nomor_nota: nomorNota,
    p_id_pelanggan: payload.id_pelanggan,
    p_tgl_terima: payload.tgl_terima,
    p_tgl_kirim: payload.tgl_kirim,
    p_detail: payload.detail,
  });

  if (error) {
    throw error;
  }

  return data;
}

export async function deleteTransaksiRepository(supabase, nomorNota) {
  const { data, error } = await supabase.rpc('delete_transaksi', {
    p_nomor_nota: nomorNota,
  });

  if (error) {
    throw error;
  }

  return data;
}


export async function findAllTransaksi(supabase, filters) {
  const {
    page,
    limit,
    mulai,
    sampai,
    pelanggan,
    q,
  } = filters;

  let query = supabase
    .from('transaksi_nota')
    .select(
      `
        nomor_nota,
        id_pelanggan,
        tgl_terima,
        tgl_kirim,
        total_item,
        total_keseluruhan,
        created_by,
        created_at,
        pelanggan (
          id_pelanggan,
          nama_pelanggan
        )
      `,
      { count: 'exact' }
    )
    .order('tgl_terima', { ascending: false })
    .order('created_at', { ascending: false });

  if (mulai) {
    query = query.gte('tgl_terima', mulai);
  }

  if (sampai) {
    query = query.lte('tgl_terima', sampai);
  }

  if (pelanggan) {
    query = query.eq('id_pelanggan', pelanggan);
  }

  if (q) {
    query = query.ilike('nomor_nota', `%${q}%`);
  }

  const from = (page - 1) * limit;
  const to = from + limit - 1;

  const { data, error, count } = await query.range(from, to);

  if (error) {
    throw error;
  }

  return {
    data,
    pagination: {
      page,
      limit,
      total: count ?? 0,
      total_pages: Math.ceil((count ?? 0) / limit),
    },
  };
}



export async function findTransaksiByNomor(supabase, nomorNota) {
  const { data: transaksi, error: transaksiError } = await supabase
    .from('transaksi_nota')
    .select(`
      nomor_nota,
      id_pelanggan,
      tgl_terima,
      tgl_kirim,
      total_item,
      total_keseluruhan,
      created_by,
      created_at,
      pelanggan (
        id_pelanggan,
        nama_pelanggan,
        no_telepon,
        alamat,
        kategori
      )
    `)
    .eq('nomor_nota', nomorNota)
    .maybeSingle();

  if (transaksiError) {
    throw transaksiError;
  }

  if (!transaksi) {
    return null;
  }

  const { data: detail, error: detailError } = await supabase
    .from('detail_barang')
    .select(`
      id_detail,
      id_barang,
      jumlah_reguler,
      jumlah_spotting,
      harga_normal,
      harga_spotting,
      total_harga_barang,
      barang (
        id_barang,
        nama_barang
      )
    `)
    .eq('nomor_nota', nomorNota);

  if (detailError) {
    throw detailError;
  }

  return {
    ...transaksi,
    detail: detail ?? [],
  };
}
