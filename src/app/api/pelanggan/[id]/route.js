import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { ValidationError } from '@/validators/pelanggan-validator';
import {
  getPelangganById,
  editPelanggan,
  removePelanggan,
} from '@/services/pelanggan-service';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function authenticate(supabase) {
  const { data, error } = await supabase.auth.getClaims();

  if (error || !data?.claims?.sub) {
    return false;
  }

  return true;
}

async function getId(context) {
  const { id } = await context.params;

  if (!UUID_REGEX.test(id)) {
    return null;
  }

  return id;
}

// GET: Mengambil detail pelanggan
export async function GET(request, context) {
  try {
    const supabase = await createClient();

    if (!(await authenticate(supabase))) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized' },
        { status: 401 }
      );
    }

    const id = await getId(context);

    if (!id) {
      return NextResponse.json(
        { success: false, message: 'Format ID tidak valid' },
        { status: 400 }
      );
    }

    const pelanggan = await getPelangganById(supabase, id);

    if (!pelanggan) {
      return NextResponse.json(
        { success: false, message: 'Pelanggan tidak ditemukan' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Detail pelanggan berhasil diambil',
      data: pelanggan,
    });

  } catch (error) {
    console.error('GET detail pelanggan error:', error);

    return NextResponse.json(
      { success: false, message: 'Terjadi kesalahan pada server' },
      { status: 500 }
    );
  }
}

// PUT: Memperbarui pelanggan
export async function PUT(request, context) {
  try {
    const supabase = await createClient();

    if (!(await authenticate(supabase))) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized' },
        { status: 401 }
      );
    }

    const id = await getId(context);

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

    const pelanggan = await editPelanggan(supabase, id, body);

    if (!pelanggan) {
      return NextResponse.json(
        { success: false, message: 'Pelanggan tidak ditemukan' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Pelanggan berhasil diperbarui',
      data: pelanggan,
    });

  } catch (error) {
    console.error('PUT pelanggan error:', error);

    const isValidationError =
      error instanceof ValidationError;

    return NextResponse.json(
      {
        success: false,
        message: isValidationError
          ? error.message
          : 'Gagal memperbarui pelanggan',
      },
      { status: isValidationError ? 400 : 500 }
    );
  }
}

// DELETE: Menghapus pelanggan
export async function DELETE(request, context) {
  try {
    const supabase = await createClient();

    if (!(await authenticate(supabase))) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized' },
        { status: 401 }
      );
    }

    const id = await getId(context);

    if (!id) {
      return NextResponse.json(
        { success: false, message: 'Format ID tidak valid' },
        { status: 400 }
      );
    }

    const pelanggan = await removePelanggan(supabase, id);

    if (!pelanggan) {
      return NextResponse.json(
        { success: false, message: 'Pelanggan tidak ditemukan' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Pelanggan berhasil dihapus',
      data: pelanggan,
    });

  } catch (error) {
    console.error('DELETE pelanggan error:', error);

    if (error?.code === '23503') {
      return NextResponse.json(
        {
          success: false,
          message: 'Pelanggan tidak dapat dihapus karena masih memiliki transaksi',
        },
        { status: 409 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        message: 'Gagal menghapus pelanggan',
      },
      { status: 500 }
    );
  }
}
