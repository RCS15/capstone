# Dataset & Dokumentasi Pengolahan Data — Bali Puspa Laundry

Folder ini berisi seluruh dataset yang digunakan dalam proyek capstone **Bali Puspa Laundry** untuk keperluan pembersihan data (*data wrangling*), analisis eksploratif (EDA), validasi metrik *dashboard*, kamus data (*data dictionary*), serta pengujian aplikasi web.

## Daftar Dataset

| Nama File | Jenis Data | Sumber | Fungsi Utama |
| :--- | :--- | :--- | :--- |
| `transaksi_nota.csv` & `detail_barang.csv` | Dummy / Sintetis | Dibuat oleh tim meniru format nota fisik asli | Data mentah simulasi untuk *data wrangling*, standardisasi entitas, dan dasar EDA |
| `main_data.csv`, `transaksi_nota_clean.csv` & `detail_barang_clean.csv` | Dummy / Sintetis (hasil olahan) | Diolah tim dari data simulasi di atas | Analisis, validasi angka metrik *dashboard* bisnis, dan penyusunan *insight* |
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

## Catatan Pengolahan Data
Seluruh langkah pembersihan data, penggabungan tabel, dan standardisasi penamaan entitas maupun item dapat dilihat secara lengkap pada file `notebook_capstone.ipynb`.
