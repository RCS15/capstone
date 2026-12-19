import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import {
  getTransaksiByNomor,
} from '@/services/transaksi-service';

export async function GET(request, context) {
  try {
    const supabase = await createClient();

    const { data: authData, error: authError } =
      await supabase.auth.getClaims();

    if (authError || !authData?.claims?.sub) {
      return NextResponse.json(
        {
          success: false,
          message: 'Pengguna belum login',
        },
        { status: 401 }
      );
    }

    const { nomor_nota } = await context.params;

    if (
      typeof nomor_nota !== 'string' ||
      !/^BP-\d{8}-[A-F0-9]{8}$/i.test(nomor_nota)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: 'Format nomor nota tidak valid',
        },
        { status: 400 }
      );
    }

    const transaksi = await getTransaksiByNomor(
      supabase,
      nomor_nota
    );

    if (!transaksi) {
      return NextResponse.json(
        {
          success: false,
          message: 'Transaksi tidak ditemukan',
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Detail transaksi berhasil diambil',
      data: transaksi,
    });

  } catch (error) {
    console.error('GET detail transaksi error:', error);

    return NextResponse.json(
      {
        success: false,
        message: 'Gagal mengambil detail transaksi',
      },
      { status: 500 }
    );
  }
}
