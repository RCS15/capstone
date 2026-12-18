import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

const PAGE_SIZE = 500;
const DETAIL_BATCH_SIZE = 100;
const PERIODS = {
  week: { months: 0, label: '1 minggu terakhir' },
  month: { months: 1, label: 'Bulan ini' },
  '3months': { months: 3, label: '3 bulan terakhir' },
  '6months': { months: 6, label: '6 bulan terakhir' },
  year: { months: 12, label: '1 tahun terakhir' },
};
const CATEGORIES = [
  { kategori: 'villa', nama: 'Villa' },
  { kategori: 'spa', nama: 'Spa' },
];

function getDateInBali(date = new Date()) {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Makassar',
  }).format(date);
}

function normalizeCustomer(value) {
  return Array.isArray(value) ? value[0] ?? null : value;
}

async function getTransactionsForPeriod(supabase, mulai, sampai) {
  const rows = [];

  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from('transaksi_nota')
      .select(`
        nomor_nota,
        id_pelanggan,
        tgl_terima,
        tgl_kirim,
        total_item,
        total_keseluruhan,
        created_at,
        pelanggan (
          id_pelanggan,
          nama_pelanggan,
          kategori
        )
      `)
      .gte('tgl_terima', mulai)
      .lte('tgl_terima', sampai)
      .order('tgl_terima', { ascending: false })
      .order('created_at', { ascending: false })
      .range(from, from + PAGE_SIZE - 1);

    if (error) throw error;
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE_SIZE) return rows;
  }
}

async function getLatestTransactions(supabase) {
  const { data, error } = await supabase
    .from('transaksi_nota')
    .select(`
      nomor_nota,
      id_pelanggan,
      tgl_terima,
      total_item,
      total_keseluruhan,
      created_at,
      pelanggan (
        id_pelanggan,
        nama_pelanggan,
        kategori
      )
    `)
    .order('tgl_terima', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(10);

  if (error) throw error;
  return data ?? [];
}

async function getPeriodDetails(supabase, nomorNota) {
  const rows = [];

  for (let index = 0; index < nomorNota.length; index += DETAIL_BATCH_SIZE) {
    const batch = nomorNota.slice(index, index + DETAIL_BATCH_SIZE);

    for (let from = 0; ; from += PAGE_SIZE) {
      const { data, error } = await supabase
        .from('detail_barang')
        .select(`
          id_barang,
          nomor_nota,
          jumlah_reguler,
          jumlah_spotting,
          barang (
            id_barang,
            nama_barang
          )
        `)
        .in('nomor_nota', batch)
        .range(from, from + PAGE_SIZE - 1);

      if (error) throw error;
      rows.push(...(data ?? []));
      if (!data || data.length < PAGE_SIZE) break;
    }
  }

  return rows;
}

function getTopItems(details) {
  const totals = new Map();

  for (const detail of details) {
    const barang = normalizeCustomer(detail.barang);
    if (!barang) continue;

    const id = barang.id_barang ?? detail.id_barang;
    const item = totals.get(id) ?? {
      id_barang: id,
      nama_barang: barang.nama_barang,
      jumlah: 0,
    };

    item.jumlah +=
      (Number(detail.jumlah_reguler) || 0) +
      (Number(detail.jumlah_spotting) || 0);
    totals.set(id, item);
  }

  return [...totals.values()]
    .sort((a, b) => b.jumlah - a.jumlah || a.nama_barang.localeCompare(b.nama_barang))
    .slice(0, 5);
}

function getTopPartners(transactions) {
  const totals = new Map();

  for (const transaction of transactions) {
    const pelanggan = normalizeCustomer(transaction.pelanggan);
    if (!pelanggan) continue;

    const partner = totals.get(pelanggan.id_pelanggan) ?? {
      id_pelanggan: pelanggan.id_pelanggan,
      nama_pelanggan: pelanggan.nama_pelanggan,
      kategori: pelanggan.kategori,
      jumlah_transaksi: 0,
    };
    partner.jumlah_transaksi += 1;
    totals.set(pelanggan.id_pelanggan, partner);
  }

  return [...totals.values()]
    .sort((a, b) => b.jumlah_transaksi - a.jumlah_transaksi || a.nama_pelanggan.localeCompare(b.nama_pelanggan))
    .slice(0, 5);
}

function getPeriodRange(today, period) {
  const [year, month, day] = today.split('-').map(Number);
  const mulaiDate =
    period === 'week'
      ? new Date(Date.UTC(year, month - 1, day - 6))
      : new Date(Date.UTC(year, month - PERIODS[period].months, 1));

  return {
    mulai: mulaiDate.toISOString().slice(0, 10),
    sampai: today,
  };
}

function getTrends(transactions, mulai, sampai, grouping) {
  const buckets = [];
  const current = new Date(`${mulai}T00:00:00Z`);
  const end = new Date(`${sampai}T00:00:00Z`);

  if (grouping === 'day') {
    for (
      const date = new Date(current);
      date <= end;
      date.setUTCDate(date.getUTCDate() + 1)
    ) {
      buckets.push(date.toISOString().slice(0, 10));
    }
  } else {
    const date = new Date(Date.UTC(current.getUTCFullYear(), current.getUTCMonth(), 1));
    while (date <= end) {
      buckets.push(date.toISOString().slice(0, 7));
      date.setUTCMonth(date.getUTCMonth() + 1);
    }
  }

  const trends = buckets.map((tanggal) => ({
    tanggal,
    villaPendapatan: 0,
    spaPendapatan: 0,
    villaBarang: 0,
    spaBarang: 0,
  }));
  const trendByDate = new Map(trends.map((trend) => [trend.tanggal, trend]));

  for (const transaction of transactions) {
    const kategori = normalizeCustomer(transaction.pelanggan)?.kategori;
    if (kategori !== 'villa' && kategori !== 'spa') continue;

    const key =
      grouping === 'day'
        ? transaction.tgl_terima
        : transaction.tgl_terima.slice(0, 7);
    const trend = trendByDate.get(key);
    if (!trend) continue;

    trend[`${kategori}Pendapatan`] += Number(transaction.total_keseluruhan) || 0;
    trend[`${kategori}Barang`] += Number(transaction.total_item) || 0;
  }

  return trends;
}

export async function GET(request) {
  try {
    const supabase = await createClient();
    const { data: authData, error: authError } = await supabase.auth.getClaims();

    if (authError || !authData?.claims?.sub) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized' },
        { status: 401 }
      );
    }

    const today = getDateInBali();
    const requestedPeriod = new URL(request.url).searchParams.get('periode') ?? 'month';
    if (!Object.hasOwn(PERIODS, requestedPeriod)) {
      return NextResponse.json(
        { success: false, message: 'Periode dashboard tidak valid.' },
        { status: 400 }
      );
    }

    const { mulai, sampai } = getPeriodRange(today, requestedPeriod);
    const grouping = ['week', 'month'].includes(requestedPeriod) ? 'day' : 'month';

    const [transactions, latestTransactions] = await Promise.all([
      getTransactionsForPeriod(supabase, mulai, sampai),
      getLatestTransactions(supabase),
    ]);

    const details = await getPeriodDetails(
      supabase,
      transactions.map((transaction) => transaction.nomor_nota)
    );

    const categories = CATEGORIES.map(({ kategori, nama }) => {
      const jumlah = transactions.filter(
        (transaction) =>
          normalizeCustomer(transaction.pelanggan)?.kategori === kategori
      ).length;

      return {
        kategori,
        nama,
        jumlah,
        persentase: transactions.length
          ? Math.round((jumlah / transactions.length) * 100)
          : 0,
      };
    });

    return NextResponse.json({
      success: true,
      data: {
        period: requestedPeriod,
        periodLabel: PERIODS[requestedPeriod].label,
        mulai,
        sampai,
        grouping,
        today,
        summary: {
          transaksiHariIni: transactions.filter(
            (transaction) => transaction.tgl_terima === today
          ).length,
          transaksiPeriode: transactions.length,
          mitraPeriode: new Set(
            transactions.map((transaction) => transaction.id_pelanggan)
          ).size,
          barangPeriode: transactions.reduce(
            (total, transaction) => total + (Number(transaction.total_item) || 0),
            0
          ),
        },
        categories,
        grafikHarian: getTrends(transactions, mulai, sampai, grouping),
        topMitra: getTopPartners(transactions),
        topBarang: getTopItems(details),
        transaksiTerbaru: latestTransactions.map((transaction) => ({
          ...transaction,
          pelanggan: normalizeCustomer(transaction.pelanggan),
        })),
      },
    });
  } catch (error) {
    console.error('GET dashboard error:', error);
    return NextResponse.json(
      { success: false, message: 'Gagal mengambil data dashboard' },
      { status: 500 }
    );
  }
}
