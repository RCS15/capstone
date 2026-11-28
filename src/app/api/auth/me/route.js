
import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server.js';

export async function GET() {
  try {
    const supabase = await createClient();

    const { data, error } = await supabase.auth.getClaims();

    if (error || !data?.claims?.sub) {
      return NextResponse.json(
        {
          success: false,
          message: 'Pengguna belum login',
        },
        { status: 401 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Autentikasi berhasil',
      user: {
        id: data.claims.sub,
        email: data.claims.email,
      },
    });

  } catch (error) {
    console.error('Auth error:', error);

    return NextResponse.json(
      {
        success: false,
        message: 'Terjadi kesalahan pada server',
      },
      { status: 500 }
    );
  }
}
