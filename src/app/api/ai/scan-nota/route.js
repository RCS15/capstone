import { NextResponse } from "next/server";

const AI_SERVICE_URL =
  process.env.AI_SERVICE_URL ||
  process.env.NEXT_PUBLIC_AI_SERVICE_URL ||
  "http://127.0.0.1:8000";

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
          "Tidak dapat terhubung ke server AI Service (pastikan FastAPI port 8000 aktif).",
        error: error.message,
      },
      { status: 502 }
    );
  }
}