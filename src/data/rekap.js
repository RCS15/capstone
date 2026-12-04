// Data contoh rekap (dummy). Ganti dengan data API saat backend siap.
export const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
export const BULAN_SINGKAT = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

// Rekap contoh untuk Villa Sunset Serenity, Oktober 2024 (24 nota; 6 nota pertama ditampilkan).
export const rekapContoh = {
  mitra: "Villa Sunset Serenity", bulan: 9, tahun: 2024, billingId: "VLL-012",
  summary: { nota: 24, pcs: 1428, kg: 942.4, subtotal: 14850000 },
  rows: [
    { id: "TRX-20241024-089", po: "PO-VSS-892", tanggal: "24 Okt 2024", antar: "25 Okt, 14:00", unit: "Unit Master 1-4 & Spa", detail: "68 Pcs Linen Bed & Pool Towels", kg: 44.8, sub: 715000 },
    { id: "TRX-20241021-042", po: "PO-VSS-888", tanggal: "21 Okt 2024", antar: "22 Okt, 16:30", unit: "Full Estate Turnover", detail: "92 Pcs Duve, Bedsheet, Mat", kg: 62.5, sub: 985000 },
    { id: "TRX-20241018-015", po: "PO-VSS-879", tanggal: "18 Okt 2024", antar: "19 Okt, 11:00", unit: "Guest Pavilion A & B", detail: "54 Pcs Towels & Bathrobes", kg: 36.0, sub: 580000 },
    { id: "TRX-20241014-067", po: "PO-VSS-872", tanggal: "14 Okt 2024", antar: "15 Okt, 15:45", unit: "Master Villa & Dinette Linen", detail: "74 Pcs Heavy Duve & Napkins", kg: 48.2, sub: 765000 },
    { id: "TRX-20241010-022", po: "PO-VSS-865", tanggal: "10 Okt 2024", antar: "11 Okt, 13:00", unit: "Pool Cabana & Lounge", detail: "42 Pcs Pool Towels (Stain Treated)", kg: 31.0, sub: 480000 },
    { id: "TRX-20241006-004", po: "PO-VSS-858", tanggal: "06 Okt 2024", antar: "07 Okt, 12:15", unit: "Suite 1-3 Beddings", detail: "58 Pcs King Sheet & Duvet", kg: 38.5, sub: 620000 },
  ],
  kategori: [
    { nama: "Sheet & Duvet Cover", nilai: 5890000, pcs: 620, kg: 405.0, info: "Suhu Cuci: 60°C Sanitasi" },
    { nama: "Bath & Hand Towel", nilai: 4250000, pcs: 510, kg: 338.4, info: "Extra Softener Treatment" },
    { nama: "Pool Towel Strip Biru", nilai: 2970000, pcs: 198, kg: 138.6, info: "Chlorine Protection Treatment" },
    { nama: "Pillow Case & Bath Mat", nilai: 1740000, pcs: 100, kg: 60.0, info: "Hypoallergenic Fragrance" },
  ],
};
