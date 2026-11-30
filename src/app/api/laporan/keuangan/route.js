
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request) {
  try {
    const supabase = await createClient();

    // 1. Validasi login.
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

    // 2. Ambil parameter periode.
    const { searchParams } = new URL(request.url);

    const bulan = searchParams.get("bulan");
    const tahun = searchParams.get("tahun");

    if (!bulan || !tahun) {
      return NextResponse.json(
        {
          success: false,
          message: "Bulan dan tahun wajib diisi.",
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
          message: "Periode laporan tidak valid.",
        },
        { status: 400 }
      );
    }

    // 3. Panggil RPC laporan keuangan.
    const { data, error } = await supabase.rpc(
      "laporan_keuangan_bulanan",
      {
        p_periode_bulan: Number(bulan),
        p_periode_tahun: Number(tahun),
      }
    );

    if (error) {
      console.error("Laporan keuangan error:", error);

      return NextResponse.json(
        {
          success: false,
          message: "Gagal mengambil laporan keuangan.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json(data, {
      status: 200,
    });

  } catch (error) {
    console.error("GET laporan keuangan:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Terjadi kesalahan pada server.",
      },
      { status: 500 }
    );
  }
}
