
export class BarangValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'BarangValidationError';
  }
}

function validateNamaBarang(value) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new BarangValidationError(
      'Nama barang wajib diisi'
    );
  }

  const nama = value.trim();

  if (nama.length > 150) {
    throw new BarangValidationError(
      'Nama barang maksimal 150 karakter'
    );
  }

  return nama;
}

function validateHarga(value, field) {
  if (
    typeof value !== 'number' ||
    !Number.isSafeInteger(value) ||
    value < 0
  ) {
    throw new BarangValidationError(
      `${field} harus berupa bilangan bulat dan tidak boleh negatif`
    );
  }

  return value;
}

export function validateCreateBarang(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new BarangValidationError(
      'Format data tidak valid'
    );
  }

  return {
    nama_barang: validateNamaBarang(body.nama_barang),
    harga_normal: validateHarga(
      body.harga_normal,
      'Harga normal'
    ),
    harga_spotting: validateHarga(
      body.harga_spotting,
      'Harga spotting'
    ),
  };
}

export function validateUpdateBarang(body) {
  return validateCreateBarang(body);
}

export function validateStatusBarang(body) {
  if (
    !body ||
    typeof body !== 'object' ||
    Array.isArray(body) ||
    typeof body.is_active !== 'boolean'
  ) {
    throw new BarangValidationError(
      'Status barang harus berupa true atau false'
    );
  }

  return {
    is_active: body.is_active,
  };
}
