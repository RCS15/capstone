function normalizeCustomer(value) {
  return Array.isArray(value) ? value[0] ?? null : value;
}

export function getTransactionDateRange({ bulan, tahun }) {
  const month = Number(bulan);
  const year = Number(tahun);
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const monthText = String(month).padStart(2, "0");

  return {
    mulai: `${year}-${monthText}-01`,
    sampai: `${year}-${monthText}-${String(lastDay).padStart(2, "0")}`,
  };
}

export function groupTransactionsByCustomer(transactions, customersById) {
  const grouped = new Map();
  for (const transaction of transactions) {
    const customer = normalizeCustomer(transaction.pelanggan);
    const id = transaction.id_pelanggan;
    const profile = customersById.get(id);
    const row = grouped.get(id) ?? {
      id,
      nama:
        customer?.nama_pelanggan ??
        profile?.nama_pelanggan ??
        "Pelanggan tidak tersedia",
      kategori: profile?.kategori,
      jumlahTransaksi: 0,
      totalTagihan: 0,
    };
    row.jumlahTransaksi += 1;
    row.totalTagihan += Number(transaction.total_keseluruhan) || 0;
    grouped.set(id, row);
  }
  return [...grouped.values()].sort((a, b) => a.nama.localeCompare(b.nama));
}

export function sumTransactionTotals(transactions) {
  return transactions.reduce(
    (total, transaction) =>
      total + (Number(transaction.total_keseluruhan) || 0),
    0
  );
}

export function groupTransactionDetails(transactions) {
  const grouped = new Map();

  for (const transaction of transactions) {
    for (const detail of transaction.detail ?? []) {
      const barang = normalizeCustomer(detail.barang);
      const nama = barang?.nama_barang ?? "Barang tidak tersedia";
      const idBarang = barang?.id_barang ?? detail.id_barang ?? nama;
      const hargaNormal = Number(detail.harga_normal) || 0;
      const hargaSpotting = Number(detail.harga_spotting) || 0;
      const key = `${idBarang}|${hargaNormal}|${hargaSpotting}`;
      const row = grouped.get(key) ?? {
        id: key,
        nama,
        jumlahReguler: 0,
        jumlahSpotting: 0,
        hargaNormal,
        hargaSpotting,
        subtotal: 0,
      };

      row.jumlahReguler += Number(detail.jumlah_reguler) || 0;
      row.jumlahSpotting += Number(detail.jumlah_spotting) || 0;
      row.subtotal += Number(detail.total_harga_barang) || 0;
      grouped.set(key, row);
    }
  }

  return [...grouped.values()].sort(
    (a, b) => a.nama.localeCompare(b.nama) || a.hargaNormal - b.hargaNormal
  );
}
