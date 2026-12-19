
import {
  findAllBarang,
  findBarangById,
  insertBarang,
  updateBarangById,
} from '@/repositories/barang-repository';

import {
  validateCreateBarang,
  validateUpdateBarang,
  validateStatusBarang,
} from '@/validators/barang-validator';

export async function getAllBarang(supabase, filters) {
  return await findAllBarang(supabase, filters);
}

export async function getBarangById(supabase, id) {
  return await findBarangById(supabase, id);
}

export async function createBarang(supabase, body) {
  const payload = validateCreateBarang(body);

  return await insertBarang(supabase, payload);
}

export async function editBarang(supabase, id, body) {
  const payload = validateUpdateBarang(body);

  return await updateBarangById(supabase, id, payload);
}

export async function changeStatusBarang(supabase, id, body) {
  const payload = validateStatusBarang(body);

  return await updateBarangById(supabase, id, payload);
}
