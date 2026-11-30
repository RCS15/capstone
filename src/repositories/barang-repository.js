
export async function findAllBarang(supabase, filters = {}) {
  const {
    q,
    is_active,
    page = 1,
    limit = 10,
  } = filters;

  let query = supabase
    .from('barang')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false });

  if (q) {
    query = query.ilike('nama_barang', `%${q}%`);
  }

  if (is_active !== undefined) {
    query = query.eq('is_active', is_active);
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

export async function findBarangById(supabase, id) {
  const { data, error } = await supabase
    .from('barang')
    .select('*')
    .eq('id_barang', id)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
}

export async function insertBarang(supabase, payload) {
  const { data, error } = await supabase
    .from('barang')
    .insert(payload)
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data;
}

export async function updateBarangById(supabase, id, payload) {
  const { data, error } = await supabase
    .from('barang')
    .update(payload)
    .eq('id_barang', id)
    .select()
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
}
