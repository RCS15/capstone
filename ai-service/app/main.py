import os
import io
import re
import time
import json
import difflib
from typing import Any, Optional
import joblib
import numpy as np
from fastapi import FastAPI, UploadFile, File, HTTPException, Body
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv
import google.generativeai as genai
from PIL import Image, ImageOps, ImageEnhance
from rapidocr_onnxruntime import RapidOCR
from langfuse import Langfuse

# 1. Konfigurasi Environment & API Key
load_dotenv(override=True)
api_key = (os.getenv("GEMINI_API_KEY") or "").strip().strip('"').strip("'")
if not api_key:
    raise ValueError("GEMINI_API_KEY belum diisi di dalam file .env!")

genai.configure(api_key=api_key)

# Inisialisasi Langfuse (aman jika key belum diisi di laptop rekan tim)
langfuse_client = None
if os.getenv("LANGFUSE_PUBLIC_KEY") and os.getenv("LANGFUSE_SECRET_KEY"):
    langfuse_client = Langfuse()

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
    """Jaga warna asli (RGB) agar tinta pena biru/hitam jelas, pertajam kontras, dan kompres ke JPEG."""
    img = Image.open(io.BytesIO(image_bytes))
    img = ImageOps.exif_transpose(img)
    if img.mode != "RGB":
        img = img.convert("RGB")
    img.thumbnail((1600, 1600))
    enhancer = ImageEnhance.Contrast(img)
    img = enhancer.enhance(1.25)

    buffer = io.BytesIO()
    img.save(buffer, format="JPEG", quality=85, optimize=True)
    return {
        "mime_type": "image/jpeg",
        "data": buffer.getvalue()
    }


def _normalisasi_nama_barang(teks: str) -> str:
    """Normalisasi huruf kapital, spasi, dan tanda garis miring untuk pencocokan nama layanan."""
    hasil = str(teks or "").upper().strip()
    hasil = re.sub(r"\s*/\s*", " / ", hasil)
    hasil = re.sub(r"\s+", " ", hasil)
    return hasil


def _tanpa_label_segmen(teks_norm: str) -> str:
    """Hapus akhiran (SPA) atau (VILLA) untuk pencocokan teks nota asli."""
    return re.sub(r"\s*\((?:SPA|VILLA)\)\s*$", "", teks_norm).strip()


_KATA_UMUM_PELANGGAN = {
    "spa", "villa", "laundry", "hotel", "bali", "puspa", "bali puspa", "bali puspa laundry"
}


def deteksi_pelanggan(
    nama_ocr: str | None, kategori_ocr: str | None
) -> tuple[str | None, str, str]:
    """Cocokkan nama pelanggan hasil OCR dengan daftar resmi; kembalikan (nama, segmen, keyakinan)."""
    kamus_pelanggan = master_tarif["pelanggan"]
    lookup = {nama.lower(): (nama, kat) for nama, kat in kamus_pelanggan.items()}
    kat_hint = (
        kategori_ocr.upper()
        if kategori_ocr and kategori_ocr.upper() in ("VILLA", "SPA")
        else None
    )

    if nama_ocr:
        nama_bersih = nama_ocr.strip()
        nama_lower = re.sub(r"\s+", " ", nama_bersih.lower())

        # Abaikan jika OCR tidak sengaja membaca header nama usaha laundry
        if nama_lower in ("bali puspa", "bali puspa laundry", "laundry"):
            return None, (kat_hint or "VILLA"), ("hint" if kat_hint else "unknown")

        # 1. Exact match
        if nama_lower in lookup:
            nama_resmi, kat_resmi = lookup[nama_lower]
            return nama_resmi, kat_resmi, "exact"

        # 2. Substring match ketat (hindari kata umum seperti "villa"/"spa" cocok ke pelanggan acak)
        for key_lower, (nama_resmi, kat_resmi) in lookup.items():
            if re.search(rf"(?<!\w){re.escape(key_lower)}(?!\w)", nama_lower):
                return nama_resmi, kat_resmi, "match"
            if (
                len(nama_lower) >= 5
                and nama_lower not in _KATA_UMUM_PELANGGAN
                and nama_lower in key_lower
            ):
                return nama_resmi, kat_resmi, "match"

        # 3. Fuzzy match hanya untuk nama spesifik (bukan kata umum)
        if nama_lower not in _KATA_UMUM_PELANGGAN:
            mirip = difflib.get_close_matches(nama_lower, lookup.keys(), n=1, cutoff=0.75)
            if mirip:
                nama_resmi, kat_resmi = lookup[mirip[0]]
                return nama_resmi, kat_resmi, "fuzzy"

        # 4. Petunjuk awal dari nama/kategori (masih dapat dikoreksi berdasarkan daftar item nota)
        if re.search(r"\b(spa|reflexology|wellness)\b", nama_lower):
            return nama_bersih, "SPA", "hint"
        if re.search(r"\bvilla\b", nama_lower):
            return nama_bersih, "VILLA", "hint"
        if kat_hint:
            return nama_bersih, kat_hint, "hint"
        return nama_bersih, "VILLA", "unknown"

    return None, (kat_hint or "VILLA"), ("hint" if kat_hint else "unknown")


_POLA_KHAS_SPA = (
    r"\bHANDUK\s+TANGAN\b",
    r"\bHANDUK\s+MANDI\b",
    r"\bYUKATA\b",
    r"\bCREADLE\b",
    r"\bCRADLE\b",
    r"\bBATMATT\b",
    r"\bKESET\s+S\b",
    r"\bOSHIGIN\b",
    r"\bOSHIGIRI\b",
    r"\bOSHIBORI\b",
    r"\bSAPU\s+TANGAN\b",
    r"\bDRAPING\b",
    r"\bBANDAN\b",
    r"\bMITT\b",
    r"\bSARUNG\s+SOFA\b",
    r"\bPILLOW\s+CASES\s*/\s*SARUNG\s+BANTAL\b",
    r"\bSARUNG\s+BANTAL\s+[SB]\b",
    r"\bLAP\s+S\b",
    r"\(SPA\)\s*$",
)

_POLA_KHAS_VILLA = (
    r"\bBAD\s+PAD\s+(?:KING|SINGLE|B|S)\b",
    r"\bBED\s+PAD\s+(?:KING|SINGLE|B|S)\b",
    r"\bBED\s+RUNN?ER\b",
    r"\bBED\s+COVER\b",
    r"\bBLANKET\b",
    r"\bDUVE[T]?\b",
    r"\bINNER\s+(?:KING|SINGLE)\b",
    r"\bINNER\b",
    r"\bCOSSION\s+PILLOW\b",
    r"\bCOVER\s+SOFA\b",
    r"\bKELAMBU\b",
    r"\bKORDEN\b",
    r"\bPANT\b",
    r"\bT-SHIRT\b",
    r"\bPILLOW\s+[BS]\b",
    r"\bPILLOW\s+PROTECTOR\b",
    r"\bPILLOW\s+CASE\s+(?:KECIL|S)\b",
    r"\bPILLOW\s+CASES\s+B\b",
    r"\bPOOL\s+TOWEL\b",
    r"\bSHEET\s+(?:DOUBLE|SINGLE)\b",
    r"\bBATHROBE\b",
    r"\bBATH\s+MAT\b",
)


_ALIAS_LABEL_LAMA = {
    "SPA": {
        "APRON": "APRON (SPA)",
        "FACE TOWEL": "FACE TOWEL (SPA)",
        "LOBBY DUSTER": "LOBBY DUSTER (SPA)",
        "SARUNG": "SARUNG (SPA)",
        "SHEET": "SHEET (SPA)",
        "SARUNG SOFA LL": "SARUNG SOFA L",
    },
    "VILLA": {
        "BAD PAD KING": "BED PAD B",
        "BAD PAD SINGLE": "BED PAD S",
        "BATH MAT": "BATH MAT S",
        "BATHROBE/KIMONO": "KIMONO",
        "BATHROBE / KIMONO": "KIMONO",
        "BED RUNNER": "BED RUNER",
        "BLANKET DOUBLE": "BLANKET B",
        "BLANKET SINGLE": "BLANKET S",
        "DUVE DOUBLE": "DUVE COVER D",
        "DUVE SINGLE": "DUVE COVER S",
        "PILLOW CASE KECIL": "PILLOW CASE S",
        "SHEET DOUBLE": "SHEET",
    },
}


def _deteksi_segmen_item_tunggal(teks_asli: str) -> str | None:
    """Deteksi segmen jika satu item sangat khas milik SPA atau VILLA saja."""
    teks_norm = _normalisasi_nama_barang(teks_asli)
    if not teks_norm:
        return None

    cocok_spa = any(re.search(pola, teks_norm) for pola in _POLA_KHAS_SPA)
    if (
        not cocok_spa
        and re.search(r"\bBANTAL\b", teks_norm)
        and "SARUNG" not in teks_norm
        and "PROTECTOR" not in teks_norm
    ):
        cocok_spa = True

    cocok_villa = any(re.search(pola, teks_norm) for pola in _POLA_KHAS_VILLA)

    if cocok_spa and not cocok_villa:
        return "SPA"
    if cocok_villa and not cocok_spa:
        return "VILLA"
    return None


def _skor_segmen_dari_items(items_ocr: list[dict]) -> tuple[int, int]:
    """Hitung jumlah item yang mengandung pola khas SPA vs VILLA."""
    skor_spa = 0
    skor_villa = 0

    for item in items_ocr or []:
        segmen_item = _deteksi_segmen_item_tunggal(item.get("teks_asli"))
        if segmen_item == "SPA":
            skor_spa += 1
        elif segmen_item == "VILLA":
            skor_villa += 1

    return skor_spa, skor_villa


def tentukan_segmen_final(
    segmen_pelanggan: str,
    tingkat_keyakinan: str,
    items_ocr: list[dict],
) -> tuple[str, bool, int, int]:
    """Tentukan segmen tarif final dengan memvalidasi hasil deteksi pelanggan terhadap item nota."""
    skor_spa, skor_villa = _skor_segmen_dari_items(items_ocr)

    # Jika pelanggan cocok exact di kamus resmi, hanya override bila isi item sangat bertentangan
    if tingkat_keyakinan == "exact":
        if segmen_pelanggan == "VILLA" and skor_spa >= 2 and skor_villa == 0:
            return "SPA", True, skor_spa, skor_villa
        if segmen_pelanggan == "SPA" and skor_villa >= 2 and skor_spa == 0:
            return "VILLA", True, skor_spa, skor_villa
        return segmen_pelanggan, False, skor_spa, skor_villa

    # Untuk pelanggan di luar kamus / tidak terbaca / fuzzy / hint, utamakan bukti item di nota
    if skor_spa > skor_villa:
        return "SPA", True, skor_spa, skor_villa
    if skor_villa > skor_spa:
        return "VILLA", True, skor_spa, skor_villa

    return segmen_pelanggan, False, skor_spa, skor_villa


def konversi_kategori_db(segmen_tarif: str) -> str:
    """Sesuaikan kategori output dengan constraint tabel public.pelanggan ('villa', 'spa')."""
    if segmen_tarif == "SPA":
        return "spa"
    return "villa"


def _bangun_indeks_tarif(daftar_tarif_segmen: dict) -> tuple[dict[str, str], dict[str, str]]:
    """Buat indeks exact normalized (termasuk tanpa tag (SPA)) dan indeks bagian '/' unik."""
    indeks_exact: dict[str, str] = {}
    kandidat_bagian: dict[str, list[str]] = {}

    for nama_resmi in daftar_tarif_segmen.keys():
        norm_full = _normalisasi_nama_barang(nama_resmi)
        norm_tanpa_tag = _tanpa_label_segmen(norm_full)
        indeks_exact[norm_full] = nama_resmi
        if norm_tanpa_tag and norm_tanpa_tag != norm_full:
            indeks_exact.setdefault(norm_tanpa_tag, nama_resmi)
        if " / " in norm_tanpa_tag:
            for bagian in norm_tanpa_tag.split(" / "):
                bagian = bagian.strip()
                if bagian:
                    kandidat_bagian.setdefault(bagian, []).append(nama_resmi)

    indeks_bagian_unik = {
        bagian: daftar[0]
        for bagian, daftar in kandidat_bagian.items()
        if len(daftar) == 1
    }
    return indeks_exact, indeks_bagian_unik


def _klasifikasi_dalam_segmen(
    teks_asli: str,
    segmen: str,
    daftar_tarif_segmen: dict,
    indeks_exact: dict[str, str],
    indeks_bagian_unik: dict[str, str],
) -> tuple[str, bool]:
    """Petakan teks item OCR ke layanan resmi (61 item) dengan dukungan alias label lama .pkl."""
    alias_seg = _ALIAS_LABEL_LAMA.get(segmen, {})
    teks_norm = _normalisasi_nama_barang(teks_asli)

    if teks_norm in indeks_exact:
        return indeks_exact[teks_norm], True
    if teks_norm in indeks_bagian_unik:
        return indeks_bagian_unik[teks_norm], True
    if teks_norm in alias_seg and alias_seg[teks_norm] in daftar_tarif_segmen:
        return alias_seg[teks_norm], True

    # Fuzzy ketat langsung pada teks OCR sebelum jatuh ke prediksi .pkl 40 label lama
    mirip_ketat = difflib.get_close_matches(teks_norm, indeks_exact.keys(), n=1, cutoff=0.80)
    if mirip_ketat:
        return indeks_exact[mirip_ketat[0]], True

    fitur_input = f"{segmen} | {teks_asli}".upper()
    prediksi = str(model_klasifikasi.predict([fitur_input])[0])
    pred_norm = _normalisasi_nama_barang(prediksi)

    if pred_norm in alias_seg and alias_seg[pred_norm] in daftar_tarif_segmen:
        return alias_seg[pred_norm], True
    if prediksi in daftar_tarif_segmen:
        return prediksi, True
    if pred_norm in indeks_exact:
        return indeks_exact[pred_norm], True
    if pred_norm in indeks_bagian_unik:
        return indeks_bagian_unik[pred_norm], True

    mirip_teks = difflib.get_close_matches(teks_norm, indeks_exact.keys(), n=1, cutoff=0.72)
    if mirip_teks:
        return indeks_exact[mirip_teks[0]], True

    mirip_pred = difflib.get_close_matches(pred_norm, indeks_exact.keys(), n=1, cutoff=0.75)
    if mirip_pred:
        return indeks_exact[mirip_pred[0]], True

    return prediksi, False


def klasifikasi_item_dengan_tarif(
    teks_asli: str,
    segmen_tarif: str,
    indeks_per_segmen: dict[str, tuple[dict[str, str], dict[str, str]]],
) -> tuple[str, dict, str]:
    """Petakan item ke layanan resmi segmen aktif; cek segmen lain jika item jelas lintas segmen."""
    daftar_aktif = master_tarif["tarif"].get(segmen_tarif, {})
    idx_exact_aktif, idx_bagian_aktif = indeks_per_segmen[segmen_tarif]
    teks_norm = _normalisasi_nama_barang(teks_asli)

    # 1. Exact/unik di segmen aktif (mencegah 'Sarung' jatuh ke 'PILLOW CASE S')
    if teks_norm in idx_exact_aktif:
        nama_resmi = idx_exact_aktif[teks_norm]
        return nama_resmi, daftar_aktif[nama_resmi], segmen_tarif
    if teks_norm in idx_bagian_aktif:
        nama_resmi = idx_bagian_aktif[teks_norm]
        return nama_resmi, daftar_aktif[nama_resmi], segmen_tarif

    # 2. Item tulisan tangan lintas segmen (jika tidak ada di segmen aktif)
    segmen_item = _deteksi_segmen_item_tunggal(teks_asli)
    if segmen_item and segmen_item != segmen_tarif and segmen_item in master_tarif["tarif"]:
        daftar_lain = master_tarif["tarif"][segmen_item]
        idx_exact_lain, idx_bagian_lain = indeks_per_segmen[segmen_item]
        nama_lain, ketemu_lain = _klasifikasi_dalam_segmen(
            teks_asli, segmen_item, daftar_lain, idx_exact_lain, idx_bagian_lain
        )
        if ketemu_lain:
            return nama_lain, daftar_lain[nama_lain], segmen_item

    # 3. Jalur standar pada segmen aktif
    nama_aktif, ketemu_aktif = _klasifikasi_dalam_segmen(
        teks_asli, segmen_tarif, daftar_aktif, idx_exact_aktif, idx_bagian_aktif
    )
    info_harga = (
        daftar_aktif[nama_aktif]
        if ketemu_aktif
        else {"harga_normal": 0, "harga_spotting": 0}
    )
    return nama_aktif, info_harga, segmen_tarif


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
    img.thumbnail((1400, 1400))

    hasil_deteksi, _ = local_ocr_engine(np.array(img))
    if not hasil_deteksi:
        return {
            "nama_pelanggan": None,
            "kategori_pelanggan": None,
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
    kategori_pelanggan = None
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

        # 1. Cek nama pelanggan resmi dengan word boundary
        if not nama_pelanggan:
            for nama_resmi, kat_resmi in daftar_pelanggan.items():
                if re.search(rf"(?<!\w){re.escape(nama_resmi.lower())}(?!\w)", baris_lower):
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

        # 4. Ekstrak nama barang & angka kuantitas wajar (1..100, abaikan harga ribuan/pecahan titik)
        baris_tanpa_ribuan = re.sub(r"\b\d{1,3}(?:[.,]\d{3})+\b", " ", baris)
        angka_list = [int(n) for n in re.findall(r"\b\d+\b", baris_tanpa_ribuan) if 1 <= int(n) <= 100]
        teks_barang = re.sub(r"[^A-Za-z\s/()-]", " ", baris_tanpa_ribuan)
        teks_barang = re.sub(r"\s+", " ", teks_barang).strip()

        if len(teks_barang) >= 3 and angka_list:
            ada_tanda_spot = bool(re.search(r"\b(spot|spotting|noda)\b", baris_lower))
            if ada_tanda_spot:
                if len(angka_list) > 1:
                    qty_reg = angka_list[0]
                    qty_spot = angka_list[1]
                else:
                    qty_reg = 0
                    qty_spot = angka_list[0]
            else:
                qty_reg = sum(angka_list) if "+" in baris_tanpa_ribuan else angka_list[0]
                qty_spot = 0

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


def _is_transient_gemini_error(err: Exception) -> bool:
    """Deteksi error sementara 503/504 atau timeout dari API Gemini."""
    msg = str(err).lower()
    cls_name = type(err).__name__.lower()
    markers = (
        "503", "504", "unavailable", "deadline", "timed out", "timeout",
        "deadlineexceeded", "serviceunavailable",
    )
    return any(m in msg or m in cls_name for m in markers)


_CACHED_FLASH_MODELS: list[str] | None = None


def _daftar_model_flash() -> list[str]:
    """Ambil daftar kandidat model Flash aktif (di-cache sekali agar tidak memperlambat request)."""
    global _CACHED_FLASH_MODELS
    if _CACHED_FLASH_MODELS is not None:
        return _CACHED_FLASH_MODELS

    kandidat = [
        "gemini-2.5-flash",
        "gemini-3.8-flash",
        "gemini-2.5-flash-lite",
    ]
    try:
        for m in genai.list_models():
            if "generateContent" in m.supported_generation_methods and "flash" in m.name:
                nama_bersih = m.name.replace("models/", "")
                if (
                    nama_bersih not in kandidat
                    and "tts" not in nama_bersih
                    and "image" not in nama_bersih
                    and "2.0" not in nama_bersih
                ):
                    kandidat.append(nama_bersih)
    except Exception:
        pass

    _CACHED_FLASH_MODELS = kandidat[:5]
    return _CACHED_FLASH_MODELS


def _panggil_gemini_json(
    contents: Any,
    *,
    temperature: float = 0.1,
    timeout: int = 30,
    max_transient_retries: int = 2,
) -> tuple[str, str, dict]:
    """Panggil Gemini dengan structured JSON output, retry ringan 503/504/timeout, dan auto-fallback model flash."""
    semua_error: list[str] = []
    retry_tersisa = max_transient_retries
    gen_config = genai.types.GenerationConfig(
        temperature=temperature,
        response_mime_type="application/json",
    )

    for nama_model in _daftar_model_flash():
        while True:
            try:
                model = genai.GenerativeModel(
                    nama_model,
                    generation_config=gen_config,
                )
                response = model.generate_content(
                    contents,
                    request_options={"retry": None, "timeout": timeout},
                )
                usage_meta = getattr(response, "usage_metadata", None)
                usage_dict = {}
                if usage_meta:
                    usage_dict = {
                        "input": getattr(usage_meta, "prompt_token_count", 0) or 0,
                        "output": getattr(usage_meta, "candidates_token_count", 0) or 0,
                        "total": getattr(usage_meta, "total_token_count", 0) or 0,
                    }
                return response.text.strip(), nama_model, usage_dict
            except Exception as e:
                if retry_tersisa > 0 and _is_transient_gemini_error(e):
                    retry_tersisa -= 1
                    time.sleep(2)
                    continue
                semua_error.append(f"[{nama_model}] {e}")
                break

    raise RuntimeError(" | ".join(semua_error))


def panggil_gemini_ocr(prompt: str, image_part: dict) -> tuple[str, str, dict]:
    """Panggil Gemini Vision dengan structured output JSON, retry ringan, dan auto-fallback ke model flash cadangan."""
    return _panggil_gemini_json(
        [prompt, image_part],
        temperature=0.0,
        timeout=40,
        max_transient_retries=2,
    )


@app.get("/")
def read_root():
    return {
        "status": "ok",
        "message": "Server Dual AI (Gemini OCR + Offline RapidOCR Fallback + Linear SVM) Bali Puspa Laundry aktif!",
        "observability": "langfuse-enabled" if langfuse_client else "langfuse-disabled"
    }


def _start_obs(parent_or_client, **kwargs):
    """Mulai observation Langfuse secara aman tanpa mengganggu pipeline utama."""
    if not parent_or_client:
        return None
    try:
        return parent_or_client.start_observation(**kwargs)
    except Exception:
        return None


def _end_obs(obs, **update_kwargs):
    """Perbarui dan tutup observation Langfuse secara aman."""
    if not obs:
        return
    try:
        if update_kwargs:
            obs.update(**update_kwargs)
        obs.end()
    except Exception:
        pass


@app.post("/api/v1/scan-nota")
async def scan_nota(file: UploadFile = File(...)):
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(
            status_code=400,
            detail="Format file tidak valid. Harap unggah foto nota (JPG/PNG)."
        )

    root_span = _start_obs(
        langfuse_client,
        name="scan-nota-pipeline",
        as_type="span",
        input={"filename": file.filename, "content_type": file.content_type},
    )

    try:
        image_bytes = await file.read()

        # Tahap 1: Preprocessing Gambar
        span_preprocess = _start_obs(root_span, name="1-preprocess-image", as_type="span")
        try:
            image_part = preprocess_image(image_bytes)
        finally:
            _end_obs(
                span_preprocess,
                output={"compressed_bytes": len(image_part["data"])} if "image_part" in locals() else None,
            )

        prompt = """
        Kamu adalah asisten pencatat nota untuk usaha 'Bali Puspa Laundry'.
        Baca foto nota transaksi ini dan ekstrak informasinya ke dalam format JSON murni tanpa teks tambahan.
        Perhatikan aturan pembacaan jumlah (kolom JML):
        - Jika pada satu baris tertulis penjumlahan seperti "22+21", jumlahkan seluruh angkanya (43) dan masukkan ke qty_reguler. JANGAN memecah penjumlahan ke qty_spotting.
        - Masukkan jumlah ke qty_spotting HANYA jika pada baris barang tersebut ada tulisan eksplisit "spot", "spotting", atau "noda". Jika tidak ada tulisan tersebut, wajib isi qty_spotting dengan 0.
        - Jika seluruh jumlah pada baris bertanda "spot"/"spotting"/"noda", isi qty_reguler dengan 0 dan masukkan jumlahnya ke qty_spotting.
        - Jangan tertukar antara kolom JML (jumlah pcs) dengan kolom HARGA atau TOTAL rupiah.
        Untuk kategori_pelanggan, periksa secara berurutan:
        1. Judul segmen yang tercetak di header tabel di atas kolom nama barang (misalnya tulisan "SPA" atau "VILLA" di bawah baris TGL. KIRIM).
        2. Nama tempat atau jenis item tercetak di nota:
           - SPA: Handuk Tangan, Handuk Mandi, Mitt, Yukata/Kimono, Creadle, Batmatt/Keset S, Draping, Bandan, Oshigin/Oshigiri/Sapu Tangan, Sarung Sofa.
           - VILLA: Bed Runner, Bed Cover, Blanket, Duve, Inner, Pillow Protector, Pillow Case Kecil/S, Pool Towel, Bath Mat, Cover Sofa, Kelambu, Korden.
        3. Jika tetap tidak yakin, isi null (jangan memaksa default ke VILLA).

        Gunakan struktur JSON berikut:
        {
          "nama_pelanggan": "nama Villa atau SPA atau pelanggan (atau null jika tidak terbaca)",
          "kategori_pelanggan": "VILLA, SPA, atau null jika tidak terbaca/tidak yakin",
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

        # Tahap 2: Ekstraksi OCR (Gemini Vision + Fallback Offline RapidOCR)
        engine_dipakai = "gemini-vision"
        gen_ocr = _start_obs(
            root_span,
            name="2-gemini-vision-ocr",
            as_type="generation",
            input=prompt.strip(),
        )
        try:
            raw_text, model_terpakai, usage_dict = panggil_gemini_ocr(prompt, image_part)
            hasil_ocr = _parse_json_response(raw_text)
            _end_obs(
                gen_ocr,
                model=model_terpakai,
                output=raw_text,
                usage_details=usage_dict or None,
            )
        except Exception as err_gemini:
            print(f"[SCAN-NOTA GEMINI ERROR] {err_gemini}")
            _end_obs(gen_ocr, level="WARNING", status_message=str(err_gemini))
            engine_dipakai = "local-ocr-fallback"
            span_fallback = _start_obs(root_span, name="2b-local-ocr-fallback", as_type="span")
            try:
                hasil_ocr = ekstrak_dengan_local_ocr(image_bytes)
                _end_obs(span_fallback, output=hasil_ocr)
            except Exception:
                _end_obs(span_fallback)
                raise

        # Tahap 3: Deteksi Segmen, Klasifikasi Layanan & Hitung Tarif
        span_svm = _start_obs(root_span, name="3-linear-svm-klasifikasi", as_type="span")
        try:
            nama_resmi_pelanggan, segmen_awal, tingkat_keyakinan = deteksi_pelanggan(
                hasil_ocr.get("nama_pelanggan"),
                hasil_ocr.get("kategori_pelanggan")
            )
            items_ocr_raw = hasil_ocr.get("items") or []
            segmen_tarif, yakin_dari_item, skor_spa, skor_villa = tentukan_segmen_final(
                segmen_awal, tingkat_keyakinan, items_ocr_raw
            )
            kategori_db = konversi_kategori_db(segmen_tarif)

            tgl_terima = hasil_ocr.get("tgl_terima")
            tgl_kirim = hasil_ocr.get("tgl_kirim")
            if tgl_terima and tgl_kirim and tgl_kirim < tgl_terima:
                tgl_kirim = None

            indeks_per_segmen = {
                seg: _bangun_indeks_tarif(tarif_dict)
                for seg, tarif_dict in master_tarif["tarif"].items()
            }
            items_terproses = []
            total_item = 0
            total_keseluruhan = 0

            for item in items_ocr_raw:
                teks_asli = str(item.get("teks_asli") or "").strip()
                if not teks_asli:
                    continue

                qty_reguler = max(0, int(item.get("qty_reguler") or 0))
                qty_spotting = max(0, int(item.get("qty_spotting") or 0))
                if (qty_reguler + qty_spotting) <= 0:
                    continue

                nama_barang_resmi, info_harga, _ = klasifikasi_item_dengan_tarif(
                    teks_asli,
                    segmen_tarif,
                    indeks_per_segmen,
                )
                harga_normal = info_harga["harga_normal"]
                # Tampilkan harga_spotting hanya jika memang ada jumlah_spotting > 0
                harga_spotting = info_harga["harga_spotting"] if qty_spotting > 0 else 0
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

            final_response = {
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

            _end_obs(
                span_svm,
                output={
                    "ocr_engine": engine_dipakai,
                    "segmen_awal": segmen_awal,
                    "keyakinan_pelanggan": tingkat_keyakinan,
                    "skor_spa": skor_spa,
                    "skor_villa": skor_villa,
                    "yakin_dari_item": yakin_dari_item,
                    "segmen": segmen_tarif,
                    "kategori_db": kategori_db,
                    "jumlah_item": len(items_terproses)
                },
            )
        except Exception:
            _end_obs(span_svm)
            raise

        if root_span:
            try:
                root_span.update(output=final_response)
            except Exception:
                pass

        return final_response

    except Exception as e:
        err_str = str(e)
        if root_span:
            try:
                root_span.update(level="ERROR", status_message=err_str, output={"error": err_str})
            except Exception:
                pass
        raise HTTPException(
            status_code=400,
            detail=f"Gagal memproses gambar nota: {err_str}"
        )
    finally:
        _end_obs(root_span)
        if langfuse_client:
            try:
                langfuse_client.flush()
            except Exception:
                pass


class GenerateInsightRequest(BaseModel):
    period: Optional[str] = "3 bulan ke depan"
    raw_data: Optional[str] = None
    transaction_summary: Optional[Any] = None
    ds_notes: Optional[str] = None


INSIGHT_3M_PATH = os.path.join(BASE_DIR, "data", "business_insights_3m.json")


def _muat_proyeksi_bisnis_ds() -> Optional[dict]:
    """Muat proyeksi 3 skenario Data Science dari data/business_insights_3m.json jika tersedia."""
    if not os.path.exists(INSIGHT_3M_PATH):
        return None
    try:
        with open(INSIGHT_3M_PATH, "r", encoding="utf-8") as f:
            data = json.load(f)
        return data if isinstance(data, dict) else None
    except Exception:
        return None


def _format_juta_idr(nilai: float | int) -> str:
    """Format nominal Rupiah menjadi ringkas dalam jutaan (contoh: Rp62,35 juta)."""
    formatted = f"{float(nilai) / 1_000_000:,.2f}"
    return f"Rp{formatted.replace(',', '_').replace('.', ',').replace('_', '.')} juta"


def _ekstrak_ringkasan_skenario_ds(ds_data: Optional[dict]) -> Optional[dict]:
    """Ambil metrik utama proyeksi 3 skenario, seasonal lift, dan Silhouette Score dari data DS."""
    if not ds_data:
        return None
    skenario_map = {}
    for row in ds_data.get("ringkasan_skenario") or []:
        if not isinstance(row, dict):
            continue
        nama = str(row.get("Skenario") or "")
        for kode in ("S1", "S2", "S3"):
            if nama.startswith(kode):
                skenario_map[kode] = row
                break

    if not {"S1", "S2", "S3"}.issubset(skenario_map.keys()):
        return None

    return {
        "periode_historis": ds_data.get("periode_historis"),
        "periode_proyeksi": ds_data.get("periode_proyeksi"),
        "silhouette_score_k4": float(ds_data.get("silhouette_score_k4", 0.6247)),
        "ses_mape_aqua_perla_pct": ds_data.get("ses_mape_aqua_perla_pct"),
        "seasonal_lift_pct": float(ds_data.get("seasonal_lift_des_feb_pct", 10.68)),
        "s1": skenario_map["S1"],
        "s2": skenario_map["S2"],
        "s3": skenario_map["S3"],
    }


def _bangun_fallback_insight_ds(
    period_bersih: str,
    err_detail: str,
    ds_data: Optional[dict] = None,
) -> dict:
    """Bangun respons fallback HTTP 200 berbasis temuan Data Science & business_insights_3m.json saat Gemini timeout/503."""
    metrik = _ekstrak_ringkasan_skenario_ds(ds_data)
    if metrik:
        s1_rev = _format_juta_idr(metrik["s1"]["Total_Proyeksi_Pendapatan"])
        s2_rev = _format_juta_idr(metrik["s2"]["Total_Proyeksi_Pendapatan"])
        s2_upsell = _format_juta_idr(metrik["s2"]["Potensi_Dgn_Upsell_Spotting"])
        s3_rev = _format_juta_idr(metrik["s3"]["Total_Proyeksi_Pendapatan"])
        s3_upsell = _format_juta_idr(metrik["s3"]["Potensi_Dgn_Upsell_Spotting"])
        lift_str = f"{metrik['seasonal_lift_pct']:.2f}".replace(".", ",")
        sil_str = f"{metrik['silhouette_score_k4']:.4f}".replace(".", ",")
        periode_proj = metrik.get("periode_proyeksi") or "2026-12 s.d. 2027-02"

        ringkasan = (
            f"Operasional Bali Puspa Laundry bertumpu pada mitra B2B segmen Villa dan SPA (clustering K=4 dengan Silhouette Score {sil_str}) "
            f"dengan rata-rata SLA pengerjaan 2 hari dan dorongan musiman Nataru (Desember–Februari) sebesar +{lift_str}%. "
            f"Proyeksi 3 bulan ({periode_proj}) menunjukkan kesenjangan besar antara skenario S1 Status Quo tanpa intervensi ({s1_rev}, {metrik['s1']['Total_Estimasi_Nota']} nota) "
            f"dibanding S2 Realistis Win-Back Villa ({s2_rev}, atau {s2_upsell} dengan upsell Spotting) dan S3 Optimistis ({s3_rev}, atau {s3_upsell} dengan upsell Spotting)."
        )
        tren = [
            f"Segmentasi mitra B2B (Villa & SPA) tervalidasi dengan Silhouette Score {sil_str}; tanpa retensi aktif, pendapatan 3 bulan berisiko tertahan di S1 Status Quo ({s1_rev}).",
            f"Momentum musiman Nataru (Desember–Februari) menaikkan omzet rata-rata +{lift_str}% dibanding bulan normal dan menjadi pengungkit utama menuju S2 ({s2_rev}) hingga S3 ({s3_rev}).",
            f"Layanan Spotting (6,71% volume item, 12,64% total omzet) meningkatkan proyeksi S2 Realistis dari {s2_rev} menjadi {s2_upsell} ({metrik['s2']['Total_Estimasi_Nota']} nota).",
        ]
        strategi = [
            {
                "fokus": f"Win-Back & Retensi Mitra B2B Villa (Target S2: {s2_rev})",
                "rekomendasi": (
                    "Aktifkan kembali mitra Villa prioritas secara bertahap (4 mitra di Desember, 6 mitra di Januari, 8 mitra di Februari) "
                    "dengan jaminan SLA ketat 2 hari serta monitoring churn mingguan agar tidak terjebak di S1 Status Quo."
                ),
                "dampak_yang_diharapkan": f"Mengangkat proyeksi omzet 3 bulan dari {s1_rev} (S1) menuju {s2_rev} (S2, {metrik['s2']['Total_Estimasi_Nota']} nota).",
            },
            {
                "fokus": f"Upselling Layanan Spotting (Potensi S2: {s2_upsell})",
                "rekomendasi": (
                    "Terapkan inspeksi noda proaktif saat pick-up linen Villa dan SPA serta tawarkan paket bundling Reguler + Spotting "
                    "untuk item linen berisiko noda tinggi."
                ),
                "dampak_yang_diharapkan": f"Menambah nilai omzet S2 menjadi {s2_upsell} dan mempertahankan kontribusi Spotting di atas 12,64% total omzet.",
            },
            {
                "fokus": f"Akselerasi Musiman Nataru +{lift_str}% (Target S3: {s3_rev})",
                "rekomendasi": (
                    "Siapkan kapasitas shift cuci-pengeringan dan stok chemical spotting menghadapi puncak Desember–Februari "
                    "serta dorong reaktivasi penuh hingga 16 mitra aktif."
                ),
                "dampak_yang_diharapkan": f"Membuka peluang pencapaian skenario optimistis S3 sebesar {s3_rev} ({s3_upsell} dengan upsell Spotting).",
            },
        ]
        risiko = (
            "Catatan: Rekomendasi ini dihasilkan secara otomatis dari baseline analisis Data Science (business_insights_3m.json) "
            f"karena API Gemini sedang mengalami timeout atau gangguan sementara ({err_detail}). "
            f"Risiko utama yang perlu dimitigasi adalah kegagalan win-back mitra Villa yang dapat menjatuhkan omzet dari S2 ({s2_rev}) ke S1 Status Quo ({s1_rev}) akibat keterlambatan SLA 2 hari."
        )
    else:
        ringkasan = (
            "Operasional Bali Puspa Laundry bertumpu pada mitra B2B segmen Villa dan SPA "
            "dengan rata-rata SLA pengerjaan 2 hari. Momentum musiman akhir tahun/Nataru "
            "(Desember–Februari) mendorong kenaikan omzet rata-rata +10,68% dibanding bulan normal, "
            "sementara layanan Spotting (6,71% volume item) berkontribusi signifikan sebesar 12,64% terhadap total omzet."
        )
        tren = [
            "Pelanggan utama berasal dari mitra B2B (Villa dan SPA) yang sangat bergantung pada konsistensi SLA pengerjaan 2 hari.",
            "Periode musiman Nataru (Desember–Februari) secara historis menaikkan omzet rata-rata +10,68% dibanding bulan normal.",
            "Layanan Spotting memiliki nilai margin tinggi: hanya 6,71% dari total volume item namun menyumbang 12,64% dari total omzet.",
        ]
        strategi = [
            {
                "fokus": "Retensi & Pencegahan Churn Mitra B2B (Villa & SPA)",
                "rekomendasi": (
                    "Prioritaskan pemantauan mitra B2B yang frekuensi ordernya mulai menurun, berikan jaminan SLA "
                    "ketat 2 hari, serta tawarkan skema kontrak/paket berkala pasca-Nataru agar mitra kembali aktif mengirim cucian."
                ),
                "dampak_yang_diharapkan": "Menjaga retensi mitra B2B inti dan menekan potensi churn pada segmen Villa dan SPA.",
            },
            {
                "fokus": "Upselling Layanan Spotting Bernilai Tinggi",
                "rekomendasi": (
                    "Terapkan inspeksi noda proaktif saat pick-up linen Villa/SPA dan tawarkan paket bundling Reguler + Spotting "
                    "untuk item berisiko noda tinggi seperti handuk, sprei, dan linen spa."
                ),
                "dampak_yang_diharapkan": "Meningkatkan porsi volume Spotting di atas 6,71% dan memperbesar kontribusi omzet melampaui 12,64%.",
            },
            {
                "fokus": "Kesiapan Kapasitas Menghadapi Lonjakan Nataru (+10,68%)",
                "rekomendasi": (
                    "Atur penjadwalan shift cuci dan pengeringan serta pastikan ketersediaan stok chemical spotting "
                    "selama periode Desember–Februari agar SLA 2 hari tetap terjaga."
                ),
                "dampak_yang_diharapkan": "Menyerap kenaikan omzet musiman +10,68% tanpa mengorbankan ketepatan waktu pengiriman.",
            },
        ]
        risiko = (
            "Catatan: Rekomendasi ini dihasilkan secara otomatis dari baseline analisis Data Science tim "
            f"karena API Gemini sedang mengalami timeout atau gangguan sementara ({err_detail}). "
            "Risiko utama yang perlu diantisipasi adalah keterlambatan SLA 2 hari saat puncak Nataru yang dapat memicu churn mitra B2B."
        )

    return {
        "status": "success",
        "period": period_bersih,
        "ringkasan_performa": ringkasan,
        "analisis_tren": tren,
        "strategi_3_bulan": strategi,
        "catatan_risiko": risiko,
    }


def _parse_json_response(raw_text: str) -> dict:
    """Bersihkan wrapper markdown bila ada dan parse JSON hasil Gemini."""
    cleaned = (raw_text or "").strip()
    if cleaned.startswith("```"):
        cleaned = cleaned.strip("`").replace("json", "", 1).strip()
    parsed = json.loads(cleaned)
    if not isinstance(parsed, dict):
        raise ValueError("Respons JSON dari Gemini harus berupa objek JSON.")
    return parsed


def _format_rupiah(nilai: float | int) -> str:
    return f"Rp{float(nilai):,.0f}".replace(",", ".")


def _build_database_fallback(period: str, summary: Any) -> dict:
    data = summary if isinstance(summary, dict) else {}
    transaction_data = data.get("transactions") or {}
    partner_data = data.get("partners") or {}
    service_data = data.get("services") or {}
    data_period = data.get("data_period") or {}
    total_nota = int(transaction_data.get("count") or 0)
    total_omzet = float(transaction_data.get("revenue_idr") or 0)
    total_mitra = int(partner_data.get("active_count") or 0)
    monthly = transaction_data.get("monthly") or []
    top_items = data.get("top_items") or []
    period_label = (
        f"{data_period.get('start', '?')} s.d. {data_period.get('end', '?')}"
    )

    ringkasan = (
        f"Pada periode data {period_label}, database mencatat {total_nota} nota "
        f"dengan omzet {_format_rupiah(total_omzet)} dari {total_mitra} mitra aktif."
    )
    tren = [
        f"Rata-rata nilai transaksi tercatat sebesar "
        f"{_format_rupiah(transaction_data.get('average_order_value_idr') or 0)}."
    ]
    if len(monthly) >= 2:
        previous, latest = monthly[-2], monthly[-1]
        tren.append(
            f"Omzet bulan {latest.get('month')} adalah "
            f"{_format_rupiah(latest.get('revenue_idr') or 0)}, dibanding "
            f"{_format_rupiah(previous.get('revenue_idr') or 0)} pada "
            f"{previous.get('month')}."
        )
    else:
        tren.append(
            "Data yang tersedia belum cukup untuk membandingkan tren antarbulan."
        )

    spotting_share = float(
        service_data.get("spotting_volume_share_percent") or 0
    )
    if spotting_share:
        tren.append(
            f"Volume layanan Spotting tercatat {spotting_share:.1f}% dari "
            "total item pada periode data."
        )

    top_item_names = [
        str(item.get("name"))
        for item in top_items[:3]
        if isinstance(item, dict) and item.get("name")
    ]
    strategi = [
        {
            "fokus": "Evaluasi tren transaksi aktual",
            "rekomendasi": (
                "Tinjau perubahan jumlah nota dan omzet bulanan pada ringkasan "
                "database sebelum menetapkan target periode berikutnya."
            ),
            "dampak_yang_diharapkan": (
                "Target bisnis ditetapkan berdasarkan transaksi yang benar-benar tercatat."
            ),
        },
        {
            "fokus": "Ketersediaan item dengan volume tertinggi",
            "rekomendasi": (
                f"Pantau kebutuhan item teratas: {', '.join(top_item_names)}."
                if top_item_names
                else "Lengkapi pencatatan detail item untuk mengetahui kebutuhan utama."
            ),
            "dampak_yang_diharapkan": (
                "Ketersediaan operasional selaras dengan volume item pada data aktual."
            ),
        },
    ]
    risiko = (
        f"Ringkasan ini berdasarkan transaksi database periode {period_label}; "
        "hasilnya merupakan dasar rekomendasi, bukan jaminan proyeksi."
    )

    return {
        "status": "success",
        "period": period,
        "ringkasan_performa": ringkasan,
        "analisis_tren": tren,
        "strategi_3_bulan": strategi,
        "catatan_risiko": risiko,
    }


@app.post("/api/v1/generate-insight")
async def generate_insight(payload: Optional[GenerateInsightRequest] = Body(default=None)):
    req = payload or GenerateInsightRequest()
    period_bersih = (req.period or "").strip() or "3 bulan ke depan"
    raw_data_bersih = (req.raw_data or "").strip()
    ds_notes_bersih = (req.ds_notes or "").strip()
    summary_kosong = (
        req.transaction_summary is None
        or req.transaction_summary == {}
        or req.transaction_summary == []
        or (isinstance(req.transaction_summary, str) and not req.transaction_summary.strip())
    )

    if not raw_data_bersih and summary_kosong and not ds_notes_bersih:
        raise HTTPException(
            status_code=400,
            detail="Data analisis kosong. Harap kirimkan minimal salah satu dari raw_data, transaction_summary, atau ds_notes.",
        )

    root_span = _start_obs(
        langfuse_client,
        name="generate-insight-pipeline",
        as_type="span",
        input={
            "period": period_bersih,
            "has_raw_data": bool(raw_data_bersih),
            "has_transaction_summary": not summary_kosong,
            "has_ds_notes": bool(ds_notes_bersih),
        },
    )

    try:
        bagian_konteks = [
            f"Periode target rekomendasi: {period_bersih}",
            "Gunakan hanya ringkasan transaksi aktual berikut sebagai sumber fakta:",
        ]
        if not summary_kosong:
            summary_teks = (
                req.transaction_summary
                if isinstance(req.transaction_summary, str)
                else json.dumps(req.transaction_summary, ensure_ascii=False, indent=2)
            )
            bagian_konteks.append(f"Ringkasan Transaksi:\n{summary_teks}")
        if raw_data_bersih:
            bagian_konteks.append(f"Data Mentah:\n{raw_data_bersih}")
        if ds_notes_bersih:
            bagian_konteks.append(f"Catatan Data Science:\n{ds_notes_bersih}")

        konteks_gabungan = "\n\n".join(bagian_konteks)
        prompt = f"""
Kamu adalah konsultan bisnis UMKM profesional untuk Bali Puspa Laundry.
Susun rekomendasi bisnis berdasarkan angka aktual dalam konteks berikut untuk periode target '{period_bersih}'.
Jangan menambahkan angka, tren, SLA, segmen, atau fakta yang tidak ada pada konteks.
Bedakan fakta historis dari saran atau proyeksi. Jika data tidak cukup untuk menyimpulkan tren, nyatakan keterbatasannya.

        {konteks_gabungan}

        Kembalikan HANYA objek JSON valid dengan struktur persis seperti berikut (semua teks dalam bahasa Indonesia yang profesional dan ringkas):
        {{
          "status": "success",
          "period": "{period_bersih}",
          "ringkasan_performa": "ringkasan kondisi performa bisnis berdasarkan data",
          "analisis_tren": [
            "temuan tren utama 1",
            "temuan tren utama 2"
          ],
          "strategi_3_bulan": [
            {{
              "fokus": "area fokus strategi (misal: Layanan Spotting / Retensi Villa / Efisiensi Operasional)",
              "rekomendasi": "langkah aksi spesifik yang dapat diterapkan UMKM",
              "dampak_yang_diharapkan": "target dampak bisnis yang terukur"
            }}
          ],
          "catatan_risiko": "risiko operasional atau bisnis yang perlu diantisipasi beserta mitigasinya"
        }}
        """

        gen_insight = _start_obs(
            root_span,
            name="1-gemini-generate-insight",
            as_type="generation",
            input=prompt.strip(),
        )
        try:
            raw_text, model_terpakai, usage_dict = _panggil_gemini_json(
                prompt,
                temperature=0.3,
                timeout=30,
                max_transient_retries=2,
            )
            hasil_insight = _parse_json_response(raw_text)
            _end_obs(
                gen_insight,
                model=model_terpakai,
                output=raw_text,
                usage_details=usage_dict or None,
            )

            tren_raw = hasil_insight.get("analisis_tren")
            if isinstance(tren_raw, list):
                analisis_tren = [str(item) for item in tren_raw if str(item).strip()]
            elif tren_raw:
                analisis_tren = [str(tren_raw)]
            else:
                analisis_tren = []

            strategi_raw = hasil_insight.get("strategi_3_bulan")
            strategi_terstruktur = []
            if isinstance(strategi_raw, list):
                for item in strategi_raw:
                    if isinstance(item, dict):
                        strategi_terstruktur.append({
                            "fokus": str(item.get("fokus") or ""),
                            "rekomendasi": str(item.get("rekomendasi") or ""),
                            "dampak_yang_diharapkan": str(item.get("dampak_yang_diharapkan") or ""),
                        })

            final_insight = {
                "status": "success",
                "period": str(hasil_insight.get("period") or period_bersih),
                "ringkasan_performa": str(hasil_insight.get("ringkasan_performa") or ""),
                "analisis_tren": analisis_tren,
                "strategi_3_bulan": strategi_terstruktur,
                "catatan_risiko": str(hasil_insight.get("catatan_risiko") or ""),
            }
        except Exception as err_gemini:
            if _is_transient_gemini_error(err_gemini):
                _end_obs(gen_insight, level="WARNING", status_message=str(err_gemini))
                span_fallback = _start_obs(
                    root_span, name="1b-database-summary-fallback", as_type="span"
                )
                final_insight = _build_database_fallback(
                    period_bersih, req.transaction_summary
                )
                _end_obs(span_fallback, output=final_insight)
            else:
                _end_obs(gen_insight, level="ERROR", status_message=str(err_gemini))
                raise RuntimeError(f"Gagal memanggil Gemini API untuk insight bisnis: {err_gemini}")

        if root_span:
            try:
                root_span.update(output=final_insight)
            except Exception:
                pass

        return final_insight

    except HTTPException:
        raise
    except Exception as e:
        err_str = str(e)
        if root_span:
            try:
                root_span.update(level="ERROR", status_message=err_str, output={"error": err_str})
            except Exception:
                pass
        raise HTTPException(
            status_code=503,
            detail=err_str,
        )
    finally:
        _end_obs(root_span)
        if langfuse_client:
            try:
                langfuse_client.flush()
            except Exception:
                pass