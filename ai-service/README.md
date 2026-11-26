# Bali Puspa Laundry — AI Service

Modul kecerdasan buatan (AI Service) berbasis **FastAPI** untuk mendigitalisasi nota transaksi tulisan tangan **Bali Puspa Laundry** secara otomatis menggunakan pendekatan **Dual AI**:
1. **Gemini Vision (`gemini-3.8-flash`)**: Membaca teks mentah pada foto nota (nama Villa/SPA, tanggal, daftar item, jumlah cuci reguler, dan jumlah cuci *spotting*).
2. **Custom Classification Model (`Linear SVM`) & Master Tarif**: Memetakan singkatan/*typo* tulisan nota ke 40 nama layanan resmi (segmen `VILLA` dan `SPA`) serta menghitung rincian tarifnya secara otomatis.

---

## Struktur Folder

```text
ai-service/
├── app/
│   └── main.py                 # Server FastAPI & endpoint /api/v1/scan-nota
├── data/
│   ├── transaksi_nota.csv      # Dataset transaksi bersih (1.500 nota)
│   └── detail_barang.csv       # Dataset detail item bersih (5.195 baris)
├── models/
│   ├── master_tarif.json       # Kamus 16 pelanggan (VILLA/SPA) & 40 aturan tarif resmi
│   └── model_klasifikasi.pkl   # Pipeline TF-IDF + Linear SVM terlatih
├── notebooks/
│   ├── ekstrak_kamus.py        # Script ekstraksi kamus pelanggan & tarif
│   └── train_model.py          # Script pelatihan & evaluasi model klasifikasi
├── .env.example                # Template variabel environment
├── requirements.txt            # Daftar dependensi Python
└── README.md                   # Dokumentasi modul AI Service