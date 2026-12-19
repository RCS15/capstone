
export class TransaksiValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'TransaksiValidationError';
  }
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidDate(value) {
  if (typeof value !== 'string') {
    return false;
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

export function validateCreateTransaksi(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new TransaksiValidationError('Format data tidak valid');
  }

  if (
    typeof body.id_pelanggan !== 'string' ||
    !UUID_REGEX.test(body.id_pelanggan)
  ) {
    throw new TransaksiValidationError(
      'ID pelanggan tidak valid'
    );
  }

  if (!isValidDate(body.tgl_terima)) {
    throw new TransaksiValidationError(
      'Tanggal terima tidak valid'
    );
  }

  if (!isValidDate(body.tgl_kirim)) {
    throw new TransaksiValidationError(
      'Tanggal kirim tidak valid'
    );
  }

  if (body.tgl_kirim < body.tgl_terima) {
    throw new TransaksiValidationError(
      'Tanggal kirim tidak boleh sebelum tanggal terima'
    );
  }

  if (!Array.isArray(body.detail) || body.detail.length === 0) {
    throw new TransaksiValidationError(
      'Minimal harus ada satu detail barang'
    );
  }

  const detail = body.detail.map((item, index) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new TransaksiValidationError(
        `Detail barang ke-${index + 1} tidak valid`
      );
    }

    if (
      typeof item.id_barang !== 'string' ||
      !UUID_REGEX.test(item.id_barang)
    ) {
      throw new TransaksiValidationError(
        `ID barang ke-${index + 1} tidak valid`
      );
    }

    const jumlahNormal = item.jumlah_reguler;
    const jumlahSpotting = item.jumlah_spotting;

    if (
      !Number.isSafeInteger(jumlahNormal) ||
      jumlahNormal < 0
    ) {
      throw new TransaksiValidationError(
        `Jumlah normal barang ke-${index + 1} tidak valid`
      );
    }

    if (
      !Number.isSafeInteger(jumlahSpotting) ||
      jumlahSpotting < 0
    ) {
      throw new TransaksiValidationError(
        `Jumlah spotting barang ke-${index + 1} tidak valid`
      );
    }

    if (jumlahNormal + jumlahSpotting <= 0) {
      throw new TransaksiValidationError(
        `Jumlah barang ke-${index + 1} harus lebih dari nol`
      );
    }

    return {
      id_barang: item.id_barang,
      jumlah_reguler: jumlahNormal,
      jumlah_spotting: jumlahSpotting,
    };
  });

  const barangIds = detail.map(item => item.id_barang.toLowerCase());

  if (new Set(barangIds).size !== barangIds.length) {
    throw new TransaksiValidationError(
      'Barang yang sama tidak boleh dimasukkan dua kali'
    );
  }

  return {
    id_pelanggan: body.id_pelanggan,
    tgl_terima: body.tgl_terima,
    tgl_kirim: body.tgl_kirim,
    detail,
  };
}
