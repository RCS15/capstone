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

export function groupTransactionsByDay(transactions) {
  const grouped = new Map();

  for (const transaction of transactions) {
    const tanggal = transaction.tgl_terima || "";
    const row = grouped.get(tanggal) ?? {
      tanggal,
      nomorNota: [],
      jumlahPcs: 0,
      total: 0,
    };

    if (transaction.nomor_nota) row.nomorNota.push(transaction.nomor_nota);
    row.jumlahPcs += Number(transaction.total_item) || 0;
    row.total += Number(transaction.total_keseluruhan) || 0;
    grouped.set(tanggal, row);
  }

  return [...grouped.values()].sort((a, b) => a.tanggal.localeCompare(b.tanggal));
}
