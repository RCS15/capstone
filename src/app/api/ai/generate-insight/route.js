import { NextResponse } from "next/server";
import { buildInsightSummary, getRecentInsightPeriod } from "@/lib/ai-insight";
import { createClient } from "@/lib/supabase/server";

const AI_SERVICE_URL =
  process.env.AI_SERVICE_URL ||
  process.env.NEXT_PUBLIC_AI_SERVICE_URL ||
  "https://capstone-production-1d058696.up.railway.app";
const PAGE_SIZE = 500;
const DETAIL_BATCH_SIZE = 100;
const ALLOWED_PERIODS = new Set(["3 bulan ke depan", "Kuartal 1 2027"]);

async function getTransactions(supabase, period) {
  const rows = [];

  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("transaksi_nota")
      .select(
        `
          nomor_nota,
          id_pelanggan,
          tgl_terima,
          total_keseluruhan,
          pelanggan (kategori)
        `
      )
      .gte("tgl_terima", period.start)
      .lte("tgl_terima", period.end)
      .order("tgl_terima", { ascending: true })
      .order("nomor_nota", { ascending: true })
      .range(from, from + PAGE_SIZE - 1);

    if (error) throw error;
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE_SIZE) return rows;
  }
}

async function getTransactionDetails(supabase, transactionNumbers) {
  const rows = [];

  for (
    let index = 0;
    index < transactionNumbers.length;
    index += DETAIL_BATCH_SIZE
  ) {
    const batch = transactionNumbers.slice(index, index + DETAIL_BATCH_SIZE);

    for (let from = 0; ; from += PAGE_SIZE) {
      const { data, error } = await supabase
        .from("detail_barang")
        .select(
          `
            id_detail,
            id_barang,
            jumlah_reguler,
            jumlah_spotting,
            harga_spotting,
            barang (id_barang, nama_barang)
          `
        )
        .in("nomor_nota", batch)
        .order("id_detail", { ascending: true })
        .range(from, from + PAGE_SIZE - 1);

      if (error) throw error;
      rows.push(...(data ?? []));
      if (!data || data.length < PAGE_SIZE) break;
    }
  }

  return rows;
}

export async function POST(request) {
  try {
    const supabase = await createClient();
    const { data: authData, error: authError } = await supabase.auth.getClaims();

    if (authError || !authData?.claims?.sub) {
      return NextResponse.json(
        { message: "Pengguna belum login." },
        { status: 401 }
      );
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { message: "Format permintaan tidak valid." },
        { status: 400 }
      );
    }

    if (!ALLOWED_PERIODS.has(body?.period)) {
      return NextResponse.json(
        { message: "Periode analisis tidak valid." },
        { status: 400 }
      );
    }

    const dataPeriod = getRecentInsightPeriod();
    const transactions = await getTransactions(supabase, dataPeriod);

    if (transactions.length === 0) {
      return NextResponse.json(
        { message: "Belum ada transaksi dalam 90 hari terakhir." },
        { status: 422 }
      );
    }

    const details = await getTransactionDetails(
      supabase,
      transactions.map((transaction) => transaction.nomor_nota)
    );
    const transactionSummary = buildInsightSummary(
      transactions,
      details,
      dataPeriod
    );

    let response;
    try {
      response = await fetch(`${AI_SERVICE_URL}/api/v1/generate-insight`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          period: body.period,
          transaction_summary: transactionSummary,
        }),
      });
    } catch (error) {
      console.error("AI insight service request failed:", error);
      return NextResponse.json(
        { message: "Layanan AI tidak dapat dihubungi saat ini." },
        { status: 502 }
      );
    }

    const data = await response.json().catch(() => null);
    if (!response.ok || !data || typeof data !== "object") {
      return NextResponse.json(
        {
          message:
            response.status === 429
              ? "Layanan AI sedang mencapai batas penggunaan."
              : "Gagal menghasilkan insight dari data transaksi.",
        },
        { status: response.ok ? 502 : response.status }
      );
    }

    return NextResponse.json({
      ...data,
      data_source: {
        period: dataPeriod,
        transaction_count: transactionSummary.transactions.count,
        revenue_idr: transactionSummary.transactions.revenue_idr,
      },
    });
  } catch (error) {
    console.error("POST generate insight error:", error);
    return NextResponse.json(
      { message: "Gagal mengambil data transaksi untuk analisis AI." },
      { status: 500 }
    );
  }
}
