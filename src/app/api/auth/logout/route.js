
import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST() {
  try {
    const supabase = await createClient();

    // Mengakhiri sesi pengguna
    const { error } = await supabase.auth.signOut();

    if (error) {
      return NextResponse.json(
        {
          success: false,
          message: 'Gagal logout',
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Logout berhasil',
    });

  } catch (error) {
    console.error('Logout error:', error);

    return NextResponse.json(
      {
        success: false,
        message: 'Terjadi kesalahan pada server',
      },
      { status: 500 }
    );
  }
}
