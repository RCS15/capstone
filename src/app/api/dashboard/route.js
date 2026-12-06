import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

const PAGE_SIZE = 500;
const DETAIL_BATCH_SIZE = 100;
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

async function getTransactionsForMonth(supabase, mulai, sampai) {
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

async function getMonthlyDetails(supabase, nomorNota) {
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

function getDailyTrends(transactions, month) {
  const [year, monthNumber] = month.split('-').map(Number);
  const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const days = Array.from({ length: daysInMonth }, (_, index) => {
    const tanggal = `${month}-${String(index + 1).padStart(2, '0')}`;
    return {
      tanggal,
      villaPendapatan: 0,
      spaPendapatan: 0,
      villaBarang: 0,
      spaBarang: 0,
    };
  });

  for (const transaction of transactions) {
    const kategori = normalizeCustomer(transaction.pelanggan)?.kategori;
    if (kategori !== 'villa' && kategori !== 'spa') continue;

    const day = days[Number(transaction.tgl_terima.slice(-2)) - 1];
    if (!day) continue;

    day[`${kategori}Pendapatan`] += Number(transaction.total_keseluruhan) || 0;
    day[`${kategori}Barang`] += Number(transaction.total_item) || 0;
  }

  return days;
}

export async function GET() {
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
    const month = today.slice(0, 7);
    const [year, monthNumber] = month.split('-').map(Number);
    const lastDay = new Date(Date.UTC(year, monthNumber, 0))
      .getUTCDate()
      .toString()
      .padStart(2, '0');
    const mulai = `${month}-01`;
    const sampai = `${month}-${lastDay}`;

    const [transactions, latestTransactions] = await Promise.all([
      getTransactionsForMonth(supabase, mulai, sampai),
      getLatestTransactions(supabase),
    ]);

    const details = await getMonthlyDetails(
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
        month,
        today,
        summary: {
          transaksiHariIni: transactions.filter(
            (transaction) => transaction.tgl_terima === today
          ).length,
          transaksiBulanIni: transactions.length,
          mitraBulanIni: new Set(
            transactions.map((transaction) => transaction.id_pelanggan)
          ).size,
          barangBulanIni: transactions.reduce(
            (total, transaction) => total + (Number(transaction.total_item) || 0),
            0
          ),
        },
        categories,
        grafikHarian: getDailyTrends(transactions, month),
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
