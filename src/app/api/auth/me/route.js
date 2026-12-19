import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET() {
  try {
    const supabase = await createClient();

    // Memverifikasi identitas pengguna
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

    const userId = authData.claims.sub;

    // Mengambil profil pengguna
    const { data: profile, error: profileError } =
      await supabase
        .from('profiles')
        .select('id_user, nama, email, role')
        .eq('id_user', userId)
        .maybeSingle();

    if (profileError) {
      console.error('Profile error:', profileError);

      return NextResponse.json(
        {
          success: false,
          message: 'Gagal mengambil profil pengguna',
        },
        { status: 500 }
      );
    }

    if (!profile) {
      return NextResponse.json(
        {
          success: false,
          message: 'Profil pengguna belum tersedia',
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Profil pengguna berhasil diambil',
      data: profile,
    });

  } catch (error) {
    console.error('Get profile error:', error);

    return NextResponse.json(
      {
        success: false,
        message: 'Terjadi kesalahan pada server',
      },
      { status: 500 }
    );
  }
}
