
import { NextResponse } from 'next/server';

import { createClient } from '@/lib/supabase/server.js';
import { getAllPelanggan } from '@/services/pelanggan-service.js';

export async function GET() {
  try {
    const supabase = await createClient();

    // Memeriksa autentikasi pengguna
    const { data, error } = await supabase.auth.getClaims();

    if (error || !data?.claims?.sub) {
      return NextResponse.json(
        {
          success: false,
          message: 'Unauthorized',
        },
        { status: 401 }
      );
    }

    // Mengambil data pelanggan melalui Service
    const pelanggan = await getAllPelanggan(supabase);

    return NextResponse.json({
      success: true,
      message: 'Data pelanggan berhasil diambil',
      data: pelanggan,
    });

  } catch (error) {
    console.error('Get pelanggan error:', error);

    return NextResponse.json(
      {
        success: false,
        message: 'Gagal mengambil data pelanggan',
      },
      { status: 500 }
    );
  }
}
