import { findAllPelanggan } from '@/repositories/pelanggan-repository.js';

export async function getAllPelanggan(supabase) {
  const pelanggan = await findAllPelanggan(supabase);

  return pelanggan;
}
