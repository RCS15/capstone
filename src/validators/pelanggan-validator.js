const KATEGORI_PELANGGAN = [
  'villa',
  'spa',
];

export class ValidationError extends Error {
    constructor(message){
        super(message);
        this.name = 'ValidationError';
    }
}

function validateOptionalText(value, field, maxLength) {
  if (value === undefined || value === null || value === '') {
    return null;
  }

  if (typeof value !== 'string') {
    throw new ValidationError(`${field} harus berupa teks`);
  }

  const normalized = value.trim();

  if (normalized.length > maxLength) {
    throw new ValidationError(
      `${field} maksimal ${maxLength} karakter`
    );
  }

  return normalized || null;
}

export function validateOptionalPhoneNumber(value) {
  const phoneNumber = validateOptionalText(value, 'Nomor telepon', 20);

  if (phoneNumber && !/^\d+$/.test(phoneNumber)) {
    throw new ValidationError('Nomor telepon hanya boleh berisi angka');
  }

  return phoneNumber;
}

export function validateCreatePelanggan(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ValidationError('Format data tidak valid');
  }

  if (
    typeof body.nama_pelanggan !== 'string' ||
    !body.nama_pelanggan.trim()
  ) {
    throw new ValidationError('Nama pelanggan wajib diisi');
  }

  const nama = body.nama_pelanggan.trim();

  if (nama.length > 150) {
    throw new ValidationError('Nama pelanggan maksimal 150 karakter');
  }

  const kategori = body.kategori ?? 'harian';

  if (!KATEGORI_PELANGGAN.includes(kategori)) {
    throw new ValidationError('Kategori pelanggan tidak valid');
  }

  return {
    nama_pelanggan: nama,
    kategori,
    alamat: validateOptionalText(
      body.alamat,
      'Alamat',
      500
    ),
    no_telepon: validateOptionalPhoneNumber(body.no_telepon),
    catatan: validateOptionalText(
      body.catatan,
      'Catatan',
      1000
    ),
  };
}

export function validateUpdatePelanggan(body) {
  // PUT mengganti seluruh field yang dapat diedit.
  return validateCreatePelanggan(body);
}
