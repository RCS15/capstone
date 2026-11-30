import {
  findAllPelanggan,
  findPelangganById,
  insertPelanggan,
  updatePelangganById,
  deletePelangganById,
} from '@/repositories/pelanggan-repository';

import {
  validateCreatePelanggan,
  validateUpdatePelanggan,
} from '@/validators/pelanggan-validator';

export async function getAllPelanggan(supabase, filters) {
  return await findAllPelanggan(supabase, filters);
}

export async function getPelangganById(supabase, id) {
  return await findPelangganById(supabase, id);
}

export async function createPelanggan(supabase, body) {
  const payload = validateCreatePelanggan(body);

  return await insertPelanggan(supabase, payload);
}

export async function editPelanggan(supabase, id, body) {
  const payload = validateUpdatePelanggan(body);

  return await updatePelangganById(supabase, id, payload);
}

export async function removePelanggan(supabase, id) {
  return await deletePelangganById(supabase, id);
}
