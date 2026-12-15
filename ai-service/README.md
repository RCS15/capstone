# Bali Puspa Laundry — AI Service

Microservice kecerdasan buatan berbasis **FastAPI** untuk mendigitalisasi nota transaksi tulisan tangan dan cetak di **Bali Puspa Laundry** menjadi data terstruktur siap simpan ke database, lengkap dengan pemetaan layanan resmi, perhitungan tarif otomatis, mekanisme *fallback* offline, dan *AI observability* berbasis **Langfuse (OpenTelemetry)**.

---

## 1. Latar Belakang Permasalahan

Operasional pencatatan nota di **Bali Puspa Laundry** (melayani pelanggan segmen **VILLA** dan **SPA**) masih menghadapi beberapa kendala utama pada pencatatan manual:

1. **Pemisahan Kolom Reguler dan Spotting**: Setiap item cucian memiliki dua jenis layanan dengan tarif berbeda, yaitu **Reguler (Normal)** dan **Spotting (penanganan noda)**. Penginputan manual berisiko tertukar antara jumlah reguler dan jumlah spotting.
2. **Variasi Penulisan Kasir & Singkatan**: Penulisan nama barang di nota kerap menggunakan singkatan, bahasa campuran, atau *typo* (misalnya `BT` untuk `BATH TOWEL`, `BP KING` untuk `BAD PAD KING`, `KESET` untuk `BATH MAT`, atau `KIMONO` untuk `YUKATA / KIMONO` di segmen SPA).
3. **Risiko Salah Hitung & Beban Administrasi**: Terdapat **40 aturan tarif** yang berbeda antara segmen `VILLA` (21 item) dan `SPA` (19 item). Pencocokan tarif dan penjumlahan total secara manual memakan waktu dan rentan *human error*.

**Solusi AI Service**:
Menggabungkan kemampuan ekstraksi visual **Gemini Vision** (dengan cadangan otomatis **RapidOCR** saat koneksi/API bermasalah) untuk membaca foto nota secara instan, lalu memetakan teks item ke nama layanan resmi menggunakan model **TF-IDF + Linear SVM** serta menghitung total harga berdasarkan kamus tarif terstandarisasi (`master_tarif.json`).

---

## 2. Arsitektur Sistem & Alur Pipeline

Microservice ini menerapkan arsitektur **Dual-Engine OCR + Custom Classification** yang ringan, modular, dan dipantau secara *end-to-end* oleh **Langfuse**.

```mermaid
flowchart LR
    A[Client / Backend<br/>Upload Foto Nota] --> B[POST /api/v1/scan-nota]
    B --> C[1. Preprocessing Gambar<br/>EXIF, RGB, Resize, Grayscale, Kontras]
    C --> D{2. Ekstraksi OCR Utama<br/>Gemini Vision API}
    D -- Sukses --> F[JSON Mentah OCR]
    D -- Timeout / 429 / 503 --> E[2b. Fallback Otomatis<br/>RapidOCR Offline]
    E --> F
    F --> G[3. Deteksi Pelanggan &<br/>Klasifikasi Linear SVM]
    G --> H[Lookup Tarif master_tarif.json<br/>& Hitung Total]
    H --> I[JSON Response Terstruktur]
    B -. OpenTelemetry Trace .-> L[(Langfuse Cloud<br/>scan-nota-pipeline)]
```

### Komponen Utama Pipeline (`app/main.py`)
1. **Preprocessing Gambar (`preprocess_image`)**: Menyiapkan foto nota agar lebih tajam dan ringan sebelum dikirim ke VLM.
2. **OCR Dual-Engine**:
   - **Mesin Utama (`panggil_gemini_ocr`)**: Menggunakan `google-generativeai` dengan urutan kandidat model `gemini-2.5-flash`, `gemini-2.5-flash-lite`, `gemini-2.0-flash` (serta penemuan dinamis model `flash` yang mendukung `generateContent`, maksimal 4 kandidat dicoba, `temperature=0.1`, `timeout=20` detik).
   - **Fallback Otomatis (`ekstrak_dengan_local_ocr`)**: Jika seluruh kandidat Gemini gagal (timeout, *rate limit* `429`, atau server sibuk `503`), sistem otomatis beralih ke **RapidOCR** (`rapidocr_onnxruntime`), menyusun ulang baris teks berdasarkan koordinat *bounding box* (`y` dengan toleransi `18` px lalu urut `x`), mendeteksi pelanggan, tanggal, serta angka kuantitas (`1–500`).
3. **Deteksi Pelanggan & Klasifikasi Item**:
   - **Deteksi Pelanggan (`deteksi_pelanggan`)**: Mencocokkan nama pelanggan hasil OCR ke daftar 16 Villa/SPA resmi melalui *exact match*, *substring match*, dan *fuzzy matching* (`difflib.get_close_matches` dengan `cutoff=0.7`), lalu memetakan kategori database (`harian`, `villa`, `lainnya` untuk SPA) via `konversi_kategori_db`.
   - **Klasifikasi Layanan (`model_klasifikasi.pkl`)**: Pipeline `FeatureUnion` TF-IDF + `LinearSVC` memprediksi nama barang resmi dari input berformat `"SEGMEN | TEKS_ASLI"`, kemudian menghitung `harga_normal`, `harga_spotting`, dan `total_harga_barang` dari `master_tarif.json`.
4. **AI Observability (`Langfuse` OpenTelemetry)**:
   - Setiap pemanggilan `/api/v1/scan-nota` mencatat trace `scan-nota-pipeline` dengan *child observations*:
     - `1-preprocess-image` (`SPAN`): ukuran *bytes* gambar terkompresi.
     - `2-gemini-vision-ocr` (`GENERATION`): prompt, model yang dipakai, output mentah, `usage_details` token (`input`, `output`, `total`), atau status `WARNING` beserta pesan error jika gagal.
     - `2b-local-ocr-fallback` (`SPAN`): aktif hanya saat fallback RapidOCR berjalan.
     - `3-linear-svm-klasifikasi` (`SPAN`): `ocr_engine`, segmen tarif, dan jumlah item terproses.
   - Trace di-`flush()` pada blok `finally` sehingga proses observasi tidak memblokir pipeline bila kredensial Langfuse belum diisi.

---

## 3. Sumber Dataset, API, dan Library

| Komponen | Sumber / Nama | Keterangan Penggunaan |
| :--- | :--- | :--- |
| **Dataset Transaksi** | `data/transaksi_nota.csv` | **1.500** transaksi nota bersih Bali Puspa Laundry (`995` nota segmen `VILLA`, `505` nota segmen `SPA`) yang mencakup **16 pelanggan resmi** (`8` Villa, `8` SPA). |
| **Dataset Detail Item** | `data/detail_barang.csv` | **5.195** baris item transaksi bersih berisi nama barang, jumlah reguler, harga normal, jumlah spotting, harga spotting, dan total harga barang. |
| **Kamus Tarif Resmi** | `models/master_tarif.json` | Dihasilkan oleh `notebooks/ekstrak_kamus.py`; berisi **16 pelanggan** dan **40 pasangan kategori–tarif** (`21` item `VILLA`, `19` item `SPA`; `39` nama barang unik). |
| **LLM / Vision API** | Google Gemini API (`google-generativeai`) | Ekstraksi OCR terstruktur dari gambar nota (`gemini-2.5-flash`, `gemini-2.5-flash-lite`, `gemini-2.0-flash`). |
| **Offline OCR Engine** | `rapidocr-onnxruntime` | Mesin OCR lokal berbasis ONNX Runtime sebagai cadangan otomatis saat Gemini tidak tersedia. |
| **Machine Learning** | `scikit-learn`, `joblib`, `pandas`, `numpy` | Pelatihan dan inferensi pipeline TF-IDF (`FeatureUnion`) + `LinearSVC` (`models/model_klasifikasi.pkl`). |
| **Web Framework & Server** | `fastapi`, `uvicorn[standard]`, `python-multipart` | Penyedia REST API asinkron, validasi upload file `multipart/form-data`, dan dokumentasi Swagger UI. |
| **Image Processing** | `pillow` | *EXIF transpose*, konversi RGB/grayscale, *resizing*, peningkatan kontras, dan kompresi JPEG. |
| **Observability & Env** | `langfuse>=5.3.0,<6.0.0`, `python-dotenv` | Pelacakan trace, generasi LLM, token usage, dan fallback melalui OpenTelemetry ke Langfuse Cloud, serta pembacaan variabel `.env`. |

---

## 4. Tahapan Preprocessing Data

### A. Preprocessing Gambar (Sebelum OCR)
Pada `preprocess_image()` di `app/main.py` (untuk input Gemini Vision):
1. **Koreksi Orientasi EXIF**: Menjalankan `ImageOps.exif_transpose()` agar foto nota dari kamera ponsel tidak terbalik/miring.
2. **Standardisasi Mode Warna**: Mengonversi gambar ke mode `RGB`.
3. **Penurunan Resolusi (*Thumbnail*)**: Memperkecil sisi maksimum gambar menjadi `900 × 900` piksel agar ukuran payload ringan dan latensi OCR lebih cepat.
4. **Grayscale & Peningkatan Kontras**: Mengubah ke skala abu-abu (`ImageOps.grayscale`) lalu menaikkan kontras `1.5×` (`ImageEnhance.Contrast(img).enhance(1.5)`) untuk memperjelas tulisan tangan di atas kertas nota.
5. **Kompresi JPEG**: Menyimpan hasil ke buffer memori dalam format `JPEG` (`quality=80`, `optimize=True`).

*(Catatan: Untuk jalur fallback `ekstrak_dengan_local_ocr()`, gambar di-transpose EXIF, dikonversi ke `RGB`, dan di-resize maksimum `1200 × 1200` piksel sebelum diproses oleh `RapidOCR`.)*

### B. Preprocessing Teks (Sebelum Klasifikasi Model)
1. **Penggabungan Konteks Segmen (`KATEGORI | NAMA_BARANG`)**: Baik saat pelatihan (`notebooks/train_model.py`) maupun inferensi (`app/main.py`), nama barang selalu digabungkan dengan segmen pelanggannya (`VILLA` atau `SPA`) menjadi format `"SEGMEN | TEKS_BARANG"` (contoh: `"VILLA | BATH TOWEL"`). Ini mencegah tertukarnya layanan yang bernama mirip antar segmen.
2. **Normalisasi Huruf & Spasi**: Seluruh teks diubah menjadi huruf kapital dan dibersihkan spasi pinggirnya (`.upper().strip()`).
3. **Ekstraksi Fitur TF-IDF Hibrida (`FeatureUnion`)**:
   - **Word N-gram**: `TfidfVectorizer(ngram_range=(1, 2))` untuk menangkap kata utuh dan frasa dua kata (seperti `BED PAD`, `BATH TOWEL`).
   - **Character N-gram**: `TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5))` untuk memecah kata menjadi potongan 3–5 huruf di dalam batas kata sehingga model tetap tangguh terhadap *typo* dan singkatan kasir (seperti `BATHMATT` vs `BATH MAT`, `DUVE` vs `DUVET`).

---

## 5. Pelatihan, Evaluasi, dan Perbandingan Model

Proses pelatihan dan evaluasi model didefinisikan dalam `notebooks/train_model.py` dengan langkah-langkah berikut:

### A. Pemeriksaan Distribusi Kelas & Augmentasi Data
- **Data Asli**: `5.195` baris dari penggabungan `detail_barang.csv` dan `transaksi_nota.csv` mencakup **39 kelas nama barang unik**, dengan jumlah sampel per kelas berkisar antara **79 hingga 244** baris.
- **Augmentasi Variasi Teks Nota**: Untuk mengatasi variasi penulisan kasir yang jarang muncul di data historis bersih, disusun daftar `variasi_nota` berisi singkatan, padanan bahasa Indonesia–Inggris, dan *typo* umum pada segmen `VILLA` dan `SPA` (masing-masing variasi direplikasi `4×`), menghasilkan **500 baris data augmentasi tambahan**.
- **Dataset Gabungan & Keseimbangan Pembagian**: Total data menjadi **5.695 baris** dengan rentang distribusi **91 hingga 276** sampel per kelas (terbanyak: `FACE TOWEL` sebanyak `276` baris; tersedikit: `PILLOW CASES / SARUNG BANTAL S` sebanyak `91` baris).
- **Stratified Split**: Data dibagi menjadi **80% data latih (`4.556` baris)** dan **20% data uji (`1.139` baris)** menggunakan `train_test_split(..., test_size=0.2, random_state=42, stratify=y)` agar proporsi seluruh 39 kelas tetap terjaga seimbang pada set latih dan set uji.

### B. Perbandingan Performa Model (`train_model.py`)
Kedua kandidat model dilatih menggunakan *feature extractor* yang sama (`FeatureUnion` Word TF-IDF `(1, 2)` + Char-wb TF-IDF `(3, 5)`) dan dievaluasi pada `1.139` data uji:

| Model Klasifikasi | Konfigurasi Utama | Jumlah Data Uji | Accuracy | Weighted F1-Score |
| :--- | :--- | :---: | :---: | :---: |
| **Multinomial Naive Bayes** | `MultinomialNB()` + `FeatureUnion(word 1-2, char_wb 3-5)` | 1.139 | 96.93% | 0.9643 |
| **Linear SVM (Terpilih)** | `LinearSVC(random_state=42)` + `FeatureUnion(word 1-2, char_wb 3-5)` | 1.139 | **100.00%** | **1.0000** |

### C. Alasan Pemilihan `Linear SVM`
1. **Performa Tertinggi pada Data Uji**: `LinearSVC` mencapai **Accuracy 100.00%** dan **Weighted F1-Score 1.0000**, mengungguli `MultinomialNB` (`96.93%` / `0.9643`) pada teks pendek bernuansa singkatan dan *typo*.
2. **Optimal untuk Fitur TF-IDF Berdimensi Tinggi**: Gabungan *word n-gram* dan *character n-gram* menghasilkan matriks fitur *sparse* berdimensi tinggi; *hyperplane* margin maksimum pada `LinearSVC` lebih presisi memisahkan kelas yang mirip (misalnya `PILLOW CASE KECIL` vs `PILLOW CASES / SARUNG BANTAL S`, atau `SHEET DOUBLE` vs `SHEET SINGLE`) dibanding asumsi independensi fitur pada Naive Bayes.
3. **Seleksi Otomatis & Inferensi Cepat**: Script pelatihan secara otomatis memilih model dengan `weighted F1-score` terbaik (`model_svm if f1_svm >= f1_nb else model_nb`) dan menyimpannya ke `models/model_klasifikasi.pkl` untuk inferensi milidetik di FastAPI.

---

## 6. Dokumentasi REST API & Penanganan Error

### Daftar Endpoint

| Method | Path | Deskripsi |
| :--- | :--- | :--- |
| `GET` | `/` | Cek status kesehatan server, informasi arsitektur aktif, dan status observability Langfuse (`langfuse-enabled` / `langfuse-disabled`). |
| `POST` | `/api/v1/scan-nota` | Memindai foto nota laundry (`multipart/form-data`), mengekstrak item & kuantitas, mengklasifikasikan layanan, dan menghitung total tarif. |
| `POST` | `/api/v1/generate-insight` | Menghasilkan ringkasan performa, analisis tren, strategi 3 bulan ke depan, dan catatan risiko UMKM Bali Puspa Laundry dalam JSON terstruktur dari data transaksi/catatan Data Science. |

### Dokumentasi Interaktif
Setelah server berjalan, dokumentasi interaktif OpenAPI tersedia di:
- **Swagger UI**: `http://127.0.0.1:8000/docs`
- **ReDoc**: `http://127.0.0.1:8000/redoc`

### Contoh Request `POST /api/v1/scan-nota`
- **Content-Type**: `multipart/form-data`
- **Field**: `file` (berupa gambar dengan MIME type `image/*`, misalnya `.jpg` atau `.png`)

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/scan-nota" \
  -H "accept: application/json" \
  -F "file=@contoh_nota.jpg;type=image/jpeg"
```

### Struktur JSON Response (`200 OK`)

```json
{
  "status": "success",
  "ocr_engine": "gemini-vision",
  "data": {
    "kategori": "villa",
    "nama_pelanggan": "AQUA PERLA",
    "tgl_terima": "2026-12-11",
    "tgl_kirim": "2026-12-13",
    "total_item": 9,
    "total_keseluruhan": 97000,
    "items": [
      {
        "teks_asli": "Bath Towel",
        "nama_barang": "BATH TOWEL",
        "jumlah_reguler": 5,
        "harga_normal": 4000,
        "jumlah_spotting": 1,
        "harga_spotting": 8000,
        "total_harga_barang": 28000
      }
    ]
  }
}
```

- Nilai `ocr_engine`: `"gemini-vision"` saat Gemini Vision berhasil, atau `"local-ocr-fallback"` saat sistem otomatis beralih ke RapidOCR.
- Nilai `data.kategori`: `"villa"`, `"lainnya"` (untuk segmen `SPA`), atau `"harian"` (jika nama pelanggan tidak terdeteksi).

### Contoh Request `POST /api/v1/generate-insight`
- **Content-Type**: `application/json`
- **Field Opsional** (minimal salah satu dari `raw_data`, `transaction_summary`, atau `ds_notes` wajib diisi):
  - `period` (`string`, opsional, default: `"3 bulan ke depan"`)
  - `raw_data` (`string`, opsional)
  - `transaction_summary` (`object` / `any`, opsional)
  - `ds_notes` (`string`, opsional)

```json
{
  "period": "3 bulan ke depan",
  "transaction_summary": {
    "total_nota": 1500,
    "segmen_utama": {
      "VILLA": 995,
      "SPA": 505
    },
    "sla_rata_rata_hari": 2,
    "kenaikan_omzet_nataru_persen": 10.68,
    "layanan_spotting": {
      "porsi_volume_persen": 6.71,
      "kontribusi_omzet_persen": 12.64
    },
    "top_items": ["FACE TOWEL", "BATH TOWEL", "BAD PAD SINGLE"]
  },
  "raw_data": "Mitra utama berasal dari segmen Villa dan SPA di Bali dengan rata-rata penyelesaian 2 hari.",
  "ds_notes": "Fokuskan retensi mitra B2B untuk mencegah churn pasca-Nataru serta dorong upselling layanan Spotting."
}
```

### Struktur JSON Response `POST /api/v1/generate-insight` (`200 OK`)

```json
{
  "status": "success",
  "period": "3 bulan ke depan",
  "ringkasan_performa": "Kinerja 3 bulan terakhir mencatatkan total pendapatan Rp215.000.000 dari 1.500 nota, didominasi segmen Villa (66,3%) dan SPA (33,7%). Layanan Spotting menjadi pengungkit margin utama meski volumenya lebih kecil dibanding reguler.",
  "analisis_tren": [
    "Segmen Villa di area hotspot turis (Canggu & Seminyak) menunjukkan lonjakan permintaan Spotting pada akhir pekan.",
    "Linen handuk dan pelindung kasur memiliki frekuensi pencucian tertinggi dengan peluang upselling layanan penanganan noda."
  ],
  "strategi_3_bulan": [
    {
      "fokus": "Retensi Mitra B2B & Pencegahan Churn",
      "rekomendasi": "Terapkan program loyalitas prioritas dengan jaminan SLA 2 hari dan monitoring rutin bagi mitra Villa/SPA yang frekuensi kirimnya mulai menurun.",
      "dampak_yang_diharapkan": "Menjaga retensi mitra B2B aktif di atas 90% dan mengaktifkan kembali mitra pasif."
    },
    {
      "fokus": "Upselling Layanan Spotting",
      "rekomendasi": "Lakukan quality check noda saat pick-up khususnya di akhir pekan serta tawarkan paket bundling reguler + spotting untuk item linen prioritas.",
      "dampak_yang_diharapkan": "Meningkatkan kontribusi omzet layanan Spotting di atas 12,64%."
    }
  ],
  "catatan_risiko": "Risiko keterlambatan SLA 2 hari saat lonjakan pesanan akhir pekan atau periode Nataru. Mitigasi: atur shift teknisi spotting dan siapkan stok chemical pembersih noda."
}
```

### Mekanisme Penanganan Error & Fallback

| Kondisi | Kode HTTP | Respons / Perilaku Sistem |
| :--- | :---: | :--- |
| File yang diunggah bukan gambar (`content_type` bukan `image/*`) | `400` | Mengembalikan JSON `{"detail": "Format file tidak valid. Harap unggah foto nota (JPG/PNG)."}`. |
| Payload `/api/v1/generate-insight` kosong (`raw_data`, `transaction_summary`, dan `ds_notes` tidak diisi) | `400` | Mengembalikan JSON `{"detail": "Data analisis kosong. Harap kirimkan minimal salah satu dari raw_data, transaction_summary, atau ds_notes."}`. |
| Gemini Vision gagal / *timeout* / *rate limit* (`429`) / *unavailable* (`503`) pada `/api/v1/scan-nota` | `200` | Retry ringan maks 2× (`time.sleep(2)`) untuk error 503/504/timeout, mencoba kandidat model Flash, lalu mencatat `WARNING` di Langfuse dan otomatis beralih ke `RapidOCR` (`ocr_engine: "local-ocr-fallback"`). |
| Gemini timeout (`504`) / `503` pada `/api/v1/generate-insight` | `200` | Retry ringan maks 2× (`time.sleep(2)`), mencatat `WARNING` di Langfuse, lalu otomatis beralih ke fallback baseline analisis Data Science (`1b-ds-baseline-fallback`) dengan catatan sumber fallback pada `catatan_risiko`. |
| Error non-sementara API Gemini pada `/api/v1/generate-insight` | `503` | Mencatat status `ERROR` pada trace `generate-insight-pipeline` di Langfuse dan mengembalikan HTTP `503` dengan detail error. |
| `tgl_kirim` lebih awal dari `tgl_terima` | `200` | `tgl_kirim` otomatis dinormalisasi menjadi `null` untuk mencegah tanggal tidak valid. |
| Item kosong atau total kuantitas (`qty_reguler + qty_spotting`) <= 0 | `200` | Item dilewati agar tidak mengotori hasil transaksi. |
| Gambar rusak / gagal diproses oleh seluruh pipeline | `400` | Mencatat status `ERROR` pada trace Langfuse dan mengembalikan `{"detail": "Gagal memproses gambar nota: <pesan_error>"}`. |
| Kredensial Langfuse tidak diisi atau jaringan tracing terganggu | `200` | `langfuse_client` menjadi `None` (`langfuse-disabled`) atau error tracing ditangani aman tanpa menggagalkan response endpoint utama. |

---

## 7. Cara Instalasi & Menjalankan Layanan

Pastikan Python sudah terpasang, lalu jalankan perintah berikut dari dalam folder `ai-service/`:

### 1. Buat dan Aktifkan Virtual Environment
**Windows (PowerShell):**
```powershell
cd ai-service
python -m venv venv
.\venv\Scripts\Activate.ps1
```

**macOS / Linux:**
```bash
cd ai-service
python3 -m venv venv
source venv/bin/activate
```

### 2. Instalasi Dependensi
```bash
pip install -r requirements.txt
```

### 3. Konfigurasi Variabel Environment (`.env`)
Salin file template `.env.example` menjadi `.env`, lalu isi kredensial Anda:

```bash
cp .env.example .env
```

Isi file `.env` (jangan pernah membagikan atau menaruh API key asli ke repositori):

```env
GEMINI_API_KEY=isi_dengan_gemini_api_key_anda

# Opsional: aktifkan jika ingin mengirim trace ke Langfuse Cloud
LANGFUSE_SECRET_KEY=isi_dengan_langfuse_secret_key_anda
LANGFUSE_PUBLIC_KEY=isi_dengan_langfuse_public_key_anda
LANGFUSE_HOST=https://us.cloud.langfuse.com
```

> Catatan: Gunakan `https://us.cloud.langfuse.com` untuk project Langfuse region US atau `https://cloud.langfuse.com` untuk region EU. Jika `LANGFUSE_PUBLIC_KEY` dan `LANGFUSE_SECRET_KEY` tidak diisi, API tetap berjalan normal dengan mode `langfuse-disabled`.

### 4. (Opsional) Melihat Ulang Evaluasi & Melatih Model
Jika dataset CSV di `data/` diperbarui, jalankan ulang skrip berikut dari folder `ai-service/`:
```bash
python notebooks/ekstrak_kamus.py
python notebooks/train_model.py
```

### 5. Menjalankan Server FastAPI (Uvicorn)
```bash
uvicorn app.main:app --reload
```

Server akan berjalan di `http://127.0.0.1:8000`. Akses `http://127.0.0.1:8000/` untuk mengecek status layanan atau `http://127.0.0.1:8000/docs` untuk menguji endpoint secara interaktif melalui Swagger UI.
