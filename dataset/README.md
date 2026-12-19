# Dataset & Dokumentasi Pengolahan Data — Bali Puspa Laundry

Folder ini berisi seluruh dataset dan *notebook* yang digunakan dalam proyek capstone **Bali Puspa Laundry** untuk keperluan pembersihan data (*data wrangling*), analisis eksploratif (EDA), pemodelan segmentasi pelanggan (*clustering*), proyeksi pendapatan & strategi bisnis 3 bulan ke depan (*forecasting*), validasi metrik *dashboard*, kamus data (*data dictionary*), serta pengujian dan integrasi aplikasi web.

## Daftar Dataset

| Nama File | Jenis Data | Sumber | Fungsi Utama |
| :--- | :--- | :--- | :--- |
| `transaksi_nota.csv` & `detail_barang.csv` | Dummy / Sintetis | Dibuat oleh tim meniru format nota fisik asli | Data mentah simulasi untuk *data wrangling*, standardisasi entitas, dan dasar EDA |
| `main_data.csv`, `transaksi_nota_clean.csv` & `detail_barang_clean.csv` | Dummy / Sintetis (hasil olahan) | Diolah tim dari data simulasi di atas | Analisis deskriptif, pemodelan *clustering* & *forecasting*, validasi angka metrik *dashboard*, dan penyusunan *insight* |
| `proyeksi_3bulan_skenario.csv` | Dummy / Sintetis (hasil pemodelan) | Dihasilkan dari pemodelan pada `Analisis_Bisnis_3Bulan.ipynb` | Proyeksi pendapatan, estimasi nota, dan volume cucian 3 bulan ke depan (Des 2026 – Feb 2027) untuk 3 skenario strategi bisnis serta acuan integrasi *insight* aplikasi web |
| `daftar_harga_barang.csv` | Primer UMKM | Daftar harga resmi Bali Puspa Laundry yang dikonversi ke CSV | Acuan harga satuan, tarif *spotting*, dan validasi nominal transaksi |
| `daftar_villa_spa.csv` | Campuran: Primer UMKM & Dummy / Sintetis | Gabungan daftar pelanggan asli dan data tambahan buatan tim | Master data pelanggan untuk standardisasi nama dan pengelompokan kategori VILLA/SPA |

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

### 6. `proyeksi_3bulan_skenario.csv` (Proyeksi Pendapatan & Beban Kerja 3 Bulan)
Berisi 9 baris hasil simulasi proyeksi bulanan untuk periode Desember 2026 – Februari 2027 pada 3 skenario bisnis yang dihasilkan dari `Analisis_Bisnis_3Bulan.ipynb`.

| Nama Kolom | Tipe Data | Deskripsi | Contoh Nilai / Rentang |
| :--- | :--- | :--- | :--- |
| `Skenario` | `object` / `category` | Nama skenario strategi bisnis dan reaktivasi mitra | `S1 - Status Quo (Tanpa Intervensi)`, `S2 - Realistis (Win-Back Prioritas Villa)`, `S3 - Optimistis (Pemulihan Penuh + Nataru)` |
| `Bulan` | `object` | Periode bulan proyeksi (format `YYYY-MM`) | `2026-12` – `2027-02` |
| `Target_Mitra_Aktif` | `int64` | Jumlah target mitra B2B yang aktif bertransaksi pada bulan terkait | `1` – `16` mitra |
| `Indeks_Musiman` | `float64` | Faktor penyesuaian musiman akhir–awal tahun terhadap rata-rata periode stabil (Des 2025 – Jun 2026) | `0.9999` – `1.0970` |
| `Proyeksi_Pendapatan` | `int64` | Estimasi total pendapatan bulanan (Rupiah) | `1640584` – `38262482` |
| `Estimasi_Nota` | `int64` | Estimasi jumlah nota transaksi yang masuk pada bulan terkait | `17` – `177` nota |
| `Estimasi_Item_Pcs` | `int64` | Estimasi total kuantitas cucian pada bulan terkait (pcs) | `597` – `6968` pcs |

## Izin Penggunaan & Keterbatasan Data

1. **`transaksi_nota.csv` & `detail_barang.csv`**
   - **Bukan data nyata.** Data asli berupa nota fisik sehingga tidak dapat didigitalisasi secara penuh akibat keterbatasan waktu pengerjaan *capstone*.
   - Data dibuat dengan meniru struktur dan format nota asli; hasil analisis tidak menggambarkan kondisi penjualan sesungguhnya Bali Puspa Laundry.

2. **`main_data.csv`, `transaksi_nota_clean.csv` & `detail_barang_clean.csv`**
   - **Bukan data nyata.** Mengikuti batasan data dummy di atas sehingga seluruh angka dan *insight* yang dihasilkan tidak merepresentasikan performa operasional sesungguhnya.

3. **`proyeksi_3bulan_skenario.csv` & `Analisis_Bisnis_3Bulan.ipynb`**
   - **Disusun dari data simulasi.** Data historis hanya mencakup 12 bulan (1 siklus tahunan), sehingga indeks musiman belum dapat divalidasi lintas-tahun (*multi-year seasonality*).
   - Terjadi penurunan tajam jumlah mitra aktif pada Juli–November 2026 (dari 16 menjadi 2 mitra), sehingga proyeksi 3 bulan dibangun berbasis simulasi skenario reaktivasi klaster (*Status Quo*, *Realistis*, *Optimistis*) sebagai *proof-of-concept* analitik bisnis, bukan proyeksi keuangan aktual UMKM.

4. **`daftar_harga_barang.csv`**
   - Diperoleh atas izin pemilik usaha **Bali Puspa Laundry**.
   - Terbatas pada daftar tarif yang berlaku saat pengumpulan data dan belum mencakup kemungkinan perubahan harga di luar periode proyek.

5. **`daftar_villa_spa.csv`**
   - Sebagian entitas diambil dari daftar pelanggan asli atas izin pemilik usaha, sedangkan sebagian lainnya merupakan data tambahan simulasi untuk melengkapi kategori SPA yang jumlah aslinya terbatas.
   - Data ini tidak merepresentasikan seluruh daftar pelanggan aktif Bali Puspa Laundry.

## Catatan Pengolahan Data & Analisis

Seluruh tahapan pengolahan data dan pemodelan bisnis terdokumentasi secara berurutan pada dua *notebook* berikut:
1. **`notebook_capstone.ipynb`** — Pembersihan data (*data wrangling*), standardisasi penamaan entitas dan item, penggabungan tabel, EDA deskriptif, serta ekspor dataset bersih (`transaksi_nota_clean.csv`, `detail_barang_clean.csv`, `main_data.csv`).
2. **`Analisis_Bisnis_3Bulan.ipynb`** — Menggunakan `transaksi_nota_clean.csv` dan `main_data.csv` untuk melakukan *feature engineering* (RFM, AOV, *lead time*, dan indeks musiman), segmentasi 16 mitra B2B menggunakan **K-Means Clustering** ($k=4$, *Silhouette Score* = `0,6247`), serta proyeksi 3 bulan ke depan menggunakan **Hybrid Cluster-Driven Forecasting** (*Simple Exponential Smoothing* $\alpha=0,8$ dengan *Walk-Forward* MAPE = `15,34%` + indeks musiman) yang menghasilkan `proyeksi_3bulan_skenario.csv` beserta visualisasi dan laporan pendukung di folder `output_bisnis/`.

### Prasyarat Library Python
Untuk menjalankan ulang kedua *notebook* secara lokal maupun di Google Colab, pastikan dependensi berikut sudah terpasang:

```bash
pip install numpy pandas matplotlib seaborn scikit-learn statsmodels openpyxl
```
