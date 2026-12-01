import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request) {
  try {
    const supabase = await createClient();

    // 1. Validasi sesi pengguna.
    const {
      data: { claims },
      error: authError,
    } = await supabase.auth.getClaims();

    if (authError || !claims) {
      return NextResponse.json(
        {
          success: false,
          message: "Silakan login terlebih dahulu.",
        },
        { status: 401 }
      );
    }

    // 2. Ambil data request.
    let body;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        {
          success: false,
          message: "Format JSON tidak valid.",
        },
        { status: 400 }
      );
    }

    const {
      id_pelanggan,
      periode_bulan,
      periode_tahun,
    } = body;

    // 3. Validasi input.
    if (
      typeof id_pelanggan !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id_pelanggan)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "ID pelanggan tidak valid.",
        },
        { status: 400 }
      );
    }

    if (
      !Number.isInteger(periode_bulan) ||
      periode_bulan < 1 ||
      periode_bulan > 12
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Bulan pembayaran tidak valid.",
        },
        { status: 400 }
      );
    }

    if (
      !Number.isInteger(periode_tahun) ||
      periode_tahun < 2000 ||
      periode_tahun > 9999
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Tahun pembayaran tidak valid.",
        },
        { status: 400 }
      );
    }

    // 4. Panggil RPC untuk membuat pembayaran.
    const { data, error } = await supabase.rpc(
      "buat_pembayaran_bulanan",
      {
        p_id_pelanggan: id_pelanggan,
        p_periode_bulan: periode_bulan,
        p_periode_tahun: periode_tahun,
      }
    );

    if (error) {
      console.error("Pembuatan pembayaran gagal:", error);

      // 23505 = unique violation.
      if (error.code === "23505") {
        return NextResponse.json(
          {
            success: false,
            message: "Pembayaran untuk periode ini sudah tercatat.",
          },
          { status: 409 }
        );
      }

      // P0001 = exception yang dilempar fungsi PostgreSQL.
      if (error.code === "P0001") {
        return NextResponse.json(
          {
            success: false,
            message: error.message,
          },
          { status: 400 }
        );
      }

      return NextResponse.json(
        {
          success: false,
          message: "Gagal mencatat pembayaran.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json(data, {
      status: 201,
    });

  } catch (error) {
    console.error("POST pembayaran:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Terjadi kesalahan pada server.",
      },
      { status: 500 }
    );
  }
}



export async function GET(request) {
  try {
    const supabase = await createClient();

    const {
      data: { claims },
      error: authError,
    } = await supabase.auth.getClaims();

    if (authError || !claims) {
      return NextResponse.json(
        {
          success: false,
          message: "Silakan login terlebih dahulu.",
        },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);

    const bulan = searchParams.get("bulan");
    const tahun = searchParams.get("tahun");
    const idPelanggan = searchParams.get("id_pelanggan");

    let query = supabase
      .from("pembayaran_bulanan")
      .select(`
        id_pembayaran,
        id_pelanggan,
        periode_bulan,
        periode_tahun,
        total_nota,
        total_tagihan,
        tanggal_pembayaran,
        created_by,
        created_at,
        pelanggan (
          id_pelanggan,
          nama_pelanggan
        ),
        pembayaran_bulanan_detail (
          nomor_nota
        )
      `, { count: "exact" })
      .order("tanggal_pembayaran", {
        ascending: false,
      });

    if (bulan !== null) {
      if (!/^(0?[1-9]|1[0-2])$/.test(bulan)) {
        return NextResponse.json(
          {
            success: false,
            message: "Bulan tidak valid.",
          },
          { status: 400 }
        );
      }

      query = query.eq("periode_bulan", Number(bulan));
    }

    if (tahun !== null) {
      if (!/^\d{4}$/.test(tahun) || Number(tahun) < 2000) {
        return NextResponse.json(
          {
            success: false,
            message: "Tahun tidak valid.",
          },
          { status: 400 }
        );
      }

      query = query.eq("periode_tahun", Number(tahun));
    }

    if (idPelanggan !== null) {
      if (
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(idPelanggan)
      ) {
        return NextResponse.json(
          {
            success: false,
            message: "ID pelanggan tidak valid.",
          },
          { status: 400 }
        );
      }

      query = query.eq("id_pelanggan", idPelanggan);
    }

    const { data, error, count } = await query;

    if (error) {
      console.error("Riwayat pembayaran error:", error);

      return NextResponse.json(
        {
          success: false,
          message: "Gagal mengambil riwayat pembayaran.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Riwayat pembayaran berhasil diambil.",
        total_data: count,
        data,
      },
      { status: 200 }
    );

  } catch (error) {
    console.error("GET riwayat pembayaran:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Terjadi kesalahan pada server.",
      },
      { status: 500 }
    );
  }
}