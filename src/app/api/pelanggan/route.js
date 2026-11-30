import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { ValidationError } from '@/validators/pelanggan-validator';
import {
  getAllPelanggan,
  createPelanggan,
} from '@/services/pelanggan-service';

const KATEGORI = ['harian', 'villa', 'hotel', 'lainnya'];

function getUserId(claimsData) {
  return claimsData?.claims?.sub ?? null;
}

// GET: Mengambil daftar pelanggan
export async function GET(request) {
  try {
    const supabase = await createClient();

    const { data: authData, error: authError } =
      await supabase.auth.getClaims();

    if (authError || !getUserId(authData)) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);

    const q = searchParams.get('q')?.trim() || '';
    const kategori = searchParams.get('kategori') || '';

    const page = Number(searchParams.get('page') || 1);
    const limit = Number(searchParams.get('limit') || 10);

    if (
      !Number.isInteger(page) ||
      !Number.isInteger(limit) ||
      page < 1 ||
      limit < 1 ||
      limit > 100
    ) {
      return NextResponse.json(
        {
          success: false,
          message: 'Parameter pagination tidak valid',
        },
        { status: 400 }
      );
    }

    if (kategori && !KATEGORI.includes(kategori)) {
      return NextResponse.json(
        {
          success: false,
          message: 'Kategori pelanggan tidak valid',
        },
        { status: 400 }
      );
    }

    const result = await getAllPelanggan(supabase, {
      q,
      kategori,
      page,
      limit,
    });

    return NextResponse.json({
      success: true,
      message: 'Data pelanggan berhasil diambil',
      ...result,
    });

  } catch (error) {
    console.error('GET pelanggan error:', error);

    return NextResponse.json(
      {
        success: false,
        message: 'Gagal mengambil data pelanggan',
      },
      { status: 500 }
    );
  }
}

// POST: Menambahkan pelanggan
export async function POST(request) {
  try {
    const supabase = await createClient();

    const { data: authData, error: authError } =
      await supabase.auth.getClaims();

    if (authError || !getUserId(authData)) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized' },
        { status: 401 }
      );
    }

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

    const pelanggan = await createPelanggan(supabase, body);

    return NextResponse.json(
      {
        success: true,
        message: 'Pelanggan berhasil ditambahkan',
        data: pelanggan,
      },
      { status: 201 }
    );

  } catch (error) {
    console.error('POST pelanggan error:', error);

    const isValidationError =
      error instanceof ValidationError;

    return NextResponse.json(
      {
        success: false,
        message: isValidationError
          ? error.message
          : 'Gagal menambahkan pelanggan',
      },
      { status: isValidationError ? 400 : 500 }
    );
  }
}
