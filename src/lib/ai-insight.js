function normalizeRelation(value) {
  return Array.isArray(value) ? value[0] ?? null : value;
}

export function getRecentInsightPeriod(
  today = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Makassar",
  }).format(new Date())
) {
  const end = new Date(`${today}T00:00:00.000Z`);
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - 89);

  return {
    start: start.toISOString().slice(0, 10),
    end: today,
  };
}

export function buildInsightSummary(transactions, details, dataPeriod) {
  const monthly = new Map();
  const segmentCounts = new Map();
  const partnerIds = new Set();
  let revenue = 0;

  for (const transaction of transactions) {
    const amount = Number(transaction.total_keseluruhan) || 0;
    revenue += amount;

    if (transaction.id_pelanggan) partnerIds.add(transaction.id_pelanggan);

    const customer = normalizeRelation(transaction.pelanggan);
    const segment = customer?.kategori?.trim().toLowerCase() || "lainnya";
    segmentCounts.set(segment, (segmentCounts.get(segment) || 0) + 1);

    const month = transaction.tgl_terima?.slice(0, 7);
    if (month) {
      const monthSummary = monthly.get(month) || { month, transactions: 0, revenue_idr: 0 };
      monthSummary.transactions += 1;
      monthSummary.revenue_idr += amount;
      monthly.set(month, monthSummary);
    }
  }

  const itemTotals = new Map();
  let regularItems = 0;
  let spottingItems = 0;
  let spottingRevenue = 0;

  for (const detail of details) {
    const regular = Number(detail.jumlah_reguler) || 0;
    const spotting = Number(detail.jumlah_spotting) || 0;
    regularItems += regular;
    spottingItems += spotting;
    spottingRevenue += spotting * (Number(detail.harga_spotting) || 0);

    const item = normalizeRelation(detail.barang);
    const name = item?.nama_barang || "Barang tidak tersedia";
    const id = item?.id_barang ?? detail.id_barang ?? name;
    const total = itemTotals.get(id) || { name, quantity: 0 };
    total.quantity += regular + spotting;
    itemTotals.set(id, total);
  }

  const totalItems = regularItems + spottingItems;

  return {
    data_period: dataPeriod,
    transactions: {
      count: transactions.length,
      revenue_idr: revenue,
      average_order_value_idr: transactions.length ? revenue / transactions.length : 0,
      monthly: [...monthly.values()].sort((a, b) => a.month.localeCompare(b.month)),
    },
    partners: {
      active_count: partnerIds.size,
      transactions_by_category: Object.fromEntries(segmentCounts),
    },
    services: {
      regular_items: regularItems,
      spotting_items: spottingItems,
      spotting_volume_share_percent: totalItems
        ? Number(((spottingItems / totalItems) * 100).toFixed(1))
        : 0,
      spotting_revenue_idr: spottingRevenue,
      spotting_revenue_share_percent: revenue
        ? Number(((spottingRevenue / revenue) * 100).toFixed(1))
        : 0,
    },
    top_items: [...itemTotals.values()]
      .sort((a, b) => b.quantity - a.quantity || a.name.localeCompare(b.name))
      .slice(0, 5),
  };
}
