
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request) {
  try {
    // 1. Buat Supabase client.
    const supabase = await createClient();

    // 2. Periksa autentikasi pengguna.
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

    // 3. Ambil parameter URL.
    const { searchParams } = new URL(request.url);

    const bulan = searchParams.get("bulan");
    const tahun = searchParams.get("tahun");

    // 4. Validasi parameter.
    if (!bulan || !tahun) {
      return NextResponse.json(
        {
          success: false,
          message: "Parameter bulan dan tahun wajib diisi.",
        },
        { status: 400 }
      );
    }

    if (
      !/^(0?[1-9]|1[0-2])$/.test(bulan) ||
      !/^\d{4}$/.test(tahun) ||
      Number(tahun) < 2000
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Format bulan atau tahun tidak valid.",
        },
        { status: 400 }
      );
    }

    // 5. Panggil RPC Supabase.
    const { data, error } = await supabase.rpc(
      "rekap_tagihan_bulanan",
      {
        p_periode_bulan: Number(bulan),
        p_periode_tahun: Number(tahun),
      }
    );

    if (error) {
      console.error("Rekap pembayaran error:", error);

      return NextResponse.json(
        {
          success: false,
          message: "Gagal mengambil rekap tagihan bulanan.",
        },
        { status: 500 }
      );
    }

    // 6. Kembalikan hasil.
    return NextResponse.json(data, {
      status: 200,
    });

  } catch (error) {
    console.error("GET rekap pembayaran:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Terjadi kesalahan pada server.",
      },
      { status: 500 }
    );
  }
}
