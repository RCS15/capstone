import os
import json
import pandas as pd

# Tentukan lokasi folder ai-service secara otomatis
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(BASE_DIR, "data")
MODELS_DIR = os.path.join(BASE_DIR, "models")

# 1. Baca kedua file CSV dari tim Data Science
df_transaksi = pd.read_csv(os.path.join(DATA_DIR, "transaksi_nota.csv"))
df_detail = pd.read_csv(os.path.join(DATA_DIR, "detail_barang.csv"))

# 2. Ekstrak kamus pelanggan (Nama Villa / SPA -> VILLA atau SPA)
pelanggan_unik = (
    df_transaksi[["Nama Villa / SPA", "Kategori"]]
    .drop_duplicates()
    .sort_values(["Kategori", "Nama Villa / SPA"])
)
kamus_pelanggan = dict(
    zip(pelanggan_unik["Nama Villa / SPA"], pelanggan_unik["Kategori"])
)

# 3. Gabungkan detail barang dengan kategori nota lewat kolom 'Nomor Nota'
gabungan = pd.merge(
    df_detail,
    df_transaksi[["Nomor Nota", "Kategori"]],
    on="Nomor Nota",
    how="left"
)

# Ambil kombinasi unik barang dan tarifnya
tarif_unik = (
    gabungan[["Kategori", "Nama Barang", "Harga Normal", "Harga Spotting"]]
    .drop_duplicates()
    .sort_values(["Kategori", "Nama Barang"])
)

kamus_tarif = {"VILLA": {}, "SPA": {}}
for _, baris in tarif_unik.iterrows():
    kategori = baris["Kategori"]
    nama_barang = baris["Nama Barang"]
    kamus_tarif[kategori][nama_barang] = {
        "harga_normal": int(baris["Harga Normal"]),
        "harga_spotting": int(baris["Harga Spotting"])
    }

# 4. Gabungkan keduanya dan simpan ke models/master_tarif.json
master_kamus = {
    "pelanggan": kamus_pelanggan,
    "tarif": kamus_tarif
}

output_path = os.path.join(MODELS_DIR, "master_tarif.json")
with open(output_path, "w", encoding="utf-8") as f:
    json.dump(master_kamus, f, indent=2, ensure_ascii=False)

print(f"Berhasil! Kamus tersimpan di: {output_path}")
print(f"- Total pelanggan terdaftar : {len(kamus_pelanggan)}")
print(f"- Total item tarif VILLA    : {len(kamus_tarif['VILLA'])}")
print(f"- Total item tarif SPA      : {len(kamus_tarif['SPA'])}")