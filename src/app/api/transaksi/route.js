import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import {
  createTransaksi,
} from '@/services/transaksi-service';
import {
  TransaksiValidationError,
} from '@/validators/transaksi-validator';
import {
  getAllTransaksi,
} from '@/services/transaksi-service';
import {
  TransaksiQueryValidationError,
} from '@/validators/transaksi-query-validator';


export async function POST(request) {
  try {
    const supabase = await createClient();

    // Memastikan pengguna sudah login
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

    // Membaca request body
    let body;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        {
          success: false,
          message: 'Format JSON tidak valid',
        },
        { status: 400 }
      );
    }

    // Membuat transaksi
    const transaksi = await createTransaksi(
      supabase,
      body
    );

    return NextResponse.json(
      {
        success: true,
        message: 'Transaksi berhasil dibuat',
        data: transaksi,
      },
      { status: 201 }
    );

  } catch (error) {
    console.error('Create transaksi error:', error);

    // Error validasi dari Next.js
    if (error instanceof TransaksiValidationError) {
      return NextResponse.json(
        {
          success: false,
          message: error.message,
        },
        { status: 400 }
      );
    }

    // Error validasi dari PostgreSQL Function
    if (
      ['P0001', '22P02', '22003', '23503', '23514'].includes(
        error?.code
      )
    ) {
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
        message: 'Gagal membuat transaksi',
      },
      { status: 500 }
    );
  }
}




export async function GET(request) {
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

    const { searchParams } = new URL(request.url);

    const result = await getAllTransaksi(
      supabase,
      searchParams
    );

    return NextResponse.json({
      success: true,
      message: 'Daftar transaksi berhasil diambil',
      ...result,
    });

  } catch (error) {
    console.error('GET transaksi error:', error);

    if (error instanceof TransaksiQueryValidationError) {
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
        message: 'Gagal mengambil daftar transaksi',
      },
      { status: 500 }
    );
  }
}
