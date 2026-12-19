import { NextResponse } from "next/server";

const AI_SERVICE_URL =
  process.env.AI_SERVICE_URL ||
  process.env.NEXT_PUBLIC_AI_SERVICE_URL ||
  "https://capstone-production-1d058696.up.railway.app";

export async function POST(request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file) {
      return NextResponse.json(
        { message: "File gambar nota wajib diunggah." },
        { status: 400 }
      );
    }

    const forwardForm = new FormData();
    forwardForm.append("file", file);

    const response = await fetch(`${AI_SERVICE_URL}/api/v1/scan-nota`, {
      method: "POST",
      body: forwardForm,
    });

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        {
          message:
            data?.detail || data?.message || "Gagal memindai nota di AI Service.",
        },
        { status: response.status }
      );
    }

    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json(
      {
        message:
          "Tidak dapat terhubung ke server AI Service. Pastikan layanan tersedia.",
        error: error.message,
      },
      { status: 502 }
    );
  }
}