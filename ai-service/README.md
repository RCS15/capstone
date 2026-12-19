# Bali Puspa Laundry — AI Service

Microservice kecerdasan buatan berbasis **FastAPI** untuk mendigitalisasi nota transaksi tulisan tangan dan cetak di **Bali Puspa Laundry** menjadi data terstruktur siap simpan ke database, menghasilkan *insight* serta strategi bisnis 3 bulan ke depan berbasis data operasional/simulasi, lengkap dengan pemetaan layanan resmi, perhitungan tarif otomatis, mekanisme *fallback* otomatis, dan *AI observability* berbasis **Langfuse (OpenTelemetry)**.

---

## 1. Latar Belakang Permasalahan

Operasional pencatatan nota dan analisis performa di **Bali Puspa Laundry** (melayani pelanggan segmen **VILLA** dan **SPA**) menghadapi beberapa kendala utama:

1. **Pemisahan Kolom Reguler dan Spotting**: Setiap item cucian memiliki dua jenis layanan dengan tarif berbeda, yaitu **Reguler (Normal)** dan **Spotting (penanganan noda)**. Penginputan manual berisiko tertukar antara jumlah reguler dan jumlah spotting.
2. **Variasi Penulisan Kasir & Singkatan**: Penulisan nama barang di nota kerap menggunakan singkatan, bahasa campuran, atau *typo* (misalnya `BT` untuk `BATH TOWEL`, `BP KING` untuk `BAD PAD KING`, `KESET` untuk `BATH MAT`, atau `KIMONO` untuk `YUKATA / KIMONO` di segmen SPA).
3. **Risiko Salah Hitung & Beban Administrasi**: Terdapat **40 aturan tarif** yang berbeda antara segmen `VILLA` (21 item) dan `SPA` (19 item). Pencocokan tarif dan penjumlahan total secara manual memakan waktu dan rentan *human error*.
4. **Kebutuhan Ringkasan & Strategi Bisnis**: Pemilik usaha membutuhkan rekomendasi taktis berbasis pola transaksi dan proyeksi 3 skenario untuk mencegah *churn* mitra B2B serta mendorong *upselling* layanan Spotting (pada data transaksi simulasi tercatat 6,71% volume item dengan kontribusi 12,64% total omzet; angka bersifat ilustratif sebelum memakai data operasional penuh).

**Solusi AI Service**:
Menggabungkan **Gemini Vision** (dengan cadangan otomatis **RapidOCR** saat API/koneksi bermasalah) untuk mengekstrak foto nota secara terstruktur, model **TF-IDF + Linear SVM** untuk memetakan teks item ke nama layanan resmi sesuai `master_tarif.json`, serta endpoint **Generate Insight** yang memadukan Gemini dengan baseline proyeksi Data Science (`data/business_insights_3m.json`).

---

## 2. Arsitektur Sistem & Alur Pipeline

Microservice ini menyediakan dua pipeline utama yang modular dan dipantau secara *end-to-end* oleh **Langfuse (OpenTelemetry)**.

```mermaid
flowchart LR
    A[Client / Next.js<br/>Upload Foto Nota] --> B[POST /api/v1/scan-nota]
    B --> C[1. Preprocessing Gambar<br/>EXIF, RGB, 1600px, Kontras 1.25x]
    C --> D{2. OCR Utama<br/>Gemini Vision API}
    D -- Sukses --> F[JSON Mentah OCR]
    D -- Timeout / 429 / 503 / Error --> E[2b. Fallback Otomatis<br/>RapidOCR Offline]
    E --> F
    F --> G[3. Deteksi Pelanggan &<br/>Klasifikasi Linear SVM]
    G --> H[Lookup Tarif master_tarif.json<br/>& Hitung Total]
    H --> I[JSON Response Terstruktur]
    B -. OpenTelemetry Trace .-> L[(Langfuse Cloud<br/>scan-nota-pipeline)]

    M[Client / Dashboard Analitik] --> N[POST /api/v1/generate-insight]
    N --> O[Muat Konteks DS<br/>business_insights_3m.json]
    O --> P{Gemini JSON Generation}
    P -- Sukses --> R[JSON Insight & Strategi]
    P -- Error Transient 503/504/Timeout --> Q[1b. Fallback Baseline DS]
    Q --> R
    N -. OpenTelemetry Trace .-> L2[(Langfuse Cloud<br/>generate-insight-pipeline)]
```

### Komponen Utama Pipeline (`app/main.py`)

1. **Preprocessing Gambar (`preprocess_image`)**:
   Menjaga warna asli **RGB** (tanpa konversi grayscale) agar tinta pena biru/hitam di nota tetap kontras dan jelas dibaca oleh Gemini Vision.
2. **OCR Dual-Engine (`POST /api/v1/scan-nota`)**:
   - **Mesin Utama (`panggil_gemini_ocr` & `_panggil_gemini_json`)**: Menggunakan `google-generativeai` dengan *structured JSON output* (`response_mime_type="application/json"`), `temperature=0.1`, `timeout=40` detik, dan retry ringan maks `2×` (`time.sleep(2)`) untuk error sementara (`503`/`504`/timeout).
   - **Daftar Model Flash & Caching (`_daftar_model_flash`)**: Kandidat awal `gemini-2.5-flash`, `gemini-3.8-flash`, dan `gemini-2.5-flash-lite` (ditambah penemuan dinamis model `flash` aktif yang mendukung `generateContent`, mengecualikan `tts`, `image`, serta model `2.0` yang sudah *deprecated*/`404`, maks `5` kandidat). Daftar di-*cache* satu kali pada `_CACHED_FLASH_MODELS` agar tidak memanggil `list_models()` berulang di setiap request.
   - **Pencatatan Error Lengkap**: Kegagalan dari tiap model dikumpulkan dalam format `[nama_model] <error>` (tidak saling menimpa) dan dicetak ke log terminal melalui `[SCAN-NOTA GEMINI ERROR] ...`.
   - **Prompt Anti-Tertukar Kolom**: Instruksi prompt menegaskan agar kolom `JML` (jumlah pcs) tidak tertukar dengan kolom `HARGA` atau `TOTAL` rupiah.
   - **Fallback Otomatis (`ekstrak_dengan_local_ocr`)**: Jika seluruh kandidat Gemini gagal, sistem beralih ke **RapidOCR** (`rapidocr_onnxruntime`), menyusun ulang baris teks berdasarkan *bounding box* (`y` dengan toleransi `18` px lalu urut `x`), menghapus nominal harga ribuan bertitik/koma terlebih dahulu, lalu mengekstrak nama barang dan kuantitas wajar (`1–100`) agar harga tidak terbaca sebagai jumlah item.
3. **Deteksi Pelanggan & Klasifikasi Item**:
   - **Deteksi Pelanggan (`deteksi_pelanggan`)**: Mencocokkan nama pelanggan hasil OCR ke daftar 16 Villa/SPA (`master_tarif.json`) melalui *exact match*, *substring match*, dan *fuzzy matching* (`difflib.get_close_matches` dengan `cutoff=0.7`), lalu memetakan kategori database (`harian`, `villa`, `lainnya` untuk SPA) via `konversi_kategori_db`.
   - **Klasifikasi Layanan (`model_klasifikasi.pkl`)**: Pipeline `FeatureUnion` TF-IDF + `LinearSVC` memprediksi nama barang resmi dari input berformat `"SEGMEN | TEKS_ASLI"`, kemudian menghitung `harga_normal`, `harga_spotting`, dan `total_harga_barang` dari `master_tarif.json`.
4. **Business Insight Generator (`POST /api/v1/generate-insight`)**:
   - Memuat proyeksi 3 skenario dari `data/business_insights_3m.json` (`S1` Status Quo, `S2` Realistis Win-Back Villa + upsell Spotting, `S3` Optimistis), `silhouette_score_k4` (clustering K=4), dan `seasonal_lift_des_feb_pct` (Nataru Desember–Februari).
   - Memanggil `_panggil_gemini_json` dengan `temperature=0.3`, `timeout=30` detik, dan retry ringan maks `2×`.
   - Saat Gemini mengalami error *transient* (`503`/`504`/timeout), endpoint otomatis mengembalikan HTTP `200` melalui `_bangun_fallback_insight_ds()` berbasis `business_insights_3m.json` (atau baseline statis bila file JSON tidak tersedia) dengan catatan sumber fallback di field `catatan_risiko`.
5. **AI Observability (`Langfuse` OpenTelemetry)**:
   - Trace **`scan-nota-pipeline`**:
     - `1-preprocess-image` (`SPAN`): ukuran *bytes* gambar terkompresi.
     - `2-gemini-vision-ocr` (`GENERATION`): prompt, model yang dipakai, output mentah, `usage_details` token (`input`, `output`, `total`), atau status `WARNING` beserta pesan error seluruh model jika gagal.
     - `2b-local-ocr-fallback` (`SPAN`): aktif hanya saat fallback RapidOCR berjalan.
     - `3-linear-svm-klasifikasi` (`SPAN`): `ocr_engine`, segmen tarif, dan jumlah item terproses.
   - Trace **`generate-insight-pipeline`**:
     - `1-gemini-generate-insight` (`GENERATION`): prompt, model yang dipakai, output mentah, dan `usage_details` token.
     - `1b-ds-baseline-fallback` (`SPAN`): aktif hanya saat fallback baseline Data Science berjalan.
   - Trace di-`flush()` pada blok `finally` sehingga tidak memblokir respons bila kredensial Langfuse tidak diisi.

---

## 3. Sumber Dataset, API, dan Library

| Komponen | Sumber / Nama | Jenis Data / Lisensi | Keterangan Penggunaan |
| :--- | :--- | :--- | :--- |
| **Daftar Tarif Resmi** | `dataset/daftar_harga_barang.csv` *(folder DS)* | **Primer UMKM** | Daftar harga layanan resmi Bali Puspa Laundry atas izin pemilik usaha; menjadi acuan tarif dalam `models/master_tarif.json`. |
| **Daftar Pelanggan** | `dataset/daftar_villa_spa.csv` *(folder DS)* | **Campuran** (Primer UMKM & Sintetis) | Gabungan sebagian pelanggan asli Bali Puspa Laundry dan tambahan simulasi untuk melengkapi kategori `SPA` yang jumlah aslinya terbatas (`16` entitas: `8` Villa, `8` SPA). |
| **Dataset Transaksi** | `data/transaksi_nota.csv` | **Dummy / Sintetis** | **1.500** transaksi nota simulasi bersih (`995` nota segmen `VILLA`, `505` nota segmen `SPA`) yang dibuat menyerupai format nota fisik UMKM. |
| **Dataset Detail Item** | `data/detail_barang.csv` | **Dummy / Sintetis** | **5.195** baris item transaksi simulasi bersih berisi nama barang, jumlah reguler, harga normal, jumlah spotting, harga spotting, dan total harga barang. |
| **Proyeksi Bisnis DS** | `data/business_insights_3m.json` | **Dummy / Sintetis** *(hasil olahan DS)* | Ringkasan proyeksi 3 skenario (`S1`, `S2`, `S3`), *Silhouette Score* K=4, dan *seasonal lift* Nataru yang disuntikkan ke prompt & fallback `/api/v1/generate-insight`. |
| **Kamus Tarif Resmi** | `models/master_tarif.json` | **Turunan** (Primer + Campuran) | Dihasilkan oleh `notebooks/ekstrak_kamus.py`; berisi **16 pelanggan** dan **40 pasangan kategori–tarif** (`21` item `VILLA`, `19` item `SPA`; `39` nama barang unik). |
| **LLM / Vision API** | Google Gemini API (`google-generativeai`) | API proprietary | Ekstraksi OCR terstruktur & pembuatan insight bisnis (`gemini-2.5-flash`, `gemini-3.8-flash`, `gemini-2.5-flash-lite`). |
| **Offline OCR Engine** | `rapidocr-onnxruntime` | Library open-source | Mesin OCR lokal berbasis ONNX Runtime sebagai cadangan otomatis saat Gemini tidak tersedia. |
| **Machine Learning** | `scikit-learn`, `joblib`, `pandas`, `numpy` | Library open-source | Pelatihan dan inferensi pipeline TF-IDF (`FeatureUnion`) + `LinearSVC` (`models/model_klasifikasi.pkl`). |
| **Web Framework & Server** | `fastapi`, `uvicorn[standard]`, `python-multipart` | Library open-source | Penyedia REST API asinkron, validasi upload file `multipart/form-data`, dan dokumentasi Swagger UI. |
| **Image Processing** | `pillow` | Library open-source | *EXIF transpose*, konversi RGB, *resizing*, peningkatan kontras, dan kompresi JPEG. |
| **Observability & Env** | `langfuse>=5.3.0,<6.0.0`, `python-dotenv` | Layanan/Library pihak ketiga | Pelacakan trace, generasi LLM, token usage, dan fallback melalui OpenTelemetry ke Langfuse Cloud, serta pembacaan variabel `.env`. |

> **Catatan Batasan Data:** Dataset proyek menggabungkan **data primer UMKM** (`daftar_harga_barang.csv` dan sebagian `daftar_villa_spa.csv`) dengan **data transaksi sintetis** (`transaksi_nota.csv`, `detail_barang.csv`, dan hasil olahannya) yang dimodelkan menyerupai format nota asli Bali Puspa Laundry. Mengingat durasi pengembangan capstone sekitar **2 minggu**, digitalisasi penuh seluruh arsip nota fisik tulisan tangan belum dapat diselesaikan sehingga *insight* bisnis dan metrik transaksi bersifat **ilustratif** sebagai validasi alur sistem, bukan kondisi penjualan operasional sesungguhnya.

---

## 4. Tahapan Preprocessing Data

### A. Preprocessing Gambar (Sebelum OCR)
Pada `preprocess_image()` di `app/main.py` (untuk input Gemini Vision):
1. **Koreksi Orientasi EXIF**: Menjalankan `ImageOps.exif_transpose()` agar foto nota dari kamera ponsel tidak terbalik/miring.
2. **Pertahankan Mode Warna RGB**: Mengonversi gambar ke mode `RGB` (tidak diubah ke grayscale) agar warna tinta pena biru/hitam tetap mudah dibedakan dari garis tabel nota.
3. **Penurunan Resolusi (*Thumbnail*)**: Memperkecil sisi maksimum gambar menjadi **`1600 × 1600` piksel** agar tulisan tangan kecil tetap tajam tanpa membebani payload.
4. **Peningkatan Kontras Ringan**: Menaikkan kontras **`1.25×`** (`ImageEnhance.Contrast(img).enhance(1.25)`).
5. **Kompresi JPEG**: Menyimpan hasil ke buffer memori dalam format `JPEG` (**`quality=85`**, `optimize=True`).

*(Untuk jalur fallback `ekstrak_dengan_local_ocr()`, gambar di-transpose EXIF, dikonversi ke `RGB`, dan di-resize maksimum **`1400 × 1400` piksel** sebelum diproses oleh `RapidOCR`.)*

### B. Preprocessing Teks (Sebelum Klasifikasi Model)
1. **Penggabungan Konteks Segmen (`KATEGORI | NAMA_BARANG`)**: Baik saat pelatihan (`notebooks/train_model.py`) maupun inferensi (`app/main.py`), nama barang digabungkan dengan segmen pelanggannya (`VILLA` atau `SPA`) menjadi format `"SEGMEN | TEKS_BARANG"` (contoh: `"VILLA | BATH TOWEL"`). Ini mencegah tertukarnya layanan bernama mirip antar segmen.
2. **Normalisasi Huruf & Spasi**: Seluruh teks diubah menjadi huruf kapital dan dibersihkan spasi pinggirnya (`.upper().strip()`).
3. **Ekstraksi Fitur TF-IDF Hibrida (`FeatureUnion`)**:
   - **Word N-gram**: `TfidfVectorizer(ngram_range=(1, 2))` untuk menangkap kata utuh dan frasa dua kata (seperti `BED PAD`, `BATH TOWEL`).
   - **Character N-gram**: `TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5))` untuk menangkap potongan 3–5 huruf di dalam batas kata sehingga model tangguh terhadap *typo* dan singkatan kasir (seperti `BATHMATT` vs `BATH MAT`, `DUVE` vs `DUVET`).

---

## 5. Pelatihan, Evaluasi, dan Perbandingan Model

Proses pelatihan dan evaluasi model didefinisikan dalam `notebooks/train_model.py` dengan langkah-langkah berikut:

### A. Pemeriksaan Distribusi Kelas & Augmentasi Data
- **Data Dasar**: `5.195` baris dari penggabungan `detail_barang.csv` dan `transaksi_nota.csv` (data transaksi sintetis berbasis daftar tarif resmi UMKM) mencakup **39 kelas nama barang unik**, dengan jumlah sampel per kelas berkisar antara **79 hingga 244** baris.
- **Augmentasi Variasi Teks Nota**: Untuk mengatasi variasi penulisan kasir yang jarang muncul di data dasar, disusun daftar `variasi_nota` berisi singkatan, padanan bahasa Indonesia–Inggris, dan *typo* umum pada segmen `VILLA` dan `SPA` (masing-masing variasi direplikasi `4×`), menghasilkan **500 baris data augmentasi tambahan**.
- **Dataset Gabungan & Keseimbangan Pembagian**: Total data menjadi **5.695 baris** dengan rentang distribusi **91 hingga 276** sampel per kelas (terbanyak: `FACE TOWEL` sebanyak `276` baris; tersedikit: `PILLOW CASES / SARUNG BANTAL S` sebanyak `91` baris).
- **Stratified Split**: Data dibagi menjadi **80% data latih (`4.556` baris)** dan **20% data uji (`1.139` baris)** menggunakan `train_test_split(..., test_size=0.2, random_state=42, stratify=y)` agar proporsi seluruh 39 kelas terjaga seimbang pada set latih dan set uji.

### B. Perbandingan Performa Model (`train_model.py`)
Kedua kandidat model dilatih menggunakan *feature extractor* yang sama (`FeatureUnion` Word TF-IDF `(1, 2)` + Char-wb TF-IDF `(3, 5)`) dan dievaluasi pada `1.139` data uji:

| Model Klasifikasi | Konfigurasi Utama | Jumlah Data Uji | Accuracy | Weighted F1-Score |
| :--- | :--- | :---: | :---: | :---: |
| **Multinomial Naive Bayes** | `MultinomialNB()` + `FeatureUnion(word 1-2, char_wb 3-5)` | 1.139 | 96.93% | 0.9643 |
| **Linear SVM (Terpilih)** | `LinearSVC(random_state=42)` + `FeatureUnion(word 1-2, char_wb 3-5)` | 1.139 | **100.00%** | **1.0000** |

### C. Alasan Pemilihan `Linear SVM`
1. **Performa Tertinggi pada Data Uji**: `LinearSVC` mencapai **Accuracy 100.00%** dan **Weighted F1-Score 1.0000**, mengungguli `MultinomialNB` (`96.93%` / `0.9643`) pada teks pendek bernuansa singkatan dan *typo*.
2. **Optimal untuk Fitur TF-IDF Berdimensi Tinggi**: Gabungan *word n-gram* dan *character n-gram* menghasilkan matriks fitur *sparse* berdimensi tinggi; *hyperplane* margin maksimum pada `LinearSVC` lebih presisi memisahkan kelas yang mirip (misalnya `PILLOW CASE KECIL` vs `PILLOW CASES / SARUNG BANTAL S`, atau `SHEET DOUBLE` vs `SHEET SINGLE`) dibanding asumsi independensi fitur pada Naive Bayes.
3. **Seleksi Otomatis & Inferensi Cepat**: Script pelatihan otomatis memilih model dengan `Weighted F1-Score` terbaik (`model_svm if f1_svm >= f1_nb else model_nb`) dan menyimpannya ke `models/model_klasifikasi.pkl` untuk inferensi milidetik di FastAPI.

### D. Keterbatasan Data & Evaluasi
- Dataset pelatihan dan pengujian model klasifikasi bersumber dari data sintetis hasil augmentasi teks yang mengacu pada daftar tarif resmi UMKM (bukan ribuan foto nota tulisan tangan asli), karena durasi pengembangan capstone sekitar **2 minggu** belum memungkinkan digitalisasi penuh seluruh arsip nota fisik.
- Oleh karena itu, skor **100.00%** pada data uji sintetis **belum dapat disimpulkan sebagai performa identik** pada foto nota nyata dengan variasi tulisan tangan, pencahayaan, atau singkatan baru.
- Sebagai mitigasi risiko salah baca, hasil ekstraksi AI tetap melalui tahap verifikasi dan koreksi manual oleh staf sebelum disimpan ke database.

---

## 6. Dokumentasi REST API, Integrasi Frontend & Penanganan Error

### Daftar Endpoint

| Method | Path | Deskripsi |
| :--- | :--- | :--- |
| `GET` | `/` | Cek status kesehatan server, informasi arsitektur aktif, dan status observability Langfuse (`langfuse-enabled` / `langfuse-disabled`). |
| `POST` | `/api/v1/scan-nota` | Memindai foto nota laundry (`multipart/form-data`), mengekstrak item & kuantitas, mengklasifikasikan layanan, dan menghitung total tarif. |
| `POST` | `/api/v1/generate-insight` | Menghasilkan ringkasan performa, analisis tren, strategi 3 bulan ke depan, dan catatan risiko UMKM Bali Puspa Laundry dalam JSON terstruktur. |

### Dokumentasi Interaktif & Akses API
- **Production (Railway):**
  - **Base URL / Health Check**: `https://capstone-production-1d058696.up.railway.app/`
  - **Swagger UI**: `https://capstone-production-1d058696.up.railway.app/docs`
  - **ReDoc**: `https://capstone-production-1d058696.up.railway.app/redoc`
- **Pengembangan Lokal:**
  - **Swagger UI**: `http://127.0.0.1:8000/docs`
  - **ReDoc**: `http://127.0.0.1:8000/redoc`

### Contoh Request `POST /api/v1/scan-nota`
- **Content-Type**: `multipart/form-data`
- **Field**: `file` (gambar dengan MIME type `image/*`, misalnya `.jpg`, `.jpeg`, `.png`)

```bash
curl -X POST "[https://capstone-production-1d058696.up.railway.app/api/v1/scan-nota](https://capstone-production-1d058696.up.railway.app/api/v1/scan-nota)" \
  -H "accept: application/json" \
  -F "file=@contoh_nota.jpg;type=image/jpeg"
```

### Struktur JSON Response `POST /api/v1/scan-nota` (`200 OK`)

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

- Nilai `ocr_engine`: `"gemini-vision"` saat Gemini Vision berhasil, atau `"local-ocr-fallback"` saat beralih ke RapidOCR.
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
  "ringkasan_performa": "Operasional Bali Puspa Laundry bertumpu pada mitra B2B segmen Villa dan SPA...",
  "analisis_tren": [
    "Segmentasi mitra B2B tervalidasi dengan Silhouette Score 0,6247...",
    "Momentum musiman Nataru (Desember–Februari) menaikkan omzet rata-rata +10,68%..."
  ],
  "strategi_3_bulan": [
    {
      "fokus": "Win-Back & Retensi Mitra B2B Villa",
      "rekomendasi": "Aktifkan kembali mitra Villa prioritas dengan jaminan SLA ketat 2 hari serta monitoring churn mingguan.",
      "dampak_yang_diharapkan": "Menaikkan proyeksi omzet 3 bulan menuju skenario S2 Realistis."
    },
    {
      "fokus": "Upselling Layanan Spotting",
      "rekomendasi": "Terapkan inspeksi noda proaktif saat pick-up dan tawarkan paket bundling reguler + spotting.",
      "dampak_yang_diharapkan": "Mempertahankan dan meningkatkan kontribusi Spotting di atas 12,64% total omzet."
    }
  ],
  "catatan_risiko": "Risiko keterlambatan SLA 2 hari saat puncak Nataru yang dapat memicu churn mitra B2B."
}
```

### Catatan Integrasi dengan Next.js & Supabase
- Aplikasi Next.js memanggil AI Service melalui route proxy internal **`POST /api/ai/scan-nota`** (serta endpoint analisis bisnis).
- Komponen **`src/components/transaksi/AddTransactionView.jsx`** menggunakan kamus alias **`OCR_CATALOG_ALIASES`** dan memprioritaskan *exact match* sebelum *partial match* aman (blokir pencocokan parsial `"sheet"` agar `"SHEET DOUBLE"` tidak tergabung ke `"SHEET"`, serta memetakan `"PILLOW CASE KECIL"` ke `"PILLOW CASES S"`).
- Apabila terdapat item hasil OCR yang belum terdaftar di katalog aktif Supabase, UI menampilkan peringatan kuning di bawah ringkasan ekstraksi.
- **Aturan Tarif Final**: Total transaksi akhir selalu dihitung dari **katalog barang aktif di Supabase** (`public.barang`), bukan nominal tulisan tangan di kertas nota.

### Mekanisme Penanganan Error & Fallback

| Kondisi | Kode HTTP | Respons / Perilaku Sistem |
| :--- | :---: | :--- |
| File yang diunggah bukan gambar (`content_type` bukan `image/*`) | `400` | `{"detail": "Format file tidak valid. Harap unggah foto nota (JPG/PNG)."}` |
| Payload `/api/v1/generate-insight` kosong (`raw_data`, `transaction_summary`, dan `ds_notes` tidak diisi) | `400` | `{"detail": "Data analisis kosong. Harap kirimkan minimal salah satu dari raw_data, transaction_summary, atau ds_notes."}` |
| Gemini Vision gagal / *timeout* / `429` / `503` pada `/api/v1/scan-nota` | `200` | Retry ringan maks `2×` (`time.sleep(2)`) untuk error sementara, mencoba kandidat model Flash lain, mencetak `[SCAN-NOTA GEMINI ERROR]` beserta error tiap model, mencatat `WARNING` di Langfuse, lalu beralih ke `RapidOCR` (`ocr_engine: "local-ocr-fallback"`). |
| Gemini error sementara (`503`/`504`/timeout) pada `/api/v1/generate-insight` | `200` | Retry ringan maks `2×` (`time.sleep(2)`), mencatat `WARNING` di Langfuse, lalu mengembalikan fallback baseline Data Science (`1b-ds-baseline-fallback`) berbasis `business_insights_3m.json`. |
| Error non-sementara API Gemini pada `/api/v1/generate-insight` | `503` | Mencatat status `ERROR` pada trace `generate-insight-pipeline` di Langfuse dan mengembalikan HTTP `503` dengan detail error. |
| `tgl_kirim` lebih awal dari `tgl_terima` | `200` | `tgl_kirim` otomatis dinormalisasi menjadi `null`. |
| Item kosong atau total kuantitas (`qty_reguler + qty_spotting`) <= 0 | `200` | Item dilewati agar tidak mengotori hasil transaksi. |
| Gambar rusak / gagal diproses seluruh pipeline | `400` | Mencatat status `ERROR` di Langfuse dan mengembalikan `{"detail": "Gagal memproses gambar nota: <pesan_error>"}`. |
| Kredensial Langfuse kosong atau jaringan tracing bermasalah | `200` | `langfuse_client` menjadi `None` (`langfuse-disabled`) tanpa mengganggu respons endpoint utama. |

---

## 7. Instalasi & Menjalankan Layanan (Lokal)

Pastikan Python sudah terpasang, lalu jalankan perintah berikut dari folder `ai-service/`:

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
Salin `.env.example` menjadi `.env`, lalu isi kredensial Anda:

```bash
cp .env.example .env
```

```env
GEMINI_API_KEY=isi_dengan_gemini_api_key_anda

# Opsional: aktifkan jika ingin mengirim trace ke Langfuse Cloud
LANGFUSE_SECRET_KEY=isi_dengan_langfuse_secret_key_anda
LANGFUSE_PUBLIC_KEY=isi_dengan_langfuse_public_key_anda
LANGFUSE_HOST=[https://us.cloud.langfuse.com](https://us.cloud.langfuse.com)
```

> Catatan: Gunakan `https://us.cloud.langfuse.com` untuk project region US atau `https://cloud.langfuse.com` untuk region EU. Jangan pernah menaruh API key asli ke repositori Git.

### 4. (Opsional) Melatih Ulang Model & Ekstrak Kamus Tarif
Jika dataset CSV di `data/` diperbarui, jalankan dari folder `ai-service/`:
```bash
python notebooks/ekstrak_kamus.py
python notebooks/train_model.py
```

### 5. Menjalankan Server FastAPI (Uvicorn)
```bash
uvicorn app.main:app --reload
```

Server berjalan di `http://127.0.0.1:8000` (`GET /` untuk *health check* dan `/docs` untuk Swagger UI).

---

## 8. Deployment & Troubleshooting

### Split Deployment (Next.js di Vercel + `ai-service` di Railway)
Karena **Vercel** ditujukan untuk aplikasi Next.js/Node.js sedangkan `ai-service` membutuhkan runtime **Python** beserta *dependency* ML/OCR (`rapidocr-onnxruntime`, `scikit-learn`, `numpy`, `pillow`), keduanya di-deploy terpisah dari repositori yang sama:

1. **Frontend/Backend Next.js**: Tetap di-deploy ke **Vercel**.
2. **`ai-service` (FastAPI)**: Di-deploy menggunakan **Docker (`ai-service/Dockerfile`)** di **Railway** pada URL publik:
   - **Base URL**: `https://capstone-production-1d058696.up.railway.app`
   - **Swagger UI**: `https://capstone-production-1d058696.up.railway.app/docs`
   - **Konfigurasi Railway**:
     - **Branch**: `frontend-backend`
     - **Root Directory**: `ai-service`
     - **Builder**: `Dockerfile` (otomatis membaca variabel `PORT` dari Railway)
     - **Environment Variables wajib**: `GEMINI_API_KEY` (server akan gagal *startup* jika variabel ini kosong). Opsional: `LANGFUSE_PUBLIC_KEY`, `LANGFUSE_SECRET_KEY`, `LANGFUSE_HOST`. Biarkan `PORT` kosong agar diisi otomatis oleh Railway.
     - **File wajib di repo**: `Dockerfile`, `requirements.txt`, `models/model_klasifikasi.pkl`, `models/master_tarif.json`, dan `data/business_insights_3m.json`.
3. **Menghubungkan Keduanya**: Masukkan URL publik Railway (`https://capstone-production-1d058696.up.railway.app`, **tanpa garis miring di akhir**) ke *Environment Variables* Vercel yang mengarah ke backend AI, lalu lakukan *redeploy* Vercel. `CORSMiddleware` di `app/main.py` sudah mengizinkan akses lintas origin.

### Catatan Troubleshooting & Pengembangan Lanjutan
- **Hasil scan selalu `local-ocr-fallback`**: Cek baris `[SCAN-NOTA GEMINI ERROR]` di **Deploy Logs** Railway (atau terminal lokal) untuk melihat error spesifik dari setiap model (biasanya kuota *free tier* `429`, `API_KEY_INVALID`, atau model kadaluarsa `404`).
- **Tampilan Swagger/status awal**: Pastikan deployment aktif di Railway menunjukkan status `Active` dan log `Uvicorn running on http://0.0.0.0:...`.
- **Catatan *deprecation* SDK**: Package `google-generativeai` sudah menampilkan peringatan penghentian dukungan; migrasi ke SDK terbaru `google-genai` direkomendasikan pada iterasi pengembangan berikutnya.