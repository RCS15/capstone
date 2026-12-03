import os
import io
import re
import json
import difflib
import joblib
import numpy as np
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
import google.generativeai as genai
from google.api_core.exceptions import ResourceExhausted
from PIL import Image, ImageOps, ImageEnhance
from rapidocr_onnxruntime import RapidOCR

# 1. Konfigurasi Environment & API Key
load_dotenv()
api_key = os.getenv("GEMINI_API_KEY")
if not api_key:
    raise ValueError("GEMINI_API_KEY belum diisi di dalam file .env!")

genai.configure(api_key=api_key)

# 2. Muat Custom Model (.pkl), Kamus Tarif (.json), & Mesin OCR Lokal (Cadangan Offline)
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODEL_PATH = os.path.join(BASE_DIR, "models", "model_klasifikasi.pkl")
TARIF_PATH = os.path.join(BASE_DIR, "models", "master_tarif.json")

model_klasifikasi = joblib.load(MODEL_PATH)
with open(TARIF_PATH, "r", encoding="utf-8") as f:
    master_tarif = json.load(f)

local_ocr_engine = RapidOCR()

app = FastAPI(title="Bali Puspa Laundry - AI Service")

# Izinkan akses CORS agar frontend/backend tim Full-Stack bisa memanggil API ini
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def preprocess_image(image_bytes: bytes) -> dict:
    """Perkecil resolusi, pertajam kontras, dan kompres ke JPEG ringan agar OCR cepat."""
    img = Image.open(io.BytesIO(image_bytes))
    img = ImageOps.exif_transpose(img)
    if img.mode != "RGB":
        img = img.convert("RGB")
    img.thumbnail((900, 900))
    img = ImageOps.grayscale(img)
    enhancer = ImageEnhance.Contrast(img)
    img = enhancer.enhance(1.5)

    buffer = io.BytesIO()
    img.save(buffer, format="JPEG", quality=80, optimize=True)
    return {
        "mime_type": "image/jpeg",
        "data": buffer.getvalue()
    }


def deteksi_pelanggan(nama_ocr: str | None, kategori_ocr: str | None) -> tuple[str | None, str]:
    """Cocokkan nama pelanggan hasil OCR dengan daftar 16 Villa/SPA resmi."""
    kamus_pelanggan = master_tarif["pelanggan"]
    lookup = {nama.lower(): (nama, kat) for nama, kat in kamus_pelanggan.items()}

    if nama_ocr:
        nama_bersih = nama_ocr.strip()
        nama_lower = nama_bersih.lower()

        if nama_lower in lookup:
            return lookup[nama_lower]
        for key_lower, (nama_resmi, kat_resmi) in lookup.items():
            if key_lower in nama_lower or nama_lower in key_lower:
                return nama_resmi, kat_resmi

        mirip = difflib.get_close_matches(nama_lower, lookup.keys(), n=1, cutoff=0.7)
        if mirip:
            return lookup[mirip[0]]

        if kategori_ocr and kategori_ocr.upper() in ("VILLA", "SPA"):
            return nama_bersih, kategori_ocr.upper()
        if "spa" in nama_lower:
            return nama_bersih, "SPA"
        return nama_bersih, "VILLA"

    kat_default = kategori_ocr.upper() if kategori_ocr and kategori_ocr.upper() in ("VILLA", "SPA") else "VILLA"
    return None, kat_default


def konversi_kategori_db(nama_pelanggan: str | None, segmen_tarif: str) -> str:
    """Sesuaikan kategori output dengan constraint tabel public.pelanggan ('harian', 'villa', 'hotel', 'lainnya')."""
    if not nama_pelanggan:
        return "harian"
    if segmen_tarif == "SPA":
        return "lainnya"
    return "villa"


def _normalisasi_tanggal(raw_date: str) -> str | None:
    """Ubah format tanggal DD/MM/YYYY atau DD-MM-YY menjadi YYYY-MM-DD."""
    if re.match(r"^\d{4}-\d{2}-\d{2}$", raw_date):
        return raw_date
    parts = re.split(r"[/-]", raw_date)
    if len(parts) == 3:
        hari, bulan, tahun = parts
        if len(tahun) == 2:
            tahun = f"20{tahun}"
        if 1 <= int(bulan) <= 12 and 1 <= int(hari) <= 31:
            return f"{tahun}-{bulan.zfill(2)}-{hari.zfill(2)}"
    return None


def ekstrak_dengan_local_ocr(image_bytes: bytes) -> dict:
    """Cadangan offline (RapidOCR) jika server Gemini sibuk (503) atau kuota habis (429)."""
    img = Image.open(io.BytesIO(image_bytes))
    img = ImageOps.exif_transpose(img)
    if img.mode != "RGB":
        img = img.convert("RGB")
    img.thumbnail((1200, 1200))

    hasil_deteksi, _ = local_ocr_engine(np.array(img))
    if not hasil_deteksi:
        return {
            "nama_pelanggan": None,
            "kategori_pelanggan": "VILLA",
            "tgl_terima": None,
            "tgl_kirim": None,
            "items": []
        }

    # Urutkan teks dari atas ke bawah, lalu gabungkan teks yang sejajar secara horizontal
    urut_y = sorted(hasil_deteksi, key=lambda d: (d[0][0][1], d[0][0][0]))
    baris_teks: list[str] = []
    kelompok_aktif: list[tuple[float, str]] = []
    y_patokan = None

    for box, teks, _ in urut_y:
        y_tengah = (box[0][1] + box[2][1]) / 2.0
        x_kiri = box[0][0]
        if y_patokan is None or abs(y_tengah - y_patokan) <= 18:
            kelompok_aktif.append((x_kiri, teks.strip()))
            y_patokan = y_tengah if y_patokan is None else (y_patokan + y_tengah) / 2.0
        else:
            kelompok_aktif.sort(key=lambda item: item[0])
            baris_teks.append(" ".join(t for _, t in kelompok_aktif))
            kelompok_aktif = [(x_kiri, teks.strip())]
            y_patokan = y_tengah

    if kelompok_aktif:
        kelompok_aktif.sort(key=lambda item: item[0])
        baris_teks.append(" ".join(t for _, t in kelompok_aktif))

    nama_pelanggan = None
    kategori_pelanggan = "VILLA"
    tanggal_ditemukan: list[str] = []
    items_ocr: list[dict] = []

    daftar_pelanggan = master_tarif["pelanggan"]
    kata_abaikan = (
        "bali puspa", "laundry", "nota", "invoice", "total", "subtotal",
        "tanggal", "tgl", "terima", "kirim", "nama", "alamat", "telp",
        "no.", "jumlah", "qty", "reguler", "spotting", "harga", "rp"
    )

    for baris in baris_teks:
        baris_lower = baris.lower()

        # 1. Cek nama pelanggan resmi
        if not nama_pelanggan:
            for nama_resmi, kat_resmi in daftar_pelanggan.items():
                if nama_resmi.lower() in baris_lower:
                    nama_pelanggan = nama_resmi
                    kategori_pelanggan = kat_resmi
                    break

        # 2. Cek tanggal pada baris
        for cocok_tgl in re.findall(r"\b(?:\d{4}-\d{2}-\d{2}|\d{1,2}[/-]\d{1,2}[/-]\d{2,4})\b", baris):
            tgl_norm = _normalisasi_tanggal(cocok_tgl)
            if tgl_norm and tgl_norm not in tanggal_ditemukan:
                tanggal_ditemukan.append(tgl_norm)

        # 3. Lewati baris header/footer nota
        if any(k in baris_lower for k in kata_abaikan):
            continue

        # 4. Ekstrak nama barang & angka kuantitas (1..500, menghindari nominal harga ribuan)
        angka_list = [int(n) for n in re.findall(r"\b\d+\b", baris) if 1 <= int(n) <= 500]
        teks_barang = re.sub(r"[^A-Za-z\s/()-]", " ", baris)
        teks_barang = re.sub(r"\s+", " ", teks_barang).strip()

        if len(teks_barang) >= 3 and angka_list:
            qty_reg = angka_list[0]
            qty_spot = angka_list[1] if len(angka_list) > 1 else 0
            items_ocr.append({
                "teks_asli": teks_barang,
                "qty_reguler": qty_reg,
                "qty_spotting": qty_spot
            })

    return {
        "nama_pelanggan": nama_pelanggan,
        "kategori_pelanggan": kategori_pelanggan,
        "tgl_terima": tanggal_ditemukan[0] if len(tanggal_ditemukan) >= 1 else None,
        "tgl_kirim": tanggal_ditemukan[1] if len(tanggal_ditemukan) >= 2 else None,
        "items": items_ocr
    }


def panggil_gemini_ocr(prompt: str, image_part: dict) -> str:
    """Panggil Gemini Vision dengan auto-fallback ke model flash cadangan."""
    kandidat_model = [
        "gemini-2.5-flash",
        "gemini-2.5-flash-lite",
        "gemini-2.0-flash",
    ]

    try:
        for m in genai.list_models():
            if "generateContent" in m.supported_generation_methods and "flash" in m.name:
                nama_bersih = m.name.replace("models/", "")
                if nama_bersih not in kandidat_model and "tts" not in nama_bersih and "image" not in nama_bersih:
                    kandidat_model.append(nama_bersih)
    except Exception:
        pass

    error_terakhir = None
    for nama_model in kandidat_model[:4]:
        try:
            model = genai.GenerativeModel(
                nama_model,
                generation_config={"temperature": 0.1}
            )
            response = model.generate_content(
                [prompt, image_part],
                request_options={"retry": None, "timeout": 20}
            )
            return response.text.strip()
        except Exception as e:
            error_terakhir = e
            continue

    raise RuntimeError(f"Gemini tidak tersedia sementara: {error_terakhir}")


@app.get("/")
def read_root():
    return {
        "status": "ok",
        "message": "Server Dual AI (Gemini OCR + Offline RapidOCR Fallback + Linear SVM) Bali Puspa Laundry aktif!"
    }


@app.post("/api/v1/scan-nota")
async def scan_nota(file: UploadFile = File(...)):
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(
            status_code=400,
            detail="Format file tidak valid. Harap unggah foto nota (JPG/PNG)."
        )

    try:
        image_bytes = await file.read()
        image_part = preprocess_image(image_bytes)

        prompt = """
        Kamu adalah asisten pencatat nota untuk usaha 'Bali Puspa Laundry'.
        Baca foto nota transaksi ini dan ekstrak informasinya ke dalam format JSON murni tanpa teks tambahan.
        Perhatikan bahwa di nota laundry biasanya terdapat kolom jumlah cucian Reguler (Normal) dan Spotting (noda).
        Jika hanya ada satu kolom jumlah tanpa keterangan spotting, masukkan seluruh jumlah ke qty_reguler dan isi qty_spotting dengan 0.

        Gunakan struktur JSON berikut:
        {
          "nama_pelanggan": "nama Villa atau SPA atau pelanggan (atau null jika tidak terbaca)",
          "kategori_pelanggan": "VILLA atau SPA (tebak dari nama tempat/tulisan di nota, default VILLA)",
          "tgl_terima": "YYYY-MM-DD atau null jika tidak terbaca",
          "tgl_kirim": "YYYY-MM-DD atau null jika tidak terbaca",
          "items": [
            {
              "teks_asli": "nama barang/layanan persis seperti tertulis di nota",
              "qty_reguler": 1,
              "qty_spotting": 0
            }
          ]
        }
        """

        engine_dipakai = "gemini-vision"
        try:
            raw_text = panggil_gemini_ocr(prompt, image_part)
            if raw_text.startswith("```"):
                raw_text = raw_text.strip("`").replace("json", "", 1).strip()
            hasil_ocr = json.loads(raw_text)
        except Exception:
            # Jika Gemini 503/429/timeout/offline, otomatis beralih ke OCR lokal tanpa gagal
            engine_dipakai = "local-ocr-fallback"
            hasil_ocr = ekstrak_dengan_local_ocr(image_bytes)

        nama_resmi_pelanggan, segmen_tarif = deteksi_pelanggan(
            hasil_ocr.get("nama_pelanggan"),
            hasil_ocr.get("kategori_pelanggan")
        )
        kategori_db = konversi_kategori_db(nama_resmi_pelanggan, segmen_tarif)

        tgl_terima = hasil_ocr.get("tgl_terima")
        tgl_kirim = hasil_ocr.get("tgl_kirim")
        if tgl_terima and tgl_kirim and tgl_kirim < tgl_terima:
            tgl_kirim = None

        daftar_tarif_segmen = master_tarif["tarif"].get(segmen_tarif, {})
        items_terproses = []
        total_item = 0
        total_keseluruhan = 0

        for item in hasil_ocr.get("items", []):
            teks_asli = str(item.get("teks_asli") or "").strip()
            if not teks_asli:
                continue

            qty_reguler = max(0, int(item.get("qty_reguler") or 0))
            qty_spotting = max(0, int(item.get("qty_spotting") or 0))
            if (qty_reguler + qty_spotting) <= 0:
                continue

            fitur_input = f"{segmen_tarif} | {teks_asli}".upper()
            nama_barang_resmi = str(model_klasifikasi.predict([fitur_input])[0])

            info_harga = daftar_tarif_segmen.get(
                nama_barang_resmi,
                {"harga_normal": 0, "harga_spotting": 0}
            )
            harga_normal = info_harga["harga_normal"]
            harga_spotting = info_harga["harga_spotting"]
            total_harga_barang = (qty_reguler * harga_normal) + (qty_spotting * harga_spotting)

            total_item += (qty_reguler + qty_spotting)
            total_keseluruhan += total_harga_barang

            items_terproses.append({
                "teks_asli": teks_asli,
                "nama_barang": nama_barang_resmi,
                "jumlah_reguler": qty_reguler,
                "harga_normal": harga_normal,
                "jumlah_spotting": qty_spotting,
                "harga_spotting": harga_spotting,
                "total_harga_barang": total_harga_barang
            })

        return {
            "status": "success",
            "ocr_engine": engine_dipakai,
            "data": {
                "kategori": kategori_db,
                "nama_pelanggan": nama_resmi_pelanggan,
                "tgl_terima": tgl_terima,
                "tgl_kirim": tgl_kirim,
                "total_item": total_item,
                "total_keseluruhan": total_keseluruhan,
                "items": items_terproses
            }
        }

    except Exception as e:
         print("Alasan beralih ke fallback:", e)
         engine_dipakai = "local-ocr-fallback"
         hasil_ocr = ekstrak_dengan_local_ocr(image_bytes)