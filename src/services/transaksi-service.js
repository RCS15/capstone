import {
  createTransaksiRepository,
} from '@/repositories/transaksi-repository';
import {
  validateCreateTransaksi,
} from '@/validators/transaksi-validator';
import {
  findAllTransaksi,
  findTransaksiByNomor,
} from '@/repositories/transaksi-repository';
import {
  validateTransaksiFilters,
} from '@/validators/transaksi-query-validator';

export async function createTransaksi(supabase, body) {
  const payload = validateCreateTransaksi(body);

  return await createTransaksiRepository(
    supabase,
    payload
  );
}

export async function getAllTransaksi(supabase, searchParams){
    const filters = validateTransaksiFilters(searchParams);

    return await findAllTransaksi(supabase, filters);
}

export async function getTransaksiByNomor(supabase, nomorNota){
    return await findTransaksiByNomor(supabase, nomorNota);
}
