export class TransaksiQueryValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'TransaksiQueryValidationError';
  }
}

function validateDate(value, fieldName) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new TransaksiQueryValidationError(
      `${fieldName} harus menggunakan format YYYY-MM-DD`
    );
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    throw new TransaksiQueryValidationError(
      `${fieldName} tidak valid`
    );
  }

  return value;
}

export function validateTransaksiFilters(params) {
  const page = Number(params.get('page') || 1);
  const limit = Number(params.get('limit') || 10);

  if (
    !Number.isInteger(page) ||
    page < 1 ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 100
  ) {
    throw new TransaksiQueryValidationError(
      'Parameter pagination tidak valid'
    );
  }

  const mulai = params.get('mulai');
  const sampai = params.get('sampai');
  const pelanggan = params.get('pelanggan');
  const q = params.get('q')?.trim() || '';

  if (mulai) {
    validateDate(mulai, 'Tanggal mulai');
  }

  if (sampai) {
    validateDate(sampai, 'Tanggal sampai');
  }

  if (mulai && sampai && mulai > sampai) {
    throw new TransaksiQueryValidationError(
      'Tanggal mulai tidak boleh setelah tanggal sampai'
    );
  }

  return {
    page,
    limit,
    mulai,
    sampai,
    pelanggan,
    q,
  };
}
