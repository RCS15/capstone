import { NextResponse } from "next/server";

const AI_SERVICE_URL =
  process.env.AI_SERVICE_URL ||
  process.env.NEXT_PUBLIC_AI_SERVICE_URL ||
  "http://127.0.0.1:8000";

const DEFAULT_PAYLOAD = {
  ds_notes:
    "Fokuskan retensi mitra B2B untuk mencegah churn pasca-Nataru serta dorong upselling layanan Spotting.",
  period: "3 bulan ke depan",
  raw_data:
    "Mitra utama berasal dari segmen Villa dan SPA di Bali dengan rata-rata penyelesaian 2 hari.",
  transaction_summary: {
    kenaikan_omzet_nataru_persen: 10.68,
    layanan_spotting: {
      kontribusi_omzet_persen: 12.64,
      porsi_volume_persen: 6.71,
    },
    segmen_utama: {
      SPA: 505,
      VILLA: 995,
    },
    sla_rata_rata_hari: 2,
    top_items: ["FACE TOWEL", "BATH TOWEL", "BED PAD SINGLE"],
    total_nota: 1500,
  },
};

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const payload = {
      ...DEFAULT_PAYLOAD,
      ...body,
      transaction_summary: {
        ...DEFAULT_PAYLOAD.transaction_summary,
        ...(body?.transaction_summary || {}),
      },
    };

    const response = await fetch(`${AI_SERVICE_URL}/api/v1/generate-insight`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        {
          message:
            response.status === 429
              ? "Layanan AI sedang mencapai batas penggunaan."
              : "Gagal menghasilkan insight dari AI Service. Silakan coba lagi.",
        },
        { status: response.status }
      );
    }

    return NextResponse.json(data);
  } catch {
    return NextResponse.json(
      {
        message: "Layanan AI tidak dapat dihubungi saat ini. Silakan coba lagi.",
      },
      { status: 502 }
    );
  }
}