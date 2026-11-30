// mengambil daftar pelanggan
export async function findAllPelanggan(supabase, filters = {}) {
  const {
    q,
    kategori,
    page = 1,
    limit = 10,
  } = filters;

  let query = supabase
    .from('pelanggan')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false });

  if (q) {
    query = query.ilike('nama_pelanggan', `%${q}%`);
  }

  if (kategori) {
    query = query.eq('kategori', kategori);
  }

  const from = (page - 1) * limit;
  const to = from + limit - 1;

  const { data, error, count } = await query.range(from, to);

  if (error) {
    throw error;
  }

  return {
    data,
    total: count ?? 0,
    page,
    limit,
    total_pages: Math.ceil((count ?? 0) / limit),
  };
}

// mengambil satu pelanggan
export async function findPelangganById(supabase, id) {
  const { data, error } = await supabase
    .from('pelanggan')
    .select('*')
    .eq('id_pelanggan', id)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
}

// menambahkan pelanggan
export async function insertPelanggan(supabase, payload) {
  const { data, error } = await supabase
    .from('pelanggan')
    .insert(payload)
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data;
}

// memperbarui pelanggan
export async function updatePelangganById(supabase, id, payload) {
  const { data, error } = await supabase
    .from('pelanggan')
    .update(payload)
    .eq('id_pelanggan', id)
    .select()
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
}

// menghapus pelanggan
export async function deletePelangganById(supabase, id) {
  const { data, error } = await supabase
    .from('pelanggan')
    .delete()
    .eq('id_pelanggan', id)
    .select('id_pelanggan')
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
}
