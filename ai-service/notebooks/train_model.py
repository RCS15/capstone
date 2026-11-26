import os
import warnings
import joblib
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.naive_bayes import MultinomialNB
from sklearn.svm import LinearSVC
from sklearn.pipeline import Pipeline, FeatureUnion
from sklearn.metrics import accuracy_score, f1_score

warnings.filterwarnings("ignore")

# 1. Tentukan lokasi folder ai-service
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(BASE_DIR, "data")
MODELS_DIR = os.path.join(BASE_DIR, "models")

# 2. Muat dataset bersih dari tim Data Science
df_transaksi = pd.read_csv(os.path.join(DATA_DIR, "transaksi_nota.csv"))
df_detail = pd.read_csv(os.path.join(DATA_DIR, "detail_barang.csv"))

gabungan = pd.merge(
    df_detail,
    df_transaksi[["Nomor Nota", "Kategori"]],
    on="Nomor Nota",
    how="left"
)

# Format input: "KATEGORI | NAMA_BARANG"
data_asli = pd.DataFrame({
    "teks_mentah": gabungan["Kategori"] + " | " + gabungan["Nama Barang"],
    "label_resmi": gabungan["Nama Barang"]
})

# 3. Tambahkan variasi singkatan & typo umum nota agar model tahan tulisan tangan
variasi_nota = [
    # Segmen VILLA
    ("VILLA", "BAD PAD KING", ["BED PAD KING", "BEDPAD KING", "BP KING", "BADPAD KING"]),
    ("VILLA", "BAD PAD SINGLE", ["BED PAD SINGLE", "BEDPAD SINGLE", "BP SINGLE", "BADPAD SINGLE"]),
    ("VILLA", "BATH MAT", ["BATHMAT", "BAT MAT", "KESET", "B. MAT", "BATH MATT"]),
    ("VILLA", "BATH TOWEL", ["BT", "B. TOWEL", "BATHTOWEL", "HANDUK MANDI"]),
    ("VILLA", "BATHROBE/KIMONO", ["BATHROBE", "KIMONO", "BATH ROBE"]),
    ("VILLA", "BED RUNNER", ["BEDRUNNER", "B. RUNNER", "RUNNER"]),
    ("VILLA", "BLANKET DOUBLE", ["BLANKET D", "SELIMUT DOUBLE", "BLANKET DBL"]),
    ("VILLA", "BLANKET SINGLE", ["BLANKET S", "SELIMUT SINGLE", "BLANKET SGL"]),
    ("VILLA", "DUVE DOUBLE", ["DUVET DOUBLE", "DUVE D", "DUVET DBL"]),
    ("VILLA", "DUVE SINGLE", ["DUVET SINGLE", "DUVE S", "DUVET SGL"]),
    ("VILLA", "FACE TOWEL", ["FT", "F. TOWEL", "FACETOWEL", "HANDUK MUKA"]),
    ("VILLA", "HAND TOWEL", ["HT", "H. TOWEL", "HANDTOWEL", "HANDUK TANGAN"]),
    ("VILLA", "INNER KING", ["INNER K", "DUVET INNER KING"]),
    ("VILLA", "INNER SINGLE", ["INNER S", "DUVET INNER SINGLE"]),
    ("VILLA", "LAP", ["KAIN LAP", "LAP VILLA", "LAP KECIL"]),
    ("VILLA", "NAPKIN", ["NAPKIN VILLA", "SERBET"]),
    ("VILLA", "PILLOW CASE KECIL", ["PC KECIL", "PILLOW CASE S", "SARUNG BANTAL KECIL", "PC S"]),
    ("VILLA", "PILLOW PROTECTOR", ["PILLOW PROT", "PP", "PELINDUNG BANTAL"]),
    ("VILLA", "POOL TOWEL", ["PT", "P. TOWEL", "POOLTOWEL", "HANDUK KOLAM"]),
    ("VILLA", "SHEET DOUBLE", ["SHEET D", "SPREI DOUBLE", "SHEET DBL"]),
    ("VILLA", "SHEET SINGLE", ["SHEET S", "SPREI SINGLE", "SHEET SGL"]),

    # Segmen SPA
    ("SPA", "APRON", ["APRON SPA", "CELEMEK"]),
    ("SPA", "BANDAN", ["BANDANA", "BANDO", "BANDANA SPA"]),
    ("SPA", "BANTAL", ["PILLOW", "BANTAL SPA"]),
    ("SPA", "BATH TOWEL / HANDUK MANDI", ["BATH TOWEL", "HANDUK MANDI", "BT", "BATHTOWEL"]),
    ("SPA", "BATMATT / KESET S", ["BATH MAT", "BATMAT", "KESET", "KESET S", "BATHMAT"]),
    ("SPA", "CREADLE / CREADLE COVER", ["CRADLE", "CRADLE COVER", "CREADLE"]),
    ("SPA", "DRAPING", ["DRAPING SPA", "KAIN DRAPING"]),
    ("SPA", "FACE TOWEL", ["FT", "F. TOWEL", "FACETOWEL", "HANDUK MUKA"]),
    ("SPA", "HAND TOWEL / HANDUK TANGAN", ["HAND TOWEL", "HANDUK TANGAN", "HT", "HANDTOWEL"]),
    ("SPA", "LOBBY DUSTER", ["DUSTER", "LOBBY DUSTER SPA"]),
    ("SPA", "MITT", ["MITTS", "SARUNG TANGAN SPA", "MIT"]),
    ("SPA", "NAPKIN / LAP S", ["NAPKIN", "LAP S", "LAP", "LAP KECIL"]),
    ("SPA", "OSHIGIN / SAPU TANGAN", ["OSHIGORI", "OSHIGIN", "SAPU TANGAN"]),
    ("SPA", "PILLOW CASES / SARUNG BANTAL B", ["PILLOW CASE B", "SARUNG BANTAL B", "SARUNG BANTAL BESAR"]),
    ("SPA", "PILLOW CASES / SARUNG BANTAL S", ["PILLOW CASE S", "SARUNG BANTAL S", "SARUNG BANTAL KECIL"]),
    ("SPA", "SARUNG", ["SARUNG SPA", "KAIN SARUNG"]),
    ("SPA", "SARUNG SOFA LL", ["SARUNG SOFA BESAR", "SOFA LL"]),
    ("SPA", "SARUNG SOFA S", ["SARUNG SOFA KECIL", "SOFA S"]),
    ("SPA", "YUKATA / KIMONO", ["YUKATA", "KIMONO", "KIMONO SPA"]),
]

baris_variasi = []
for kategori, label, daftar_kata in variasi_nota:
    for kata in daftar_kata:
        for _ in range(4):
            baris_variasi.append({
                "teks_mentah": f"{kategori} | {kata}",
                "label_resmi": label
            })

dataset_lengkap = pd.concat([data_asli, pd.DataFrame(baris_variasi)], ignore_index=True)
dataset_lengkap["teks_mentah"] = dataset_lengkap["teks_mentah"].str.upper().str.strip()

# 4. Bagi data: 80% untuk melatih (Train), 20% untuk menguji (Test)
X = dataset_lengkap["teks_mentah"]
y = dataset_lengkap["label_resmi"]
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y
)

# Gabungan TF-IDF kata + potongan huruf (agar tahan typo)
ekstraktor_fitur = FeatureUnion([
    ("word", TfidfVectorizer(ngram_range=(1, 2))),
    ("char", TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5))),
])

# 5. Latih Model 1: Multinomial Naive Bayes
model_nb = Pipeline([
    ("tfidf", ekstraktor_fitur),
    ("clf", MultinomialNB())
])
model_nb.fit(X_train, y_train)
pred_nb = model_nb.predict(X_test)
acc_nb = accuracy_score(y_test, pred_nb)
f1_nb = f1_score(y_test, pred_nb, average="weighted")

# 6. Latih Model 2: Linear SVM
model_svm = Pipeline([
    ("tfidf", ekstraktor_fitur),
    ("clf", LinearSVC(random_state=42))
])
model_svm.fit(X_train, y_train)
pred_svm = model_svm.predict(X_test)
acc_svm = accuracy_score(y_test, pred_svm)
f1_svm = f1_score(y_test, pred_svm, average="weighted")

print("=" * 55)
print("HASIL EVALUASI MODEL KLASIFIKASI BALI PUSPA LAUNDRY")
print("=" * 55)
print(f"Total Data : {len(dataset_lengkap)} baris (Train: {len(X_train)}, Test: {len(X_test)})")
print(f"1. Naive Bayes -> Accuracy: {acc_nb*100:.2f}% | F1-Score: {f1_nb:.4f}")
print(f"2. Linear SVM  -> Accuracy: {acc_svm*100:.2f}% | F1-Score: {f1_svm:.4f}")
print("=" * 55)

# 7. Simpan model terbaik (Linear SVM) ke folder models/
model_terbaik = model_svm if f1_svm >= f1_nb else model_nb
nama_pemenang = "Linear SVM" if f1_svm >= f1_nb else "Naive Bayes"

output_model = os.path.join(MODELS_DIR, "model_klasifikasi.pkl")
joblib.dump(model_terbaik, output_model)
print(f"Model terbaik ({nama_pemenang}) berhasil disimpan ke:\n{output_model}")