import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getAllTransaksi } from "@/services/transaksi-service";
import { TransaksiQueryValidationError } from "@/validators/transaksi-query-validator";

export async function GET(request) {
  try {
    const supabase = await createClient();
    const { data: authData, error: authError } =
      await supabase.auth.getClaims();

    if (authError || !authData?.claims?.sub) {
      return NextResponse.json(
        { success: false, message: "Pengguna belum login" },
        { status: 401 }
      );
    }

    const result = await getAllTransaksi(
      supabase,
      new URL(request.url).searchParams
    );

    return NextResponse.json({
      success: true,
      message: "Rekap transaksi berhasil diambil",
      ...result,
    });
  } catch (error) {
    console.error("GET rekap error:", error);

    if (error instanceof TransaksiQueryValidationError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { success: false, message: "Gagal mengambil rekap transaksi" },
      { status: 500 }
    );
  }
}