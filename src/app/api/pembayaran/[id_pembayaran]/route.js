import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request, context) {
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

    // 2. Ambil ID pembayaran dari URL.
    const { id_pembayaran } = await context.params;

    const uuidPattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    if (!uuidPattern.test(id_pembayaran)) {
      return NextResponse.json(
        {
          success: false,
          message: "ID pembayaran tidak valid.",
        },
        { status: 400 }
      );
    }

    // 3. Ambil data pembayaran.
    const { data: pembayaran, error: pembayaranError } =
      await supabase
        .from("pembayaran_bulanan")
        .select("*")
        .eq("id_pembayaran", id_pembayaran)
        .maybeSingle();

    if (pembayaranError) {
      throw pembayaranError;
    }

    if (!pembayaran) {
      return NextResponse.json(
        {
          success: false,
          message: "Pembayaran tidak ditemukan.",
        },
        { status: 404 }
      );
    }

    // 4. Ambil data pelanggan.
    const { data: pelanggan, error: pelangganError } =
      await supabase
        .from("pelanggan")
        .select("id_pelanggan, nama_pelanggan, kategori, alamat, no_telepon")
        .eq("id_pelanggan", pembayaran.id_pelanggan)
        .single();

    if (pelangganError) {
      throw pelangganError;
    }

    // 5. Ambil daftar nota dalam pembayaran.
    const { data: daftarDetail, error: detailError } =
      await supabase
        .from("pembayaran_bulanan_detail")
        .select("id, nomor_nota")
        .eq("id_pembayaran", id_pembayaran);

    if (detailError) {
      throw detailError;
    }

    const nomorNota = daftarDetail.map(
      (item) => item.nomor_nota
    );

    let daftarNota = [];
    let rincianBarang = [];

    // 6. Ambil data nota dan detail barang.
    if (nomorNota.length > 0) {
      const { data: nota, error: notaError } =
        await supabase
          .from("transaksi_nota")
          .select(`
            nomor_nota,
            tgl_terima,
            tgl_kirim,
            total_item,
            total_keseluruhan
          `)
          .in("nomor_nota", nomorNota);

      if (notaError) {
        throw notaError;
      }

      daftarNota = nota;

      const { data: barang, error: barangError } =
        await supabase
          .from("detail_barang")
          .select(`
            id_detail,
            nomor_nota,
            id_barang,
            jumlah_reguler,
            jumlah_spotting,
            harga_normal,
            harga_spotting,
            total_harga_barang,
            barang (
              id_barang,
              nama_barang
            )
          `)
          .in("nomor_nota", nomorNota);

      if (barangError) {
        throw barangError;
      }

      rincianBarang = barang;
    }

    // 7. Kembalikan hasil.
    return NextResponse.json(
      {
        success: true,
        message: "Detail pembayaran berhasil diambil.",
        data: {
          pembayaran,
          pelanggan,
          daftar_nota: daftarNota,
          rincian_barang: rincianBarang,
        },
      },
      { status: 200 }
    );

  } catch (error) {
    console.error("GET detail pembayaran:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Terjadi kesalahan saat mengambil detail pembayaran.",
      },
      { status: 500 }
    );
  }
}
