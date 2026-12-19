
import { NextResponse } from 'next/server';

import { createClient } from '@/lib/supabase/server';

import {
  getAllBarang,
  createBarang,
} from '@/services/barang-service';

import { BarangValidationError } from '@/validators/barang-validator';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function isAuthenticated(supabase) {
  const { data, error } = await supabase.auth.getClaims();

  return !error && Boolean(data?.claims?.sub);
}

// GET: Mengambil daftar barang
export async function GET(request) {
  try {
    const supabase = await createClient();

    if (!(await isAuthenticated(supabase))) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);

    const q = searchParams.get('q')?.trim() || '';
    const status = searchParams.get('status') || 'active';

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

    let is_active;

    if (status === 'active') {
      is_active = true;
    } else if (status === 'inactive') {
      is_active = false;
    } else if (status !== 'all') {
      return NextResponse.json(
        {
          success: false,
          message: 'Status harus active, inactive, atau all',
        },
        { status: 400 }
      );
    }

    const result = await getAllBarang(supabase, {
      q,
      is_active,
      page,
      limit,
    });

    return NextResponse.json({
      success: true,
      message: 'Data barang berhasil diambil',
      ...result,
    });

  } catch (error) {
    console.error('GET barang error:', error);

    return NextResponse.json(
      {
        success: false,
        message: 'Gagal mengambil data barang',
      },
      { status: 500 }
    );
  }
}

// POST: Menambahkan barang
export async function POST(request) {
  try {
    const supabase = await createClient();

    if (!(await isAuthenticated(supabase))) {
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

    const barang = await createBarang(supabase, body);

    return NextResponse.json(
      {
        success: true,
        message: 'Barang berhasil ditambahkan',
        data: barang,
      },
      { status: 201 }
    );

  } catch (error) {
    console.error('POST barang error:', error);

    if (error instanceof BarangValidationError) {
      return NextResponse.json(
        {
          success: false,
          message: error.message,
        },
        { status: 400 }
      );
    }

    if (error?.code === '23505') {
      return NextResponse.json(
        {
          success: false,
          message: 'Nama barang sudah terdaftar',
        },
        { status: 409 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        message: 'Gagal menambahkan barang',
      },
      { status: 500 }
    );
  }
}
