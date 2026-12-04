// Data dummy untuk UI. Ganti dengan data API saat backend siap.
export const user = { nama: "Ni Putu Ayu Saraswati", sapaan: "Ni Putu Ayu" };

export const kpi = [
  { label: "Transaksi hari ini", value: "38 Nota", hint: "+14,0% dari kemarin", icon: "receipt" },
  { label: "Pendapatan hari ini", value: "Rp 4.850.000", hint: "+8,2% dari target", icon: "wallet" },
  { label: "Pelanggan aktif", value: "142 Klien", hint: "38 Villa · 104 Spa", icon: "users" },
  { label: "Nota bulan ini", value: "842 / 1.000", hint: "84,2% dari kuota bulanan", icon: "target" },
];

export const keuangan = [
  { label: "Pemasukan kas", value: "Rp 121.280.000", tone: "text-brand-700" },
  { label: "Piutang berjalan", value: "Rp 24.150.000", tone: "text-amber-700" },
  { label: "Estimasi beban ops", value: "Rp 48.600.000", tone: "" },
  { label: "Estimasi laba bersih", value: "Rp 72.680.000", tone: "text-brand-700" },
];

export const transaksi = [
  { id: "BPL-2024-1092", pelanggan: "The Samaya Seminyak", tipe: "Villa", item: "64 Pcs", total: "Rp 880.000", status: "Diproses" },
  { id: "BPL-2024-1091", pelanggan: "Villa Kayu Raja", tipe: "Villa", item: "12 Pcs", total: "Rp 1.500.000", status: "Siap Kirim" },
  { id: "BPL-2024-1090", pelanggan: "I Made Wardana", tipe: "Reguler", item: "8 Pcs", total: "Rp 75.000", status: "Selesai" },
  { id: "BPL-2024-1089", pelanggan: "Ubud Spa Sanctuary", tipe: "Spa", item: "40 Pcs", total: "Rp 540.000", status: "Diproses" },
  { id: "BPL-2024-1088", pelanggan: "Villa Sunset Serenity", tipe: "Villa", item: "69 Pcs", total: "Rp 912.000", status: "Selesai" },
];

export const statusTone = { Diproses: "blue", "Siap Kirim": "amber", Selesai: "green" };
