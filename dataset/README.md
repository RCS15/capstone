# Dataset & Dokumentasi Pengolahan Data — Bali Puspa Laundry

Folder ini berisi seluruh dataset, *notebook* analisis, serta dokumen output yang digunakan dalam proyek capstone **Bali Puspa Laundry** untuk keperluan pembersihan data (*data wrangling*), analisis eksploratif (EDA), pemodelan segmentasi pelanggan (*clustering*), proyeksi pendapatan & strategi bisnis 3 bulan ke depan (*forecasting*), validasi metrik *dashboard*, kamus data (*data dictionary*), serta integrasi *insight* pada aplikasi web.

## Daftar Dataset

| Nama File | Jenis Data | Sumber | Fungsi Utama |
| :--- | :--- | :--- | :--- |
| `transaksi_nota.csv` & `detail_barang.csv` | Dummy / Sintetis | Dibuat oleh tim meniru format nota fisik asli | Data mentah simulasi untuk *data wrangling*, standardisasi entitas, dan dasar EDA |
| `main_data.csv`, `transaksi_nota_clean.csv` & `detail_barang_clean.csv` | Dummy / Sintetis (hasil olahan) | Diolah tim dari data simulasi di atas | Analisis deskriptif, pemodelan *clustering* & *forecasting*, validasi angka metrik *dashboard*, dan penyusunan *insight* |
| `daftar_harga_barang.csv` | Primer UMKM | Daftar harga resmi Bali Puspa Laundry yang dikonversi ke CSV | Acuan harga satuan, tarif *spotting*, dan validasi nominal transaksi |
| `daftar_villa_spa.csv` | Campuran: Primer UMKM & Dummy / Sintetis | Gabungan daftar pelanggan asli dan data tambahan buatan tim | Master data pelanggan untuk standardisasi nama dan pengelompokan kategori VILLA/SPA |

## Daftar Notebook & Output Analisis Bisnis

| Nama File / Folder | Jenis File | Deskripsi & Fungsi Utama |
| :--- | :--- | :--- |
| `notebook_capstone.ipynb` | Jupyter Notebook | Tahap 1: *Data wrangling*, pembersihan data, EDA deskriptif (tren VILLA vs SPA, layanan *spotting*, top mitra), serta ekspor dataset bersih. |
| `Analisis_Bisnis_3Bulan.ipynb` | Jupyter Notebook | Tahap 2: *Feature engineering* (RFM + AOV, *lead time*, indeks musiman), segmentasi 16 mitra B2B menggunakan **K-Means Clustering** ($k=4$, Silhouette Score = `0,6247`), serta proyeksi omzet & beban kerja 3 bulan (Des 2026 – Feb 2027) dengan **Hybrid Cluster-Driven Forecasting** (*Simple Exponential Smoothing* $\alpha=0,8$, *Walk-Forward* MAPE = `15,34%` + indeks musiman akhir tahun). |
| `output_bisnis/laporan_analisis_bisnis_3bulan.xlsx` | Excel Multi-Sheet | Laporan terstruktur berisi 5 *sheet* (`1_Segmentasi_Mitra`, `2_Ringkasan_Klaster`, `3_Tren_Bulanan`, `4_Proyeksi_3Bulan`, `5_Ringkasan_Skenario`) dengan format angka asli (*Number*). |
| `output_bisnis/segmentasi_mitra_rfm.csv` | CSV (UTF-8) | Tabel hasil pemetaan 16 mitra ke dalam 4 klaster strategis (C1–C4) beserta metrik RFM, AOV, dan porsi *spotting*. |
| `output_bisnis/proyeksi_3bulan_skenario.csv` | CSV (UTF-8) | Tabel proyeksi bulanan (Des 2026 – Feb 2027) untuk 3 skenario bisnis: *Status Quo*, *Realistis*, dan *Optimistis*. |
| `output_bisnis/business_insights_3m.json` | JSON | Ringkasan metrik evaluasi model dan proyeksi 3 bulan dalam format terstruktur untuk integrasi *insight* ke aplikasi web bersama tim Full-Stack. |
| `output_bisnis/chart_1_segmentasi_mitra.png` & `chart_2_proyeksi_3bulan.png` | Gambar (PNG 200 DPI) | Visualisasi peta segmentasi mitra B2B dan grafik tren historis beserta proyeksi 3 skenario bisnis. |

## Kamus Data (Data Dictionary)

### 1. `transaksi_nota_clean.csv` (Header Nota)
Berisi 1.500 baris ringkasan transaksi periode 1 Desember 2025 – 30 November 2026.

| Nama Kolom | Tipe Data | Deskripsi | Contoh Nilai / Rentang |
| :--- | :--- | :--- | :--- |
| `Nomor Nota` | `int64` | Nomor unik identifikasi setiap nota transaksi (*Primary Key*) | `1` – `1500` |
| `Kategori` | `object` / `category` | Kategori segmen pelanggan mitra | `VILLA`, `SPA` |
| `Nama Villa / SPA` | `object` / `category` | Nama mitra pelanggan (16 mitra unik) | `AQUA PERLA`, `CARISSA`, `LINNS`, dll. |
| `Tgl Terima` | `datetime64[ns]` | Tanggal cucian diterima dari mitra | `2025-12-01` – `2026-11-30` |
| `Tgl Kirim` | `datetime64[ns]` | Tanggal cucian selesai dan dikirim kembali ke mitra | `2025-12-02` – `2026-12-03` |
| `Total Item` | `int64` | Total keseluruhan kuantitas barang/linen dalam satu nota | `1` – `110` pcs |
| `Total Keseluruhan` | `int64` | Total tagihan keseluruhan untuk satu nota (Rupiah) | `1000` – `1305000` |
| `Bulan_Tahun` | `period[M]` | Kolom bantu periode bulan dan tahun transaksi (dari `Tgl Terima`) | `2025-12` – `2026-11` |

### 2. `detail_barang_clean.csv` (Rincian Item per Nota)
Berisi 5.175 baris rincian jenis barang/linen yang dicuci pada setiap nota.

| Nama Kolom | Tipe Data | Deskripsi | Contoh Nilai / Rentang |
| :--- | :--- | :--- | :--- |
| `Nomor Nota` | `int64` | Nomor nota transaksi yang merujuk ke `transaksi_nota_clean.csv` (*Foreign Key*) | `1` – `1500` |
| `Nama Barang` | `object` / `category` | Nama jenis linen atau barang yang dicuci (38 jenis unik) | `FACE TOWEL`, `HAND TOWEL`, `BED COVER D`, dll. |
| `Jumlah Reguler` | `int64` | Jumlah barang yang dicuci dengan layanan reguler/normal | `1` – `37` pcs |
| `Harga Normal` | `int64` | Tarif satuan cuci reguler per barang (Rupiah) | `1000` – `20000` |
| `Jumlah Spotting` | `int64` | Jumlah barang yang memerlukan penanganan noda khusus (*spotting*) | `0` – `5` pcs |
| `Harga Spotting` | `int64` | Tarif satuan layanan *spotting* per barang (2x harga normal, Rupiah) | `2000` – `40000` |
| `Total Harga Barang` | `int64` | Subtotal biaya untuk jenis barang tersebut pada satu nota (Rupiah) | `1000` – `560000` |

### 3. `main_data.csv` (Dataset Gabungan)
Hasil *left join* antara `detail_barang_clean.csv` dan `transaksi_nota_clean.csv` berdasarkan `Nomor Nota` (5.175 baris). Memuat seluruh kolom dari kedua tabel tersebut, ditambah satu kolom turunan untuk keperluan EDA:

| Nama Kolom | Tipe Data | Deskripsi | Rumus / Keterangan |
| :--- | :--- | :--- | :--- |
| `Pendapatan_Spotting` | `int64` | Total pendapatan khusus dari layanan *spotting* per baris item (Rupiah) | `Jumlah Spotting * Harga Spotting` |

### 4. `daftar_harga_barang.csv` (Master Tarif Barang)
Berisi 61 baris daftar tarif resmi layanan (40 item `VILLA` dan 21 item `SPA`).

| Nama Kolom | Tipe Data | Deskripsi | Contoh Nilai / Rentang |
| :--- | :--- | :--- | :--- |
| `Kategori` | `object` | Kategori layanan berdasarkan segmen mitra | `VILLA`, `SPA` |
| `Nama Barang` | `object` | Nama jenis barang/linen (61 item unik) | `APRON (SPA)`, `BANDAN`, `BANTAL`, dll. |
| `Harga Normal` | `int64` | Tarif satuan cuci reguler per barang (Rupiah) | `1000` – `35000` |
| `Harga Spotting` | `int64` | Tarif satuan layanan *spotting* per barang (2x harga normal, Rupiah) | `2000` – `70000` |

### 5. `daftar_villa_spa.csv` (Master Data Pelanggan)
Berisi 16 baris daftar mitra pelanggan (9 `SPA` dan 7 `VILLA`).

| Nama Kolom | Tipe Data | Deskripsi | Contoh Nilai / Rentang |
| :--- | :--- | :--- | :--- |
| `Nama Villa / SPA` | `object` | Nama entitas mitra pelanggan (16 mitra unik) | `AQUA PERLA`, `Jimbaran Bay Spa`, `Kuta Royal Spa`, dll. |
| `Kategori` | `object` | Pengelompokan segmen pelanggan mitra | `SPA`, `VILLA` |

### 6. `output_bisnis/segmentasi_mitra_rfm.csv` (Hasil Segmentasi Mitra B2B)
Berisi 16 baris profil perilaku transaksi mitra hasil pemodelan K-Means ($k=4$) pada `Analisis_Bisnis_3Bulan.ipynb` (tanggal acuan: `2026-12-01`).

| Nama Kolom | Tipe Data | Deskripsi | Contoh Nilai / Rentang |
| :--- | :--- | :--- | :--- |
| `Nama Villa / SPA` & `Kategori` | `object` | Identitas dan kategori segmen mitra | `LINNS` (`VILLA`), `AQUA PERLA` (`SPA`) |
| `Recency` | `int64` | Jumlah hari sejak transaksi terakhir mitra | `1` – `154` hari |
| `Frequency` | `int64` | Total frekuensi nota transaksi selama 12 bulan | `58` – `220` nota |
| `Monetary` | `int64` | Total akumulasi tagihan mitra selama 12 bulan (Rupiah) | `5890000` – `53905000` |
| `AOV` | `float64` | Rata-rata nilai tagihan per nota (*Average Order Value*, Rupiah) | `95814.52` – `361623.53` |
| `Total_Item`, `Qty_Reguler`, `Qty_Spotting` | `int64` | Total kuantitas cucian keseluruhan, reguler, dan *spotting* | `1970` – `8337` pcs |
| `Tgl_Terakhir` | `datetime64[ns]` | Tanggal transaksi terakhir mitra | `2026-06-30` – `2026-11-30` |
| `Pendapatan_Spotting` | `int64` | Total pendapatan layanan *spotting* dari mitra (Rupiah) | `486000` – `7044000` |
| `Porsi_Omzet_Pct` & `Porsi_Spotting_Pct` | `float64` | Persentase kontribusi omzet mitra dan porsi pendapatan *spotting* (%) | `1.79` – `16.40`% |
| `Cluster_ID` & `Segmen` | `int64` / `object` | ID dan label klaster bisnis hasil K-Means | `C1 - Loyal Anchor`, `C2 - Top-Tier Villa (Win-Back #1)`, `C3 - Mid-High Villa (Win-Back #2)`, `C4 - Dormant Spa (Low-Cost Retarget)` |

### 7. `output_bisnis/proyeksi_3bulan_skenario.csv` (Hasil Proyeksi 3 Bulan)
Berisi 9 baris proyeksi bulanan untuk periode Desember 2026 – Februari 2027 pada 3 skenario bisnis.

| Nama Kolom | Tipe Data | Deskripsi | Contoh Nilai / Rentang |
| :--- | :--- | :--- | :--- |
| `Skenario` | `object` | Nama skenario strategi reaktivasi mitra | `S1 - Status Quo`, `S2 - Realistis`, `S3 - Optimistis` |
| `Bulan` | `object` | Periode bulan proyeksi | `2026-12`, `2027-01`, `2027-02` |
| `Target_Mitra_Aktif` | `int64` | Jumlah target mitra aktif pada bulan terkait | `1` – `16` mitra |
| `Indeks_Musiman` | `float64` | Faktor musiman akhir–awal tahun terhadap rata-rata periode stabil | `0.9999` – `1.0970` |
| `Proyeksi_Pendapatan` | `int64` | Estimasi pendapatan bulanan (Rupiah) | `1640584` – `38262482` |
| `Estimasi_Nota` & `Estimasi_Item_Pcs` | `int64` | Estimasi beban operasional bulanan (jumlah nota & pcs item) | `17` – `177` nota / `597` – `6968` pcs |

## Izin Penggunaan & Keterbatasan Data

1. **`transaksi_nota.csv` & `detail_barang.csv`**
   - **Bukan data nyata.** Data asli berupa nota fisik sehingga tidak dapat didigitalisasi secara penuh akibat keterbatasan waktu pengerjaan *capstone*.
   - Data dibuat dengan meniru struktur dan format nota asli; hasil analisis tidak menggambarkan kondisi penjualan sesungguhnya Bali Puspa Laundry.

2. **`main_data.csv`, `transaksi_nota_clean.csv` & `detail_barang_clean.csv`**
   - **Bukan data nyata.** Mengikuti batasan data dummy di atas sehingga seluruh angka dan *insight* yang dihasilkan tidak merepresentasikan performa operasional sesungguhnya.

3. **`daftar_harga_barang.csv`**
   - Diperoleh atas izin pemilik usaha **Bali Puspa Laundry**.
   - Terbatas pada daftar tarif yang berlaku saat pengumpulan data dan belum mencakup kemungkinan perubahan harga di luar periode proyek.

4. **`daftar_villa_spa.csv`**
   - Sebagian entitas diambil dari daftar pelanggan asli atas izin pemilik usaha, sedangkan sebagian lainnya merupakan data tambahan simulasi untuk melengkapi kategori SPA yang jumlah aslinya terbatas.
   - Data ini tidak merepresentasikan seluruh daftar pelanggan aktif Bali Puspa Laundry.

5. **Output Pemodelan & Proyeksi Bisnis (`Analisis_Bisnis_3Bulan.ipynb` & `output_bisnis/`)**
   - Menggunakan dataset simulasi sepanjang 12 bulan (1 siklus tahunan), sehingga indeks musiman belum dapat divalidasi lintas-tahun (*multi-year seasonality*).
   - Terjadi penurunan tajam mitra aktif pada Juli–November 2026 (16 menjadi 2 mitra) sehingga proyeksi 3 bulan disusun berbasis simulasi skenario (*Status Quo*, *Realistis*, *Optimistis*) sebagai *proof-of-concept* analitik bisnis, bukan proyeksi keuangan aktual UMKM.

## Catatan Pengolahan Data & Alur Eksekusi

Alur kerja pengolahan dan analisis data dibagi ke dalam dua *notebook* berurutan:
1. **`notebook_capstone.ipynb`** — Memuat seluruh langkah pembersihan data, penggabungan tabel, standardisasi penamaan entitas/item, EDA deskriptif, serta ekspor dataset bersih (`transaksi_nota_clean.csv`, `detail_barang_clean.csv`, `main_data.csv`).
2. **`Analisis_Bisnis_3Bulan.ipynb`** — Menggunakan `transaksi_nota_clean.csv` dan `main_data.csv` untuk menjalankan *feature engineering* (RFM, AOV, *lead time*, indeks musiman), pemodelan segmentasi mitra (**K-Means**), validasi & proyeksi pendapatan 3 bulan (**SES** + skenario klaster), serta mengekspor seluruh laporan dan visualisasi ke folder `output_bisnis/`.

### Prasyarat Library Python
Untuk menjalankan ulang kedua *notebook* secara lokal maupun di Google Colab, pastikan dependensi berikut sudah terpasang:
```bash
pip install numpy pandas matplotlib seaborn scikit-learn statsmodels openpyxl
