export async function findAllPelanggan(supabase) {
  const { data, error } = await supabase
    .from('pelanggan')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    throw error;
  }

  return data;
}
