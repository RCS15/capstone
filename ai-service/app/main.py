import os
import io
import json
import time
import difflib
import joblib
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
import google.generativeai as genai
from google.api_core.exceptions import ResourceExhausted
from PIL import Image, ImageOps, ImageEnhance

# 1. Konfigurasi Environment & API Key
load_dotenv()
api_key = os.getenv("GEMINI_API_KEY")
if not api_key:
    raise ValueError("GEMINI_API_KEY belum diisi di dalam file .env!")

genai.configure(api_key=api_key)

# 2. Muat Custom Model (.pkl) dan Kamus Master Tarif (.json)
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODEL_PATH = os.path.join(BASE_DIR, "models", "model_klasifikasi.pkl")
TARIF_PATH = os.path.join(BASE_DIR, "models", "master_tarif.json")

model_klasifikasi = joblib.load(MODEL_PATH)
with open(TARIF_PATH, "r", encoding="utf-8") as f:
    master_tarif = json.load(f)

app = FastAPI(title="Bali Puspa Laundry - AI Service")

# Izinkan akses CORS agar frontend/backend tim Full-Stack bisa memanggil API ini
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def preprocess_image(image_bytes: bytes) -> Image.Image:
    """Perkecil ukuran foto agar cepat diproses, lalu tingkatkan kontras teks."""
    img = Image.open(io.BytesIO(image_bytes))
    img = ImageOps.exif_transpose(img)
    img.thumbnail((1024, 1024))
    img = ImageOps.grayscale(img)
    enhancer = ImageEnhance.Contrast(img)
    return enhancer.enhance(1.5)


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


def panggil_gemini_ocr(prompt: str, processed_img: Image.Image) -> str:
    """Panggil Gemini Vision (gemini-3.8-flash) dengan retry otomatis jika server sibuk (503)."""
    model = genai.GenerativeModel("gemini-3.8-flash")
    jeda_detik = [2, 4, 6]
    error_terakhir = None

    for percobaan in range(len(jeda_detik) + 1):
        try:
            response = model.generate_content(
                [prompt, processed_img],
                request_options={"retry": None}
            )
            return response.text.strip()
        except ResourceExhausted:
            raise
        except Exception as e:
            error_terakhir = e
            if "503" in str(e) and percobaan < len(jeda_detik):
                time.sleep(jeda_detik[percobaan])
                continue
            raise

    raise RuntimeError(f"Server Gemini sedang sibuk: {error_terakhir}")


@app.get("/")
def read_root():
    return {
        "status": "ok",
        "message": "Server Dual AI (Gemini OCR + Linear SVM) Bali Puspa Laundry aktif!"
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
        processed_img = preprocess_image(image_bytes)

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

        raw_text = panggil_gemini_ocr(prompt, processed_img)
        if raw_text.startswith("```"):
            raw_text = raw_text.strip("`").replace("json", "", 1).strip()

        hasil_ocr = json.loads(raw_text)

        nama_resmi_pelanggan, kategori = deteksi_pelanggan(
            hasil_ocr.get("nama_pelanggan"),
            hasil_ocr.get("kategori_pelanggan")
        )

        daftar_tarif_segmen = master_tarif["tarif"].get(kategori, {})
        items_terproses = []
        total_item = 0
        total_keseluruhan = 0

        for item in hasil_ocr.get("items", []):
            teks_asli = str(item.get("teks_asli") or "").strip()
            if not teks_asli:
                continue

            qty_reguler = int(item.get("qty_reguler") or 0)
            qty_spotting = int(item.get("qty_spotting") or 0)

            fitur_input = f"{kategori} | {teks_asli}".upper()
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
            "data": {
                "kategori": kategori,
                "nama_pelanggan": nama_resmi_pelanggan,
                "tgl_terima": hasil_ocr.get("tgl_terima"),
                "tgl_kirim": hasil_ocr.get("tgl_kirim"),
                "total_item": total_item,
                "total_keseluruhan": total_keseluruhan,
                "items": items_terproses
            }
        }

    except ResourceExhausted:
        raise HTTPException(
            status_code=429,
            detail="Batas kuota API Gemini sementara tercapai (maksimal 5 request/menit). Tunggu 1 menit lalu coba klik Execute sekali saja."
        )
    except json.JSONDecodeError:
        raise HTTPException(
            status_code=422,
            detail="AI gagal memformat hasil bacaan nota ke JSON. Silakan foto ulang atau input manual."
        )
    except Exception as e:
        raise HTTPException(
            status_code=400,
            detail=f"Gagal memproses gambar nota: {str(e)}"
        )