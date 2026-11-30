
import {
  createTransaksiRepository,
} from '@/repositories/transaksi-repository';

import {
  validateCreateTransaksi,
} from '@/validators/transaksi-validator';

export async function createTransaksi(supabase, body) {
  const payload = validateCreateTransaksi(body);

  return await createTransaksiRepository(
    supabase,
    payload
  );
}
