
import { NextResponse } from 'next/server';

import { createClient } from '@/lib/supabase/server';

import {
  getBarangById,
  editBarang,
  changeStatusBarang,
} from '@/services/barang-service';

import { BarangValidationError } from '@/validators/barang-validator';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function authenticate(supabase) {
  const { data, error } = await supabase.auth.getClaims();

  return !error && Boolean(data?.claims?.sub);
}

async function getValidId(context) {
  const { id } = await context.params;

  return UUID_REGEX.test(id) ? id : null;
}

// GET: Mengambil detail barang
export async function GET(request, context) {
  try {
    const supabase = await createClient();

    if (!(await authenticate(supabase))) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized' },
        { status: 401 }
      );
    }

    const id = await getValidId(context);

    if (!id) {
      return NextResponse.json(
        { success: false, message: 'Format ID tidak valid' },
        { status: 400 }
      );
    }

    const barang = await getBarangById(supabase, id);

    if (!barang) {
      return NextResponse.json(
        { success: false, message: 'Barang tidak ditemukan' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Detail barang berhasil diambil',
      data: barang,
    });

  } catch (error) {
    console.error('GET detail barang error:', error);

    return NextResponse.json(
      { success: false, message: 'Terjadi kesalahan pada server' },
      { status: 500 }
    );
  }
}

// PUT: Mengubah nama dan tarif barang
export async function PUT(request, context) {
  try {
    const supabase = await createClient();

    if (!(await authenticate(supabase))) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized' },
        { status: 401 }
      );
    }

    const id = await getValidId(context);

    if (!id) {
      return NextResponse.json(
        { success: false, message: 'Format ID tidak valid' },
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

    const barang = await editBarang(supabase, id, body);

    if (!barang) {
      return NextResponse.json(
        { success: false, message: 'Barang tidak ditemukan' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Barang berhasil diperbarui',
      data: barang,
    });

  } catch (error) {
    console.error('PUT barang error:', error);

    if (error instanceof BarangValidationError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 400 }
      );
    }

    if (error?.code === '23505') {
      return NextResponse.json(
        { success: false, message: 'Nama barang sudah digunakan' },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { success: false, message: 'Gagal memperbarui barang' },
      { status: 500 }
    );
  }
}

// PATCH: Mengubah status aktif barang
export async function PATCH(request, context) {
  try {
    const supabase = await createClient();

    if (!(await authenticate(supabase))) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized' },
        { status: 401 }
      );
    }

    const id = await getValidId(context);

    if (!id) {
      return NextResponse.json(
        { success: false, message: 'Format ID tidak valid' },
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

    const barang = await changeStatusBarang(supabase, id, body);

    if (!barang) {
      return NextResponse.json(
        { success: false, message: 'Barang tidak ditemukan' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: barang.is_active
        ? 'Barang berhasil diaktifkan'
        : 'Barang berhasil dinonaktifkan',
      data: barang,
    });

  } catch (error) {
    console.error('PATCH barang error:', error);

    if (error instanceof BarangValidationError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { success: false, message: 'Gagal mengubah status barang' },
      { status: 500 }
    );
  }
}
