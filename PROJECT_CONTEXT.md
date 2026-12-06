# Project Context — Bali Puspa Laundry (`A26-CS072`)
Dokumen ini adalah konteks kerja untuk AI coding assistant. Gunakan sebagai acuan arsitektur, ruang lingkup, dan aturan implementasi.

## 1. Ringkasan Produk

- **Program:** Asah 2026 Capstone Project (Dicoding, didukung GoTo)
- **UMKM:** Bali Puspa Laundry (jasa laundry: pelanggan harian + mitra B2B villa/hotel)
- **Masalah:** Pencatatan nota fisik manual rawan hilang, salah eja/tarif, lambat direkap bulanan.
- **Solusi:** Web app untuk **staf laundry** (input/verifikasi transaksi harian) dan **pemilik UMKM** (tinjau rekap & tagihan bulanan).
- **Target utama:** Kurangi human error kalkulasi tarif, percepat tagihan bulanan villa/hotel, rapikan riwayat transaksi.

## 2. Tech Stack & Batasan Resource

| **Layer** | **Pilihan Utama** | **Fallback / Catatan** |
|---|---|---|
| Frontend | Next.js + Tailwind CSS | React.js / CSS murni; hindari styling berlebihan |
| Database | Supabase | MySQL; pantau kuota paket |
| Backend AI API | FastAPI atau Flask (Python) | Open-source |
| OCR (GenAI) | Gemini Vision API (Google AI Studio) | Free tier ~15 RPM; fallback Tesseract OCR atau input manual |
| Custom ML | Scikit-Learn (Naive Bayes vs SVM) | Fallback fuzzy string matching jika akurasi kurang |
| Data / Export | Pandas (`.csv` / `.xlsx`) | UTF-8, kolom sejajar, nominal bertipe numerik |
| Repo | GitHub | **Dilarang** commit credential atau data sensitif pelanggan |

## 3. Ruang Lingkup

### Wajib (MVP / Main Quest)

1. **Custom Model AI (Scikit-Learn):** Text classification dari teks nota bersih ke kategori layanan & tarif resmi. Bandingkan Naive Bayes vs SVM (`Accuracy` dan `F1-Score`).
2. **Dashboard Transaksi:** Upload nota, review/koreksi hasil ekstraksi, tambah/edit/hapus transaksi, cari riwayat.
3. **Halaman Detail Pelanggan:** Data customer + rincian transaksi per customer.
4. **Rekapan Bulanan Otomatis:** Filter `customer` + `periode` -> rincian transaksi + total tagihan.

### Tambahan (Kerjakan setelah Wajib stabil)

- OCR nota via Gemini Vision API
- Dashboard analisis data (visualisasi transaksi)
- Insight analisis data bisnis
- Login & autentikasi (email + password)
- Ekspor laporan CSV / Excel

### Out of Scope (Jangan Dibangun)

- Proses pencucian, kurir/pengiriman, absensi/pembagian tugas/gaji karyawan
- Inventaris bahan/alat
- Integrasi WhatsApp, payment gateway/rekening bank, sistem produksi
- Pengiriman tagihan otomatis
- Penentuan harga dinamis mandiri oleh AI
- Analisis bisnis lanjutan di luar kebutuhan rekap & insight dasar

## 4. Alur End-to-End

### Alur Pengguna
`Buka Web` -> `Login` (gagal -> ulang) -> `Dashboard Utama` -> pilih:

- **Lihat / Cari Data:** riwayat transaksi & detail pelanggan
- **Edit / Hapus Data:** ubah atau hapus transaksi
- **Rekapitulasi Bulanan:** pilih pelanggan + periode -> tagihan otomatis
- **Tambah Data:** pilih **Manual** atau **Scan Nota (AI)** -> verifikasi staf -> simpan ke Supabase -> `Logout`

### Pipeline `Scan Nota (AI)`

1. **Frontend:** Kompres gambar sebelum upload (hemat bandwidth & kuota API).
2. **Backend preprocessing gambar:** Grayscale + penyesuaian kontras.
3. **OCR:** Ekstrak teks mentah via Gemini Vision API (hormati limit 15 RPM; tambahkan delay bila perlu).
4. **Pembersihan & standarisasi teks:** Perbaiki typo layanan, bersihkan spasi/titik acak pada angka -> integer murni.
5. **Klasifikasi & tarif:** Prediksi kategori layanan pakai model Scikit-Learn -> petakan ke **tarif resmi UMKM** (jangan biarkan LLM mengarang harga).
6. **Human-in-the-loop:** Kembalikan hasil terstruktur ke UI. Staf wajib bisa mengedit sebelum simpan.
7. **Kalkulasi & simpan:** Hitung total dari item terverifikasi, validasi input, simpan sekali ke Supabase.

## 5. Kontrak API (Draft Implementasi)
Endpoint yang sudah ditetapkan di rencana uji:

- `POST /api/v1/scan-nota`
Aturan perilaku:

- Input valid -> `200 OK` dengan JSON terstruktur (teks/item hasil OCR, kategori prediksi, tarif acuan, peringatan bila ada).
- File rusak, kosong, atau bukan nota -> **jangan crash**; kembalikan `400 Bad Request` + pesan error jelas.
- OCR gagal / buram / kuota habis -> beri sinyal jelas agar UI mengarahkan staf ke input manual.
- Belum ada skema JSON final di Project Plan; jaga field konsisten antara FastAPI/Flask dan Next.js, dan jangan mengubah nama field tanpa update kedua sisi.

## 6. Aturan Data & Guardrails

- **Source of truth harga:** Katalog tarif resmi UMKM, bukan tebakan bebas AI.
- **Validasi simpan transaksi:** Tolak field wajib kosong, jumlah $\le 0$, tanggal tidak valid, atau item tanpa tarif.
- **Anti-duplikasi:** Satu konfirmasi simpan hanya menulis transaksi satu kali.
- **Deteksi anomali:** Tandai nominal ekstrem (misalnya metode $IQR$, contoh: 1 sprei Rp5.000.000) dengan flag peringatan, bukan diam-diam mengubah data.
- **Ekspor Pandas:** Pastikan UTF-8 dan kolom nominal bertipe angka di Excel (bukan string berformat `"Rp..."`).
- **Privasi:** Untuk data mitra villa/hotel, hindari menyimpan identitas individu yang tidak perlu.

## 7. Checklist Verifikasi (Dari Rencana Uji)

- [ ] Typo nama layanan ternormalisasi ke katalog standar.
- [ ] Angka terpotong spasi / titik salah terparse jadi bilangan bulat murni.
- [ ] Outlier nominal terdeteksi (mis. $IQR$) dan diberi flag.
- [ ] Ekspor `.csv` / `.xlsx` UTF-8, kolom sejajar, nominal terbaca sebagai Number.
- [ ] Prediksi kategori teruji pada 10 sampel singkatan item nota.
- [ ] Naive Bayes vs SVM dibanding pada dataset uji yang sama (`Accuracy`, `F1-Score`).
- [ ] `POST /api/v1/scan-nota` mengembalikan `200 OK` (valid) dan `400 Bad Request` (rusak/blank/non-nota).
- [ ] Total biaya sistem cocok 100% dengan hitungan manual.
- [ ] Riwayat transaksi tidak ganda dan bisa dicari per customer/periode.
- [ ] Rekap bulanan hanya memuat customer + periode terpilih.
- [ ] Alur fallback manual berjalan mulus saat scan gagal.

## 8. Pembagian PIC (Untuk Konteks Koordinasi)

- **Next-Gen AI:** Thertiana Inki Navara (OCR Gemini, Custom ML, insight)
- **Data Science:** I Nyoman Restu Dharmayasa (rekap bulanan, pembersihan teks/angka), Karyn Febrina Sesa (outlier, ekspor CSV/Excel)
- **AI Full-Stack:** Rifki Cahya Septiawan (dashboard CRUD, auth), Lita Putri Lestari (detail pelanggan, validasi), Fadhzil Habibi (dashboard analisis, kalkulasi biaya)

## 9. Cara AI Harus Membantu di Repo Ini

1. Prioritaskan fitur **Wajib** sebelum fitur **Tambahan**.
2. Tolak atau ingatkan jika diminta menambah fitur di bagian **Out of Scope**.
3. Pisahkan dengan jelas mana hasil OCR/ML (boleh salah) dan mana kalkulasi tarif/total (harus deterministik).
4. Saat membuat endpoint atau form, sertakan validasi input dan jalur fallback manual.
5. Jangan menulis API key, URL rahasia, atau data nota asli ke kode yang di-commit.
