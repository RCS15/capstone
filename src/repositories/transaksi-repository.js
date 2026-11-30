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
