# Dataset & Dokumentasi Pengolahan Data — Bali Puspa Laundry

Folder ini berisi seluruh dataset yang digunakan dalam proyek capstone **Bali Puspa Laundry** untuk keperluan pembersihan data (*data wrangling*), analisis eksploratif (EDA), validasi metrik *dashboard*, serta pengujian aplikasi web.

## Daftar Dataset

| Nama File | Jenis Data | Sumber | Fungsi Utama |
| :--- | :--- | :--- | :--- |
| `transaksi_nota.csv` & `detail_barang.csv` | Dummy / Sintetis | Dibuat oleh tim meniru format nota fisik asli | Data mentah simulasi untuk *data wrangling*, standardisasi entitas, dan dasar EDA |
| `main_data.csv`, `transaksi_nota_clean.csv` & `detail_barang_clean.csv` | Dummy / Sintetis (hasil olahan) | Diolah tim dari data simulasi di atas | Analisis, validasi angka metrik *dashboard* bisnis, dan penyusunan *insight* |
| `daftar_harga_barang.csv` | Primer UMKM | Daftar harga resmi Bali Puspa Laundry yang dikonversi ke CSV | Acuan harga satuan, tarif *spotting*, dan validasi nominal transaksi |
| `daftar_villa_spa.csv` | Campuran: Primer UMKM & Dummy / Sintetis | Gabungan daftar pelanggan asli dan data tambahan buatan tim | Master data pelanggan untuk standardisasi nama dan pengelompokan kategori VILLA/SPA |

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
