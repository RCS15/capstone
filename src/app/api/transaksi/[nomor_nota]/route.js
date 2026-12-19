import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import {
  getTransaksiByNomor,
  updateTransaksi,
  deleteTransaksi,
} from '@/services/transaksi-service';
import { TransaksiValidationError } from '@/validators/transaksi-validator';

const NOMOR_NOTA_REGEX = /^BP-\d{8}-[A-F0-9]{8}$/i;

function writeErrorResponse(error, fallbackMessage) {
  if (error instanceof TransaksiValidationError) {
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 400 }
    );
  }

  const statusByCode = {
    '28000': 401,
    '22023': 400,
    '22P02': 400,
    '22003': 400,
    P0001: 409,
    P0002: 404,
    '23503': 409,
    '40001': 409,
  };
  const status = statusByCode[error?.code];

  return NextResponse.json(
    {
      success: false,
      message: status
        ? error.message
        : fallbackMessage,
    },
    { status: status ?? 500 }
  );
}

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
      !NOMOR_NOTA_REGEX.test(nomor_nota)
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

export async function PUT(request, context) {
  try {
    const supabase = await createClient();
    const { data: authData, error: authError } =
      await supabase.auth.getClaims();

    if (authError || !authData?.claims?.sub) {
      return NextResponse.json(
        { success: false, message: 'Pengguna belum login' },
        { status: 401 }
      );
    }

    const { nomor_nota } = await context.params;
    if (typeof nomor_nota !== 'string' || !NOMOR_NOTA_REGEX.test(nomor_nota)) {
      return NextResponse.json(
        { success: false, message: 'Format nomor nota tidak valid' },
        { status: 400 }
      );
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, message: 'Format JSON tidak valid' },
        { status: 400 }
      );
    }

    const transaksi = await updateTransaksi(supabase, nomor_nota, body);

    return NextResponse.json({
      success: true,
      message: 'Transaksi berhasil diperbarui',
      data: transaksi,
    });
  } catch (error) {
    console.error('PUT detail transaksi error:', error);
    return writeErrorResponse(error, 'Gagal memperbarui transaksi');
  }
}

export async function DELETE(request, context) {
  try {
    const supabase = await createClient();
    const { data: authData, error: authError } =
      await supabase.auth.getClaims();

    if (authError || !authData?.claims?.sub) {
      return NextResponse.json(
        { success: false, message: 'Pengguna belum login' },
        { status: 401 }
      );
    }

    const { nomor_nota } = await context.params;
    if (typeof nomor_nota !== 'string' || !NOMOR_NOTA_REGEX.test(nomor_nota)) {
      return NextResponse.json(
        { success: false, message: 'Format nomor nota tidak valid' },
        { status: 400 }
      );
    }

    await deleteTransaksi(supabase, nomor_nota);

    return NextResponse.json({
      success: true,
      message: 'Transaksi berhasil dihapus',
      data: { nomor_nota },
    });
  } catch (error) {
    console.error('DELETE detail transaksi error:', error);
    return writeErrorResponse(error, 'Gagal menghapus transaksi');
  }
}
