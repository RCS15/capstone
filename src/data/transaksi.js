// Data dummy Manajemen Transaksi. Ganti dengan data API saat backend siap.
export const transaksi = [
  { id: "TRX-9481", tanggal: "24 Okt 2024", jam: "11:15 WITA", nama: "Villa Cendana Seminyak", sub: "Unit Master 04", tipe: "Villa", layanan: "Sheet Double, Duve, Towel", detail: "64 Pcs • Linen Premium", total: 512000, bayar: "Tempo 30 Hari", status: "Dalam Cuci" },
  { id: "TRX-9480", tanggal: "24 Okt 2024", jam: "10:40 WITA", nama: "Villa Melati Ubud", sub: "Sanctuary Suite", tipe: "Villa", layanan: "Bed Pad King, Pillow Case", detail: "42 Pcs • Disinfektan Panas", total: 340000, bayar: "Lunas", status: "Setrika & Packing" },
  { id: "TRX-9479", tanggal: "24 Okt 2024", jam: "09:50 WITA", nama: "Bapak Wayan Suartana", sub: "+62 812-3841-992", tipe: "Regular", layanan: "Pakaian Reguler & Lipat", detail: "8.0 Kg • Aroma Jasmine Bali", total: 88000, bayar: "Lunas (QRIS)", status: "Selesai" },
  { id: "TRX-9478", tanggal: "24 Okt 2024", jam: "08:20 WITA", nama: "The Kayana Villa", sub: "Villa 12 & 14", tipe: "Villa", layanan: "Pool Towel, Bathrobe Velvet", detail: "55 Pcs • Disiapkan Bag Khusus", total: 680000, bayar: "Tempo 30 Hari", status: "Siap Kirim" },
  { id: "TRX-9477", tanggal: "23 Okt 2024", jam: "16:45 WITA", nama: "Ibu Luh Putu Dewi", sub: "Pelanggan VIP", tipe: "Regular", layanan: "Dry Clean Kebaya Songket, Jas", detail: "3 Pcs • Hanging + Plastic Cover", total: 195000, bayar: "Lunas (Transfer)", status: "Selesai" },
];
export const statusList = ["Dalam Cuci", "Setrika & Packing", "Siap Kirim", "Selesai"];
export const statusTone = { "Dalam Cuci": "blue", "Setrika & Packing": "gray", "Siap Kirim": "amber", Selesai: "green" };
